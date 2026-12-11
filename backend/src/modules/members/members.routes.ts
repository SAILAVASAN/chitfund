import { Router } from 'express';
import { requireRole } from '../../middleware/authMiddleware.js';
import { MembersService } from './members.service.js';

const service = new MembersService();
export const membersRouter = Router();

membersRouter.get('/', (_req, res) => {
  res.json({ success: true, data: service.listMembers() });
});

membersRouter.post(
  '/',
  requireRole('ADMIN', 'STAFF'),
  (req, res) => {
    const created = service.createMember(req.body);
    res.status(201).json({ success: true, data: created });
  }
);

membersRouter.patch(
  '/:id/kyc',
  requireRole('ADMIN', 'STAFF'),
  (req, res) => {
    const updated = service.updateKyc(
      Number(req.params.id),
      req.body?.kyc_status
    );
    res.json({ success: true, data: updated });
  }
);

membersRouter.post(
  '/:id/invite',
  requireRole('ADMIN', 'STAFF'),
  async (req, res) => {
    const invite = await service.inviteMember(Number(req.params.id));
    res.status(201).json({ success: true, data: invite });
  }
);

membersRouter.post(
  '/:id/invite/resend',
  requireRole('ADMIN', 'STAFF'),
  async (req, res) => {
    const invite = await service.inviteMember(Number(req.params.id));
    res.status(201).json({ success: true, data: invite });
  }
);
