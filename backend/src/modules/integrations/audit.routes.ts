import { Router } from 'express';
import { requireRole } from '../../middleware/authMiddleware.js';
import { getDb } from '../../db/database.js';

export const auditRouter = Router();

auditRouter.get('/', requireRole('ADMIN'), (req, res) => {
  const limit = req.query.limit ? Math.min(200, Number(req.query.limit)) : 50;
  const db = getDb();
  const events = db.prepare(`
    SELECT * FROM audit_events
    ORDER BY id DESC
    LIMIT ?
  `).all(limit);
  res.json({ success: true, data: events });
});
