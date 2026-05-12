import rateLimit from 'express-rate-limit';

/** Brute-force protection on login */
export const loginLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Try again in a minute.' },
});

/** Global API throttle (optional baseline) */
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Per-user vote intent: one preparation per minute per IP+user is coarse;
 * stricter control is on cast with keyGenerator using user id — see voteCastLimiter
 */
export const votePrepareLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many vote preparation requests.' },
});

/** One successful vote cast per user per election enforced in DB; limit burst abuse */
/** Strict: one cast attempt per user per election per minute (retry-safe but anti-abuse) */
export const voteCastLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 2,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const uid = req.user?._id?.toString() || req.ip;
    const eid = req.body?.electionId || 'none';
    return `${uid}:${eid}`;
  },
  message: { message: 'Too many vote requests for this election. Wait before retrying.' },
});
