import { Router } from 'express';
import { MembersService } from './members.service.js';

const service = new MembersService();
export const membersRouter = Router();

membersRouter.get('/', (_req, res) => {
  res.json({ success: true, data: service.listMembers() });
});

membersRouter.post('/', (req, res) => {
  const created = service.createMember(req.body);
  res.status(201).json({ success: true, data: created });
});

membersRouter.patch('/:id/kyc', (req, res) => {
  const updated = service.updateKyc(Number(req.params.id), req.body?.kyc_status);
  res.json({ success: true, data: updated });
});
