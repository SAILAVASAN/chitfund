import { Router } from 'express';
import { requireAuth } from '../../middleware/authMiddleware.js';
import { IntelligenceService } from './intelligence.service.js';

const service = new IntelligenceService();
export const intelligenceRouter = Router();

intelligenceRouter.post('/chat', requireAuth, (req, res) => {
  if (!req.user) {
    res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
    return;
  }
  const data = service.chat(req.user, req.body);
  res.json({ success: true, data });
});
