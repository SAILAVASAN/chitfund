import { Router } from 'express';
import { requireAuth } from '../../middleware/authMiddleware.js';
import { AuthService } from './auth.service.js';

const service = new AuthService();
export const authRouter = Router();

authRouter.post('/login', (req, res) => {
  const result = service.login(req.body);
  res.json({ success: true, data: result });
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ success: true, data: req.user });
});
