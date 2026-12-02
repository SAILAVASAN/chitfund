import { Router } from 'express';
import { requireRole } from '../../middleware/authMiddleware.js';
import { AutomationService } from './automation.service.js';

const service = new AutomationService();
export const automationRouter = Router();

automationRouter.get('/rules', (_req, res) => {
  res.json({ success: true, data: service.getRules() });
});

automationRouter.get('/logs', (req, res) => {
  const limit = req.query.limit ? Number(req.query.limit) : 30;
  res.json({ success: true, data: service.getLogs(limit) });
});

automationRouter.patch('/rules/:key', requireRole('ADMIN'), (req, res) => {
  const enabled = Boolean(req.body?.enabled);
  const updated = service.toggleRule(String(req.params.key), enabled);
  res.json({ success: true, data: updated });
});

automationRouter.post('/run', requireRole('ADMIN'), (_req, res) => {
  const result = service.runCycle('MANUAL');
  res.json({ success: true, data: result });
});
