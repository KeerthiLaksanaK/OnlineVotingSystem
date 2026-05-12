import { Router } from 'express';
import {
  createElection,
  deleteElection,
  getElection,
  listElections,
  updateElection,
} from '../controllers/electionController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import {
  electionCreateSchema,
  electionUpdateSchema,
  validateBody,
} from '../utils/validators.js';

const r = Router();

r.use(requireAuth);

r.get('/', listElections);
r.get('/:id', getElection);
r.post('/', requireAdmin, validateBody(electionCreateSchema), createElection);
r.patch('/:id', requireAdmin, validateBody(electionUpdateSchema), updateElection);
r.delete('/:id', requireAdmin, deleteElection);

export default r;
