import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createHash, randomBytes } from 'node:crypto';
import { Op } from 'sequelize';
import { OAuth2Client } from 'google-auth-library';
import { User, UserBadge, Vote, PasswordResetToken } from '../../models/index.js';
import { sequelize } from '../../database/connection.js';
import { toUser } from '../../utils/serializers.js';

const router = express.Router();
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const passwordResetWindowMs = 15 * 60 * 1000;
const passwordResetEmailWindowMs = 24 * 60 * 60 * 1000;
const passwordResetEmailLimit = 4;
const passwordResetAcceptedMessage = 'Password reset link has been sent to your registered email ID.';
const resetRequestsByIp = new Map();
const availabilityWindowMs = 60 * 1000;
const availabilityRequestsByIp = new Map();

function isAvailabilityRateLimited(ip) {
  const now = Date.now();
  if (availabilityRequestsByIp.size > 512) {
    for (const [key, bucket] of availabilityRequestsByIp) {
      if (now - bucket.startedAt >= availabilityWindowMs) availabilityRequestsByIp.delete(key);
    }
    while (availabilityRequestsByIp.size > 512) {
      availabilityRequestsByIp.delete(availabilityRequestsByIp.keys().next().value);
    }
  }

  const current = availabilityRequestsByIp.get(ip);
  if (!current || now - current.startedAt >= availabilityWindowMs) {
    availabilityRequestsByIp.set(ip, { startedAt: now, count: 1 });
    return false;
  }

  current.count += 1;
  return current.count > 90;
}

function isResetRequestRateLimited(ip) {
  const now = Date.now();
  if (resetRequestsByIp.size > 256) {
    for (const [key, bucket] of resetRequestsByIp) {
      if (now - bucket.startedAt >= passwordResetWindowMs) resetRequestsByIp.delete(key);
    }
  }
  const current = resetRequestsByIp.get(ip);
  if (!current || now - current.startedAt >= passwordResetWindowMs) {
    resetRequestsByIp.set(ip, { startedAt: now, count: 1 });
    return false;
  }

  current.count += 1;
  return current.count > 5;
}

async function reservePasswordResetEmail(userId) {
  const now = new Date();
  return sequelize.transaction(async (transaction) => {
    const user = await User.findByPk(userId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!user) return { allowed: false };

    const storedWindowStart = user.passwordResetWindowStartedAt
      ? new Date(user.passwordResetWindowStartedAt)
      : null;
    const isNewWindow = !storedWindowStart
      || now.getTime() - storedWindowStart.getTime() >= passwordResetEmailWindowMs;
    const windowStartedAt = isNewWindow ? now : storedWindowStart;
    const sentCount = isNewWindow ? 0 : Number(user.passwordResetSentCount || 0);

    if (sentCount >= passwordResetEmailLimit) {
      return { allowed: false, retryAt: new Date(windowStartedAt.getTime() + passwordResetEmailWindowMs) };
    }

    await user.update({
      passwordResetSentCount: sentCount + 1,
      passwordResetWindowStartedAt: windowStartedAt,
    }, { transaction });

    return { allowed: true, windowStartedAt };
  });
}

async function releasePasswordResetEmailReservation(userId, windowStartedAt) {
  await sequelize.transaction(async (transaction) => {
    const user = await User.findByPk(userId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!user || !user.passwordResetWindowStartedAt) return;

    const currentWindowStart = new Date(user.passwordResetWindowStartedAt).getTime();
    if (currentWindowStart !== windowStartedAt.getTime()) return;

    const nextSentCount = Math.max(0, Number(user.passwordResetSentCount || 0) - 1);
    await user.update({
      passwordResetSentCount: nextSentCount,
      passwordResetWindowStartedAt: nextSentCount === 0 ? null : user.passwordResetWindowStartedAt,
    }, { transaction });
  });
}

function getPasswordResetMailer() {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const sender = process.env.BREVO_SENDER_EMAIL?.trim();
  const hasPlaceholder = [apiKey, sender]
    .some((value) => !value || /^(PASTE_|your-)/i.test(value));
  if (hasPlaceholder) return null;

  return { apiKey, sender };
}

async function sendPasswordResetEmail(mailer, message) {
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'api-key': mailer.apiKey,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sender: { name: 'MemeHub', email: mailer.sender },
      to: [{ email: message.to }],
      subject: message.subject,
      htmlContent: message.html,
      textContent: message.text,
    }),
    signal: AbortSignal.timeout(20_000),
  });

  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(result?.message || `Brevo API returned HTTP ${response.status}`);
    error.code = result?.code || `BREVO_HTTP_${response.status}`;
    error.command = 'HTTPS';
    error.responseCode = response.status;
    throw error;
  }

  return result;
}

function makeToken(user) {
  return jwt.sign(
    { userId: user.id, email: user.email, username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

async function publicUser(user) {
  const [badges, votes] = await Promise.all([
    UserBadge.findAll({ where: { userId: user.id }, attributes: ['badge'] }),
    Vote.findAll({ where: { userId: user.id }, attributes: ['memeId', 'voteType'] }),
  ]);
  return toUser(user, {
    badges: badges.map((entry) => entry.badge),
    upvotedMemes: votes.filter((vote) => vote.voteType === 'up').map((vote) => String(vote.memeId)),
    downvotedMemes: votes.filter((vote) => vote.voteType === 'down').map((vote) => String(vote.memeId)),
  });
}

router.post('/exist', async (req, res) => {
  try {
    if (isAvailabilityRateLimited(req.ip || 'unknown')) {
      return res.status(429).json({
        code: 'AVAILABILITY_RATE_LIMITED',
        message: 'Too many checks. Wait a moment and try again.',
      });
    }

    const body = req.body || {};
    const username = String(body.username || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    if (!username && !email) {
      return res.status(400).json({ code: 'FIELD_REQUIRED', message: 'Enter a username or email address to check.' });
    }
    if (username && !/^[a-zA-Z0-9_]{6,30}$/.test(username)) {
      return res.status(400).json({
        code: 'INVALID_USERNAME',
        field: 'username',
        message: 'Use 6–30 letters, numbers, or underscores for your username.',
      });
    }
    if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(email))) {
      return res.status(400).json({ code: 'INVALID_EMAIL', field: 'email', message: 'Enter a valid email address.' });
    }

    const [existingUsername, existingEmail] = await Promise.all([
      username ? User.findOne({ where: { username }, attributes: ['id'] }) : null,
      email ? User.findOne({ where: { email }, attributes: ['id'] }) : null,
    ]);

    return res.json({
      usernameExists: username ? Boolean(existingUsername) : null,
      emailExists: email ? Boolean(existingEmail) : null,
    });
  } catch (error) {
    console.error('Registration availability check error:', error);
    return res.status(500).json({ code: 'AVAILABILITY_CHECK_FAILED', message: 'Could not check availability right now.' });
  }
});

router.post('/register', async (req, res) => {
  try {
    const username = String(req.body.username || '');
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!/^[a-zA-Z0-9_]{6,30}$/.test(username)) {
      return res.status(400).json({ message: 'Username must be 6–30 letters, numbers, or underscores, with no spaces' });
    }
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(email)) {
      return res.status(400).json({ message: 'Enter a valid email address' });
    }
    if (password.length < 8 || password.length > 128 || !password.trim()) {
      return res.status(400).json({ message: 'Password must be 8–128 characters and cannot be blank' });
    }

    const existing = await User.findOne({ where: { email } });
    if (existing) {
      return res.status(409).json({
        code: 'EMAIL_ALREADY_EXISTS',
        field: 'email',
        message: 'This email address is already registered.',
      });
    }
    if (await User.findOne({ where: { username } })) {
      return res.status(409).json({
        code: 'USERNAME_ALREADY_EXISTS',
        field: 'username',
        message: 'This username is already taken.',
      });
    }

    const user = await User.create({ username, email, password: await bcrypt.hash(password, 12) });
    return res.status(201).json({
      message: 'User registered',
      token: makeToken(user),
      user: await publicUser(user),
    });
  } catch (error) {
    console.error('Registration error:', error);
    if (error.name === 'SequelizeUniqueConstraintError') {
      const duplicateField = error.errors?.find((entry) => ['email', 'username'].includes(entry.path))?.path
        || Object.keys(error.fields || {}).find((field) => ['email', 'username'].includes(field));
      if (duplicateField === 'email') {
        return res.status(409).json({
          code: 'EMAIL_ALREADY_EXISTS',
          field: 'email',
          message: 'This email address is already registered.',
        });
      }
      if (duplicateField === 'username') {
        return res.status(409).json({
          code: 'USERNAME_ALREADY_EXISTS',
          field: 'username',
          message: 'This username is already taken.',
        });
      }
      return res.status(409).json({
        code: 'ACCOUNT_DETAILS_ALREADY_EXISTS',
        message: 'That email address or username is already in use.',
      });
    }
    return res.status(500).json({ message: 'Server error during registration' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const identifier = String(req.body.identifier ?? req.body.email ?? '').trim();
    const password = String(req.body.password || '');
    if (!identifier || identifier.length > 320) {
      return res.status(400).json({ message: 'Enter your email address or username' });
    }

    const isEmail = identifier.includes('@');
    if (isEmail && (identifier.length > 254 || !/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(identifier))) {
      return res.status(400).json({ message: 'Enter a valid email address or username' });
    }
    if (!isEmail && !/^[a-zA-Z0-9_]{3,30}$/.test(identifier)) {
      return res.status(400).json({ message: 'Enter a valid email address or a 3–30 character username' });
    }
    if (!password) return res.status(400).json({ message: 'Enter your password' });
    if (password.length > 128) return res.status(400).json({ message: 'Password can be up to 128 characters' });

    const user = await User.findOne({ where: isEmail ? { email: identifier.toLowerCase() } : { username: identifier } });
    if (!user?.password || !(await bcrypt.compare(password, user.password))) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }
    if (user.isBlocked) {
      return res.status(403).json({
        code: 'ACCOUNT_SUSPENDED',
        message: 'Due to unusual activity, your account has been suspended.',
      });
    }
    if (!user.isActive) {
      return res.status(403).json({ code: 'ACCOUNT_INACTIVE', message: 'This account is currently inactive.' });
    }
    return res.json({ message: 'Login successful', token: makeToken(user), user: await publicUser(user) });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Server error during login' });
  }
});

router.post('/forgot-password', async (req, res) => {
  try {
    const body = req.body || {};
    const providedIdentifiers = [
      ['identifier', body.identifier],
      ['email', body.email],
      ['username', body.username],
    ].filter(([, value]) => value !== undefined && value !== null && String(value).trim());

    if (providedIdentifiers.length !== 1) {
      return res.status(400).json({
        message: providedIdentifiers.length > 1
          ? 'Enter either an email address or a username, not both.'
          : 'Enter an email address or a username.',
      });
    }

    const [identifierField, rawIdentifier] = providedIdentifiers[0];
    const identifier = String(rawIdentifier).trim();
    const isEmail = identifierField === 'email' || (identifierField === 'identifier' && identifier.includes('@'));
    if (isEmail && (identifier.length > 254 || !/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(identifier))) {
      return res.status(400).json({ message: 'Enter a valid email address.' });
    }
    if (!isEmail && !/^[a-zA-Z0-9_]{6,30}$/.test(identifier)) {
      return res.status(400).json({ message: 'Use a valid 6–30 character username with letters, numbers, or underscores.' });
    }

    if (isResetRequestRateLimited(req.ip || 'unknown')) {
      return res.status(429).json({ message: 'Too many reset requests. Please try again in 15 minutes.' });
    }

    const mailer = getPasswordResetMailer();
    if (!mailer) {
      return res.status(503).json({ message: 'Password reset email is not configured yet. Please try again later.' });
    }

    const user = await User.findOne({
      where: isEmail ? { email: identifier.toLowerCase() } : { username: identifier },
    });
    if (!user) return res.json({ message: passwordResetAcceptedMessage });

    const reservation = await reservePasswordResetEmail(user.id);
    if (!reservation.allowed) {
      return res.status(429).json({ message: 'Attempt limit exceeded. Try again after 24 hours.' });
    }

    const token = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(token).digest('hex');

    const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');
    const resetUrl = `${clientUrl}/reset-password?token=${encodeURIComponent(token)}`;
    const emailLogoUrl = process.env.EMAIL_LOGO_URL?.trim() || `${clientUrl}/Memehub.png`;
    const escapedEmailLogoUrl = emailLogoUrl.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
    const emailLogoMarkup = `<img src="${escapedEmailLogoUrl}" width="44" height="44" alt="MemeHub" style="display:block;width:44px;height:44px;border:0;border-radius:15px;">`;
    try {
      await PasswordResetToken.create({
        userId: user.id,
        tokenHash,
        expiresAt: new Date(Date.now() + passwordResetWindowMs),
      });
      await sendPasswordResetEmail(mailer, {
        to: user.email,
        subject: 'Your MemeHub password reset link',
        text: [
          'MemeHub · Your meme community',
          '────────────────────────────',
          '',
          'Reset your password',
          '',
          'We received a request to change the password for your MemeHub account.',
          'Use the “Set a new password” button in this email within 15 minutes. The button can only be used once.',
          '',
          'If you did not request this, ignore this email. Your password will remain unchanged.',
          '',
          'Made for meme people.',
        ].join('\n'),
        html: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Reset your MemeHub password</title>
  </head>
  <body style="margin:0;padding:0;background:#f5f5f4;font-family:Arial,Helvetica,sans-serif;color:#18181b;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">Reset your MemeHub password. This button expires in 15 minutes.</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f5f5f4;padding:36px 12px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background:#ffffff;border:1px solid #e7e5e4;border-top:4px solid #f97316;border-radius:18px;overflow:hidden;">
          <tr><td style="padding:24px 30px 21px;border-bottom:1px solid #f1f0ee;">
            <table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr>
              <td width="44" height="44" align="center" valign="middle" style="width:44px;height:44px;">
                ${emailLogoMarkup}
              </td>
              <td style="padding-left:12px;vertical-align:middle;">
                <div style="font-size:21px;line-height:1.15;font-weight:700;letter-spacing:-0.5px;color:#18181b;">Meme<span style="color:#f97316;">Hub</span></div>
                <div style="margin-top:4px;font-size:9px;line-height:1.2;font-weight:700;letter-spacing:1.7px;text-transform:uppercase;color:#78716c;">Your meme community</div>
              </td>
            </tr></table>
          </td></tr>
          <tr><td style="padding:34px 30px 12px;">
            <p style="margin:0 0 10px;color:#ea580c;font-size:11px;font-weight:700;letter-spacing:1.7px;">ACCOUNT SECURITY</p>
            <h1 style="margin:0;font-size:28px;line-height:1.25;letter-spacing:-0.7px;color:#1c1917;">Reset your password</h1>
            <p style="margin:15px 0 0;font-size:15px;line-height:1.7;color:#57534e;">We received a request to change the password for your MemeHub account. Use the button below to set a new one.</p>
          </td></tr>
          <tr><td align="left" style="padding:24px 30px 12px;">
            <a href="${resetUrl}" style="display:inline-block;border-radius:10px;background:#f97316;padding:14px 22px;color:#ffffff;text-decoration:none;font-size:15px;line-height:20px;font-weight:700;">Set a new password</a>
          </td></tr>
          <tr><td style="padding:9px 30px 0;">
            <table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr>
              <td width="7" valign="top" style="width:7px;padding-top:7px;"><div style="width:6px;height:6px;border-radius:50%;background:#f97316;"></div></td>
              <td style="padding-left:8px;font-size:13px;line-height:1.65;color:#78716c;">For your security, this button expires in <strong style="color:#44403c;">15 minutes</strong> and can only be used once.</td>
            </tr></table>
          </td></tr>
          <tr><td style="padding:23px 30px 27px;">
            <p style="margin:0;border-top:1px solid #f1f0ee;padding-top:19px;font-size:13px;line-height:1.65;color:#78716c;">Didn’t request a password reset? Ignore this email. Your password will remain unchanged.</p>
          </td></tr>
        </table>
        <p style="margin:17px 0 0;font-size:12px;line-height:1.5;color:#a8a29e;">Made for meme people.</p>
      </td></tr>
    </table>
  </body>
</html>`,
      });
    } catch (error) {
      await PasswordResetToken.destroy({ where: { tokenHash } }).catch(() => {});
      await releasePasswordResetEmailReservation(user.id, reservation.windowStartedAt).catch((releaseError) => {
        console.error('Could not release password reset request slot:', releaseError.message);
      });
      console.error('Password reset email send failed:', {
        code: error?.code,
        command: error?.command,
        responseCode: error?.responseCode,
        message: error?.message,
      });
      return res.status(502).json({ message: 'Could not send the reset email right now. Please try again later.' });
    }

    await PasswordResetToken.destroy({
      where: { userId: user.id, tokenHash: { [Op.ne]: tokenHash } },
    }).catch((error) => {
      console.error('Could not invalidate older password reset tokens:', error.message);
    });

    return res.json({ message: passwordResetAcceptedMessage });
  } catch (error) {
    console.error('Forgot-password request failed:', error.message);
    return res.status(500).json({ message: 'Could not process the password reset request.' });
  }
});

router.post('/reset-password', async (req, res) => {
  try {
    const token = String(req.body.token || '');
    const password = String(req.body.password || '');
    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return res.status(400).json({ message: 'This reset link is invalid or has expired. Request a new one.' });
    }
    if (password.length < 8 || password.length > 128 || !password.trim()) {
      return res.status(400).json({ message: 'Password must be 8–128 characters and cannot be blank.' });
    }

    const tokenHash = createHash('sha256').update(token).digest('hex');
    const hashedPassword = await bcrypt.hash(password, 12);
    const result = await sequelize.transaction(async (transaction) => {
      const resetToken = await PasswordResetToken.findOne({
        where: { tokenHash, expiresAt: { [Op.gt]: new Date() } },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!resetToken) return false;

      const user = await User.findByPk(resetToken.userId, { transaction });
      if (!user) return false;
      await user.update({ password: hashedPassword }, { transaction });
      await PasswordResetToken.destroy({ where: { userId: user.id }, transaction });
      return true;
    });

    if (!result) {
      return res.status(400).json({ message: 'This reset link is invalid or has expired. Request a new one.' });
    }
    return res.json({ message: 'Password updated. You can now sign in with your new password.' });
  } catch (error) {
    console.error('Password reset failed:', error.message);
    return res.status(500).json({ message: 'Could not reset the password. Please try again.' });
  }
});

router.post('/google', async (req, res) => {
  if (!process.env.GOOGLE_CLIENT_ID) {
    return res.status(503).json({ message: 'Google login is not configured' });
  }
  try {
    const idToken = req.body.token || req.body.credential;
    const ticket = await googleClient.verifyIdToken({ idToken, audience: process.env.GOOGLE_CLIENT_ID });
    const payload = ticket.getPayload();
    if (!payload?.email || !payload.email_verified) {
      return res.status(400).json({ message: 'Google account email is not verified' });
    }

    const email = payload.email.toLowerCase();
    let user = await User.findOne({ where: { googleId: payload.sub } });
    if (!user) user = await User.findOne({ where: { email } });
    if (!user) {
      const cleanedName = (payload.name || email.split('@')[0]).replace(/[^a-zA-Z0-9_]/g, '').slice(0, 30) || 'memeuser';
      const rootName = cleanedName.length >= 6 ? cleanedName : `${cleanedName}memehub`.slice(0, 30);
      let username = rootName;
      let suffix = 1;
      while (await User.findOne({ where: { username } })) {
        username = `${rootName.slice(0, 30 - String(suffix).length)}${suffix++}`;
      }
      user = await User.create({
        googleId: payload.sub,
        username,
        email,
        profilePicture: payload.picture || '',
      });
    }

    if (user.isBlocked) {
      return res.status(403).json({
        code: 'ACCOUNT_SUSPENDED',
        message: 'Due to unusual activity, your account has been suspended.',
      });
    }
    if (!user.isActive) {
      return res.status(403).json({ code: 'ACCOUNT_INACTIVE', message: 'This account is currently inactive.' });
    }
    if (!user.googleId) {
      await user.update({ googleId: payload.sub, profilePicture: user.profilePicture || payload.picture || '' });
    }

    return res.json({ message: 'Google login successful', token: makeToken(user), user: await publicUser(user) });
  } catch (error) {
    console.error('Google login error:', error);
    return res.status(400).json({ message: 'Google login failed' });
  }
});

export default router;
