import { Router } from 'express';
import {
  createCandidate,
  deleteCandidate,
  listByElection,
} from '../controllers/candidateController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { candidateCreateSchema, validateBody } from '../utils/validators.js';

const r = Router();

r.get('/election/:electionId', requireAuth, listByElection);
r.post('/', requireAuth, requireAdmin, validateBody(candidateCreateSchema), createCandidate);
r.delete('/:id', requireAuth, requireAdmin, deleteCandidate);

export default r;
