import { Router } from 'express';
import { requireRole } from '../../middleware/authMiddleware.js';
import { GroupsService } from './groups.service.js';

const service = new GroupsService();
export const groupsRouter = Router();

groupsRouter.get('/', (_req, res) => {
  res.json({ success: true, data: service.listGroups() });
});

groupsRouter.get('/:id', (req, res) => {
  res.json({ success: true, data: service.getGroupDetails(Number(req.params.id)) });
});

groupsRouter.post('/', requireRole('ADMIN'), (req, res) => {
  const created = service.createGroup(req.body);
  res.status(201).json({ success: true, data: created });
});

groupsRouter.post('/:id/enroll', requireRole('ADMIN', 'STAFF'), (req, res) => {
  const memberId = Number(req.body?.member_id);
  const updated = service.enrollMember(Number(req.params.id), memberId);
  res.json({ success: true, data: updated });
});
