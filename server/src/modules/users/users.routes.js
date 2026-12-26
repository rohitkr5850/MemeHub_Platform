import express from 'express';
import { QueryTypes, Op } from 'sequelize';
import auth from '../../middleware/auth.js';
import { sequelize } from '../../database/connection.js';
import { User, Meme, Vote, UserBadge, Tag } from '../../models/index.js';
import { toMeme, toUser } from '../../utils/serializers.js';
import { pageOptions, parseId } from '../../utils/ids.js';
import { removeLocalUpload, storeImageData } from '../../utils/uploads.js';

const router = express.Router();
const creatorInclude = { model: User, as: 'creator', attributes: ['id', 'username', 'profilePicture'] };
const tagsInclude = { model: Tag, as: 'tags', attributes: ['name'], through: { attributes: [] } };

function leaderboardRange(timeFrame, now = new Date()) {
  if (timeFrame === 'all') return null;
  const offset = 330 * 60 * 1000;
  const localNow = new Date(now.getTime() + offset);
  const year = localNow.getUTCFullYear();
  const month = localNow.getUTCMonth();
  const day = localNow.getUTCDate();
  let start;
  let end;

  if (timeFrame === '24h') {
    start = Date.UTC(year, month, day) - offset;
    end = start + 24 * 60 * 60 * 1000;
  } else if (timeFrame === 'week') {
    const daysSinceMonday = (localNow.getUTCDay() + 6) % 7;
    start = Date.UTC(year, month, day - daysSinceMonday) - offset;
    end = start + 7 * 24 * 60 * 60 * 1000;
  } else if (timeFrame === 'month') {
    start = Date.UTC(year, month, 1) - offset;
    end = Date.UTC(year, month + 1, 1) - offset;
  } else {
    return undefined;
  }

  return { start: new Date(start), end: new Date(end) };
}

async function badgesFor(userId) {
  return (await UserBadge.findAll({ where: { userId }, attributes: ['badge'] })).map((entry) => entry.badge);
}

router.get('/me', auth, async (req, res) => {
  try {
    const userId = parseId(req.user.userId);
    if (!userId) return res.status(401).json({ message: 'Token is not valid' });
    const user = await User.findByPk(userId, { include: [{ model: Vote, as: 'votes', attributes: ['memeId', 'voteType'] }] });
    if (!user) return res.status(404).json({ message: 'User not found' });
    const [badges, upvotedMemes, downvotedMemes] = await Promise.all([
      badgesFor(userId),
      Vote.findAll({ where: { userId, voteType: 'up' }, attributes: ['memeId'] }),
      Vote.findAll({ where: { userId, voteType: 'down' }, attributes: ['memeId'] }),
    ]);
    return res.json(toUser(user, {
      badges,
      upvotedMemes: upvotedMemes.map((vote) => String(vote.memeId)),
      downvotedMemes: downvotedMemes.map((vote) => String(vote.memeId)),
    }));
  } catch (error) {
    console.error('Error fetching user:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

router.get('/leaderboard', auth, async (req, res) => {
  try {
    const timeFrame = String(req.query.timeFrame || 'week');
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const range = leaderboardRange(timeFrame);
    if (range === undefined) return res.status(400).json({ message: 'Invalid leaderboard time frame' });
    const memeDateClause = range ? 'AND created_at >= :periodStart AND created_at < :periodEnd' : '';
    const replacements = { limit };
    if (range) {
      replacements.periodStart = range.start;
      replacements.periodEnd = range.end;
    }
    const voteAggregation = range
      ? `SELECT ve.creator_id, SUM(ve.upvote_delta) AS total_upvotes,
           SUM(ve.downvote_delta) AS total_downvotes, SUM(ve.score_delta) AS total_score,
           COUNT(*) AS vote_activity
         FROM vote_events ve JOIN memes m ON m.id = ve.meme_id
         WHERE ve.created_at >= :periodStart AND ve.created_at < :periodEnd AND m.is_active = TRUE
         GROUP BY ve.creator_id`
      : `SELECT m.creator_id, SUM(v.vote_type = 'up') AS total_upvotes,
           SUM(v.vote_type = 'down') AS total_downvotes,
           SUM(CASE WHEN v.vote_type = 'up' THEN 1 ELSE -1 END) AS total_score,
           COUNT(*) AS vote_activity
         FROM votes v JOIN memes m ON m.id = v.meme_id AND m.is_active = TRUE
         GROUP BY m.creator_id`;
    const entries = await sequelize.query(
      `SELECT u.id AS userId, u.username, u.profile_picture AS profilePicture,
        COALESCE(mc.total_memes, 0) AS totalMemes,
        COALESCE(ve.total_upvotes, 0) AS totalUpvotes,
        COALESCE(ve.total_downvotes, 0) AS totalDownvotes,
        COALESCE(ve.total_score, 0) AS totalScore,
        COALESCE(mv.total_views, 0) AS totalViews,
        COALESCE(cc.total_comments, 0) AS totalComments
       FROM users u
       LEFT JOIN (
         SELECT creator_id, COUNT(*) AS total_memes
         FROM memes WHERE is_active = TRUE ${memeDateClause}
         GROUP BY creator_id
       ) mc ON mc.creator_id = u.id
       LEFT JOIN (
         ${voteAggregation}
       ) ve ON ve.creator_id = u.id
       LEFT JOIN (
         SELECT mv.creator_id, COUNT(*) AS total_views
         FROM meme_views mv JOIN memes m ON m.id = mv.meme_id AND m.is_active = TRUE
         WHERE 1 = 1 ${range ? 'AND mv.created_at >= :periodStart AND mv.created_at < :periodEnd' : ''}
         GROUP BY mv.creator_id
       ) mv ON mv.creator_id = u.id
       LEFT JOIN (
         SELECT m.creator_id, COUNT(c.id) AS total_comments
         FROM comments c JOIN memes m ON m.id = c.meme_id AND m.is_active = TRUE
         JOIN users cu ON cu.id = c.user_id AND cu.is_active = TRUE AND cu.is_blocked = FALSE
         WHERE c.is_active = TRUE ${range ? 'AND c.created_at >= :periodStart AND c.created_at < :periodEnd' : ''}
         GROUP BY m.creator_id
       ) cc ON cc.creator_id = u.id
       WHERE u.is_active = TRUE AND u.is_blocked = FALSE
         AND (mc.creator_id IS NOT NULL OR ve.creator_id IS NOT NULL
         OR mv.creator_id IS NOT NULL OR cc.creator_id IS NOT NULL)
       ORDER BY totalScore DESC, totalUpvotes DESC, u.id ASC LIMIT :limit`,
      { replacements, type: QueryTypes.SELECT }
    );
    const ids = entries.map((entry) => Number(entry.userId));
    const badgeRows = ids.length
      ? await UserBadge.findAll({ where: { userId: { [Op.in]: ids } }, attributes: ['userId', 'badge'] })
      : [];
    const badgeMap = new Map();
    for (const row of badgeRows) badgeMap.set(row.userId, [...(badgeMap.get(row.userId) || []), row.badge]);
    const leaderboard = entries.map((entry, index) => ({
      ...entry,
      userId: String(entry.userId),
      totalMemes: Number(entry.totalMemes),
      totalUpvotes: Number(entry.totalUpvotes),
      totalDownvotes: Number(entry.totalDownvotes),
      totalScore: Number(entry.totalScore),
      totalViews: Number(entry.totalViews),
      totalComments: Number(entry.totalComments),
      badges: badgeMap.get(Number(entry.userId)) || [],
      rank: index + 1,
    }));
    return res.json(leaderboard);
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

router.get('/:id/stats', async (req, res) => {
  try {
    const userId = parseId(req.params.id);
    if (!userId) return res.status(400).json({ message: 'Invalid user ID' });
    const user = await User.findOne({ where: { id: userId, isActive: true, isBlocked: false } });
    if (!user) return res.status(404).json({ message: 'User not found' });

    const [summary] = await sequelize.query(
      `SELECT COUNT(m.id) AS totalMemes, COALESCE(SUM(m.upvotes), 0) AS totalUpvotes,
        COALESCE(SUM(m.downvotes), 0) AS totalDownvotes,
        COALESCE(SUM(m.upvotes - m.downvotes), 0) AS totalScore,
        COALESCE(SUM(m.unique_views), 0) AS totalViews,
        COALESCE(SUM((SELECT COUNT(*) FROM comments c JOIN users cu ON cu.id = c.user_id
          WHERE c.meme_id = m.id AND c.is_active = TRUE
            AND cu.is_active = TRUE AND cu.is_blocked = FALSE)), 0) AS totalComments,
        COALESCE(ROUND(AVG(m.upvotes - m.downvotes), 2), 0) AS averageScore
       FROM memes m WHERE m.creator_id = :userId AND m.is_active = TRUE`,
      { replacements: { userId }, type: QueryTypes.SELECT }
    );
    const stats = Object.fromEntries(Object.entries(summary).map(([key, value]) => [key, Number(value)]));
    const topRecord = await Meme.findOne({
      where: { creatorId: userId, isActive: true },
      order: [['upvotes', 'DESC'], ['createdAt', 'DESC']],
      include: [creatorInclude, tagsInclude],
    });
    const timelineRows = await sequelize.query(
      `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS date, COUNT(*) AS count,
        SUM(upvotes) AS upvotes, SUM(unique_views) AS views
       FROM memes WHERE creator_id = :userId AND is_active = TRUE GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d') ORDER BY date ASC`,
      { replacements: { userId }, type: QueryTypes.SELECT }
    );
    const timeline = timelineRows.map((row) => ({
      date: row.date,
      count: Number(row.count),
      upvotes: Number(row.upvotes),
      views: Number(row.views),
    }));
    return res.json({ stats, topMeme: topRecord ? toMeme(topRecord) : null, timeline });
  } catch (error) {
    console.error('Error fetching user stats:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

router.get('/:id/memes', async (req, res) => {
  try {
    const userId = parseId(req.params.id);
    if (!userId) return res.status(400).json({ message: 'Invalid user ID' });
    const { page, limit, offset } = pageOptions(req.query);
    const sort = req.query.sort === 'top' ? [['upvotes', 'DESC'], ['createdAt', 'DESC']] : [['createdAt', 'DESC']];
    const user = await User.findOne({ where: { id: userId, isActive: true, isBlocked: false }, attributes: ['id'] });
    if (!user) return res.status(404).json({ message: 'User not found' });

    const { count, rows } = await Meme.findAndCountAll({
      where: { creatorId: userId, isActive: true },
      order: sort,
      offset,
      limit,
      include: [creatorInclude, tagsInclude],
      distinct: true,
    });
    const ids = rows.map((meme) => meme.id);
    const commentCounts = ids.length ? await sequelize.query(
      `SELECT c.meme_id AS memeId, COUNT(c.id) AS commentCount
       FROM comments c JOIN users u ON u.id = c.user_id
       WHERE c.meme_id IN (:ids) AND c.is_active = TRUE
         AND u.is_active = TRUE AND u.is_blocked = FALSE
       GROUP BY c.meme_id`,
      { replacements: { ids }, type: QueryTypes.SELECT }
    ) : [];
    const countMap = new Map(commentCounts.map((row) => [Number(row.memeId), Number(row.commentCount)]));
    const memes = rows.map((meme) => {
      const serialized = toMeme(meme);
      serialized.commentCount = countMap.get(meme.id) || 0;
      return serialized;
    });
    return res.json({
      memes,
      currentPage: page,
      totalPages: Math.ceil(count / limit),
      totalMemes: count,
      hasMore: count > offset + memes.length,
    });
  } catch (error) {
    console.error('Error fetching user memes:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

router.put('/me', auth, async (req, res) => {
  let storedProfileImage;
  try {
    const userId = parseId(req.user.userId);
    const user = userId ? await User.findByPk(userId) : null;
    if (!user) return res.status(404).json({ message: 'User not found' });
    const oldProfilePicture = user.profilePicture;

    const changes = {};
    if (req.body.username !== undefined) {
      const username = String(req.body.username);
      if (!/^[a-zA-Z0-9_]{6,30}$/.test(username)) {
        return res.status(400).json({ message: 'Username must be 6–30 letters, numbers, or underscores, with no spaces' });
      }
      const existing = await User.findOne({ where: { username, id: { [Op.ne]: userId } } });
      if (existing) return res.status(400).json({ message: 'Username already taken' });
      changes.username = username;
    }
    if (req.body.bio !== undefined) {
      const bio = String(req.body.bio);
      if (bio.length > 300) return res.status(400).json({ message: 'Description must be 300 characters or less' });
      if (bio.length > 0 && !bio.trim()) {
        return res.status(400).json({ message: 'Description cannot contain only spaces' });
      }
      changes.bio = bio.trim();
    }
    if (req.body.profilePicture !== undefined) {
      const picture = String(req.body.profilePicture || '');
      if (picture.startsWith('data:image/')) {
        storedProfileImage = await storeImageData(picture, 'profile');
        changes.profilePicture = storedProfileImage;
      } else if (picture.length <= 2048) {
        changes.profilePicture = picture;
      } else {
        return res.status(400).json({ message: 'Profile image URL is too long' });
      }
    }

    await user.update(changes);
    if (storedProfileImage && user.profilePicture !== storedProfileImage) await removeLocalUpload(storedProfileImage);
    if (changes.profilePicture !== undefined && changes.profilePicture !== oldProfilePicture) {
      await removeLocalUpload(oldProfilePicture);
    }
    return res.json({ message: 'Profile updated successfully', user: toUser(user, { badges: await badgesFor(userId) }) });
  } catch (error) {
    if (storedProfileImage) await removeLocalUpload(storedProfileImage).catch(() => {});
    console.error('Error updating profile:', error);
    if (error.message?.includes('data URL') || error.message?.includes('image') || error.message?.includes('15 MB')) {
      return res.status(400).json({ message: error.message });
    }
    if (error.name === 'SequelizeUniqueConstraintError') return res.status(400).json({ message: 'Username already taken' });
    return res.status(500).json({ message: 'Server error' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const userId = parseId(req.params.id);
    if (!userId) return res.status(400).json({ message: 'Invalid user ID' });
    const user = await User.findOne({ where: { id: userId, isActive: true, isBlocked: false } });
    if (!user) return res.status(404).json({ message: 'User not found' });
    return res.json(toUser(user, { badges: await badgesFor(userId) }));
  } catch (error) {
    console.error('Error fetching user profile:', error);
    return res.status(500).json({ message: 'Server error' });
  }
});

export default router;
