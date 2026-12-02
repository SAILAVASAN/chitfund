import { Router } from 'express';
import { requireRole } from '../../middleware/authMiddleware.js';
import { AuctionsService } from './auctions.service.js';

const service = new AuctionsService();
export const auctionsRouter = Router();

auctionsRouter.get('/', (req, res) => {
  const groupId = req.query.groupId ? Number(req.query.groupId) : undefined;
  res.json({ success: true, data: service.listAuctions(groupId) });
});

auctionsRouter.post('/:id/bids', (req, res) => {
  const updated = service.placeBid(Number(req.params.id), req.body);
  res.status(201).json({ success: true, data: updated });
});

auctionsRouter.post('/:id/settle', requireRole('ADMIN'), (req, res) => {
  const settled = service.settleAuction(Number(req.params.id));
  res.json({ success: true, data: settled });
});

auctionsRouter.post('/:id/surety', requireRole('ADMIN'), (req, res) => {
  const updated = service.verifySurety(Number(req.params.id), req.body);
  res.json({ success: true, data: updated });
});

auctionsRouter.post('/:id/disburse', requireRole('ADMIN'), (req, res) => {
  const updated = service.disbursePayout(Number(req.params.id));
  res.json({ success: true, data: updated });
});
