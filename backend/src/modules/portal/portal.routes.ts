import { Router } from 'express';
import { AppError } from '../../middleware/errorHandler.js';
import { requireAuth, requireRole } from '../../middleware/authMiddleware.js';
import { IntegrationsService } from '../integrations/integrations.service.js';
import { PortalService } from './portal.service.js';

const service = new PortalService();
const integrations = new IntegrationsService();
export const portalRouter = Router();

portalRouter.use(requireAuth);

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

portalRouter.post('/auctions/:id/bid', requireRole('MEMBER'), (req, res) => {
  const updated = service.placeMemberBid(getMemberId(req), Number(req.params.id), req.body);
  res.status(201).json({ success: true, data: updated });
});

portalRouter.post('/installments/:id/pay-link', requireRole('MEMBER'), (req, res) => {
  const link = service.createMemberPayLink(getMemberId(req), Number(req.params.id));
  res.status(201).json({ success: true, data: link });
});

portalRouter.post('/pay-link/simulate', requireRole('MEMBER'), (req, res) => {
  getMemberId(req);
  const result = integrations.reconcileUpiWebhook({ link_code: req.body?.link_code });
  res.json({ success: true, data: result });
});

