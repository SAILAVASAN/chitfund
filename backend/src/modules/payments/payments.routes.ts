import { Router } from 'express';
import { requireRole } from '../../middleware/authMiddleware.js';
import { PaymentsService } from './payments.service.js';

const service = new PaymentsService();
export const paymentsRouter = Router();

paymentsRouter.get('/', (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const groupId = req.query.groupId ? Number(req.query.groupId) : undefined;
  res.json({ success: true, data: service.listInstallments({ status, groupId }) });
});

paymentsRouter.post('/:id/pay', requireRole('ADMIN', 'STAFF'), (req, res) => {
  const updated = service.recordPayment(Number(req.params.id), req.body);
  res.json({ success: true, data: updated });
});
