import { Router } from 'express';
import { getResults } from '../controllers/resultsController.js';

const r = Router();

r.get('/:electionId', getResults);

export default r;
