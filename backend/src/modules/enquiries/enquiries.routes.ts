import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/authMiddleware.js';
import { EnquiriesService } from './enquiries.service.js';

const service = new EnquiriesService();
export const enquiriesRouter = Router();

enquiriesRouter.post('/', (req, res) => {
  const created = service.createEnquiry(req.body);
  res.status(201).json({ success: true, data: created });
});

enquiriesRouter.get('/', requireAuth, requireRole('ADMIN', 'STAFF'), (_req, res) => {
  res.json({ success: true, data: service.listEnquiries() });
});

enquiriesRouter.patch('/:id', requireAuth, requireRole('ADMIN', 'STAFF'), (req, res) => {
  const updated = service.updateStatus(Number(req.params.id), req.body?.status);
  res.json({ success: true, data: updated });
});
