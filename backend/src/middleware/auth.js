import { Voter } from '../models/Voter.js';
import { forbidden, unauthorized } from '../utils/errors.js';
import { verifyAccessToken } from '../utils/tokens.js';

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) throw unauthorized('Missing access token');

    const decoded = verifyAccessToken(token);
    const user = await Voter.findById(decoded.sub).select('-password');
    if (!user) throw unauthorized('User not found');

    req.user = user;
    req.token = decoded;
    next();
  } catch (e) {
    next(unauthorized(e.message === 'jwt expired' ? 'Token expired' : 'Invalid token'));
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return next(forbidden('Admin only'));
  }
  next();
}
