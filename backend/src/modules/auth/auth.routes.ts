import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/authMiddleware.js';
import { AuthService } from './auth.service.js';

const service = new AuthService();
export const authRouter = Router();

authRouter.post('/login', (req, res) => {
  const result = service.login(req.body, req.ip);
  res.json({ success: true, data: result });
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ success: true, data: req.user });
});

authRouter.post(
  '/register',
  requireAuth,
  requireRole('ADMIN'),
  (req, res) => {
    const result = service.register(req.body);
    res.status(201).json({ success: true, data: result });
  }
);

authRouter.post(
  '/reset-password',
  requireAuth,
  requireRole('ADMIN'),
  (req, res) => {
    const result = service.resetPassword(req.body);
    res.json({ success: true, data: result });
  }
);

authRouter.get('/accounts', requireAuth, requireRole('ADMIN'), (_req, res) => {
  res.json({ success: true, data: service.listAccounts() });
});

authRouter.post('/accounts', requireAuth, requireRole('ADMIN'), (req, res) => {
  const result = service.createAccount(req.body, req.user);
  res.status(201).json({ success: true, data: result });
});

authRouter.post('/password-reset/request', (req, res) => {
  const result = service.requestPasswordReset(req.body);
  res.json({ success: true, data: result });
});

authRouter.post('/password-reset/complete', (req, res) => {
  const result = service.resetPassword(req.body);
  res.json({ success: true, data: result });
});

authRouter.get('/member/setup/validate', (req, res) => {
  const token = typeof req.query.token === 'string' ? req.query.token : '';
  const result = service.validateMemberSetupToken(token);
  res.json({ success: true, data: result });
});

authRouter.post('/member/setup', (req, res) => {
  const result = service.setupMemberAccount(req.body);
  res.json({ success: true, data: result });
});
