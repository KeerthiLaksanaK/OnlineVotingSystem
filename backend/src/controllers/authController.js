import bcrypt from 'bcryptjs';
import { AuditLog } from '../models/AuditLog.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { Voter } from '../models/Voter.js';
import { AppError } from '../utils/errors.js';
import {
  generateVoteIntentOpaqueToken,
  hashOpaqueToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/tokens.js';

const SALT_ROUNDS = 12;

function refreshCookieOptions(maxAgeMs) {
  const secure = process.env.COOKIE_SECURE === 'true';
  return {
    httpOnly: true,
    secure,
    sameSite: 'strict',
    maxAge: maxAgeMs,
    path: '/api/auth',
  };
}

function parseExpiresToMs(expiresStr) {
  const m = /^(\d+)([smhd])$/.exec(expiresStr || '7d');
  if (!m) return 7 * 24 * 60 * 60 * 1000;
  const n = parseInt(m[1], 10);
  const u = m[2];
  const mult = u === 's' ? 1000 : u === 'm' ? 60000 : u === 'h' ? 3600000 : 86400000;
  return n * mult;
}

async function storeRefreshToken(userId, rawToken) {
  const tokenHash = hashOpaqueToken(rawToken);
  const decoded = verifyRefreshToken(rawToken);
  const expiresAt = new Date(decoded.exp * 1000);
  await RefreshToken.create({ userId, tokenHash, expiresAt });
  return tokenHash;
}

export async function register(req, res, next) {
  try {
    const { name, voterId, password } = req.body;
    const existing = await Voter.findOne({ voterId: voterId.toLowerCase() });
    if (existing) throw new AppError('Voter ID already registered', 409);

    const hashed = await bcrypt.hash(password, SALT_ROUNDS);
    const voter = await Voter.create({
      name,
      voterId: voterId.toLowerCase(),
      password: hashed,
      role: 'voter',
    });

    res.status(201).json({
      message: 'Registered',
      user: { id: voter._id, name: voter.name, voterId: voter.voterId, role: voter.role },
    });
  } catch (e) {
    next(e);
  }
}

export async function login(req, res, next) {
  try {
    const { voterId, password } = req.body;
    const voter = await Voter.findOne({ voterId: voterId.toLowerCase() }).select('+password');
    if (!voter || !(await bcrypt.compare(password, voter.password))) {
      throw new AppError('Invalid credentials', 401);
    }

    const accessToken = signAccessToken({ sub: voter._id.toString(), role: voter.role });
    const refreshToken = signRefreshToken({ sub: voter._id.toString() });

    const maxAge = parseExpiresToMs(process.env.JWT_REFRESH_EXPIRES);
    await storeRefreshToken(voter._id, refreshToken);

    const cookieName = process.env.REFRESH_COOKIE_NAME || 'rt';
    res.cookie(cookieName, refreshToken, refreshCookieOptions(maxAge));

    res.json({
      accessToken,
      user: {
        id: voter._id,
        name: voter.name,
        voterId: voter.voterId,
        role: voter.role,
      },
    });
  } catch (e) {
    next(e);
  }
}

/**
 * Refresh token rotation: verify cookie JWT, hash match in DB, issue new pair, revoke old.
 */
export async function refresh(req, res, next) {
  try {
    const cookieName = process.env.REFRESH_COOKIE_NAME || 'rt';
    const raw = req.cookies[cookieName];
    if (!raw) throw new AppError('No refresh token', 401);

    let decoded;
    try {
      decoded = verifyRefreshToken(raw);
    } catch {
      throw new AppError('Invalid refresh token', 401);
    }

    const oldHash = hashOpaqueToken(raw);
    const stored = await RefreshToken.findOne({ tokenHash: oldHash, revokedAt: null });
    if (!stored || stored.expiresAt < new Date()) {
      throw new AppError('Refresh token revoked or expired', 401);
    }

    const voter = await Voter.findById(decoded.sub);
    if (!voter) throw new AppError('User not found', 401);

    const accessToken = signAccessToken({ sub: voter._id.toString(), role: voter.role });
    const newRefresh = signRefreshToken({ sub: voter._id.toString() });
    const newHash = hashOpaqueToken(newRefresh);

    stored.revokedAt = new Date();
    stored.replacedByTokenHash = newHash;
    await stored.save();

    const expiresAt = new Date(verifyRefreshToken(newRefresh).exp * 1000);
    await RefreshToken.create({ userId: voter._id, tokenHash: newHash, expiresAt });

    const maxAge = parseExpiresToMs(process.env.JWT_REFRESH_EXPIRES);
    res.cookie(cookieName, newRefresh, refreshCookieOptions(maxAge));

    res.json({
      accessToken,
      user: {
        id: voter._id,
        name: voter.name,
        voterId: voter.voterId,
        role: voter.role,
      },
    });
  } catch (e) {
    next(e);
  }
}

export async function logout(req, res, next) {
  try {
    const cookieName = process.env.REFRESH_COOKIE_NAME || 'rt';
    const raw = req.cookies[cookieName];
    if (raw) {
      const h = hashOpaqueToken(raw);
      await RefreshToken.updateOne({ tokenHash: h }, { $set: { revokedAt: new Date() } });
    }
    res.clearCookie(cookieName, { path: '/api/auth' });
    res.json({ message: 'Logged out' });
  } catch (e) {
    next(e);
  }
}

export async function me(req, res, next) {
  try {
    const u = req.user;
    res.json({
      id: u._id,
      name: u.name,
      voterId: u.voterId,
      role: u.role,
      votedElections: u.votedElections || [],
    });
  } catch (e) {
    next(e);
  }
}

/** Admin audit helper — used from other controllers */
export async function writeAudit(adminId, action, details, req) {
  try {
    await AuditLog.create({
      adminId,
      action,
      details,
      ip: req.ip || '',
    });
  } catch (e) {
    console.error('Audit log failed', e);
  }
}
