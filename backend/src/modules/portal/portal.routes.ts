import { Router } from 'express';
import { getDb } from '../../db/database.js';
import { AppError } from '../../middleware/errorHandler.js';
import { requireAuth, requireRole } from '../../middleware/authMiddleware.js';
import { IntegrationsService } from '../integrations/integrations.service.js';
import { PortalService } from './portal.service.js';

const service = new PortalService();
const integrations = new IntegrationsService();
export const portalRouter = Router();

portalRouter.use(requireAuth, requireRole('MEMBER'));

function getMemberId(req: Express.Request): number {
  const memberId = req.user?.member_id;
  if (!memberId) {
    throw new AppError(403, 'Member profile is not linked to this account', 'MEMBER_REQUIRED');
  }
  return memberId;
}

portalRouter.get('/me', (req, res) => {
  res.json({ success: true, data: service.getMemberPortal(getMemberId(req)) });
});

portalRouter.post('/auctions/:id/bid', (req, res) => {
  const updated = service.placeMemberBid(getMemberId(req), Number(req.params.id), req.body);
  res.status(201).json({ success: true, data: updated });
});

portalRouter.post('/installments/:id/pay-link', (req, res) => {
  const link = service.createMemberPayLink(getMemberId(req), Number(req.params.id));
  res.status(201).json({ success: true, data: link });
});

portalRouter.post('/pay-link/simulate', (req, res) => {
  const memberId = getMemberId(req);
  const linkCode = typeof req.body?.link_code === 'string' ? req.body.link_code : '';
  const db = getDb();
  const ownedLink = db
    .prepare(`
      SELECT pl.id
      FROM payment_links pl
      JOIN installments i ON i.id = pl.installment_id
      WHERE pl.link_code = ? AND i.member_id = ?
    `)
    .get(linkCode, memberId);

  if (!ownedLink) {
    throw new AppError(404, 'Payment link not found for your account', 'LINK_NOT_FOUND');
  }

  const result = integrations.reconcileUpiWebhook({ link_code: linkCode });
  res.json({ success: true, data: result });
});
