import { Router } from 'express';
import {
  login,
  logout,
  me,
  refresh,
  register,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { loginLimiter } from '../middleware/rateLimits.js';
import { loginSchema, registerSchema, validateBody } from '../utils/validators.js';

const r = Router();

r.post('/register', validateBody(registerSchema), register);
r.post('/login', loginLimiter, validateBody(loginSchema), login);
r.post('/refresh', refresh);
r.post('/logout', logout);
r.get('/me', requireAuth, me);

export default r;
