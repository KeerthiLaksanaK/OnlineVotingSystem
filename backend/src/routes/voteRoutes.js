import { Router } from 'express';
import { castVote, prepareVote } from '../controllers/voteController.js';
import { requireAuth } from '../middleware/auth.js';
import { voteCastLimiter, votePrepareLimiter } from '../middleware/rateLimits.js';
import {
  voteCastSchema,
  votePrepareSchema,
  validateBody,
} from '../utils/validators.js';

const r = Router();

r.use(requireAuth);

r.post('/prepare', votePrepareLimiter, validateBody(votePrepareSchema), prepareVote);
r.post('/cast', voteCastLimiter, validateBody(voteCastSchema), castVote);

export default r;
