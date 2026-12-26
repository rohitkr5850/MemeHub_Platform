import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

export default async function optionalAuth(req, res, next) {
  const authorization = req.header('Authorization');
  if (!authorization?.startsWith('Bearer ')) return next();

  try {
    if (process.env.JWT_SECRET) {
      const decoded = jwt.verify(authorization.slice(7), process.env.JWT_SECRET);
      const user = await User.findByPk(decoded.userId, { attributes: ['id', 'isActive', 'isBlocked'] });
      if (user?.isActive && !user.isBlocked) req.user = decoded;
    }
  } catch {
    // Public view recording must still work when a stale token is present.
  }

  return next();
}
