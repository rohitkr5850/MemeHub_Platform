import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

const auth = async (req, res, next) => {
  let decoded;
  try {
    // Get token from header
    const authHeader = req.header('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'No token, authorization denied' });
    }

    const token = authHeader.split(' ')[1];

    // Verify token
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ message: 'Authentication is not configured' });
    }
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired' });
    }
    return res.status(401).json({ message: 'Token is not valid' });
  }

  try {
    const user = await User.findByPk(decoded.userId, { attributes: ['id', 'isActive', 'isBlocked'] });
    if (!user) return res.status(401).json({ message: 'Account not found. Please sign in again.' });
    if (user.isBlocked) {
      return res.status(403).json({
        code: 'ACCOUNT_SUSPENDED',
        message: 'Due to unusual activity, your account has been suspended.',
      });
    }
    if (!user.isActive) {
      return res.status(403).json({ code: 'ACCOUNT_INACTIVE', message: 'This account is currently inactive.' });
    }
    req.user = decoded;
    return next();
  } catch (error) {
    console.error('Authentication status check failed:', error);
    return res.status(500).json({ message: 'Could not verify account status' });
  }
};

export default auth;
