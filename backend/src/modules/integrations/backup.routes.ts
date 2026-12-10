import { Router } from 'express';
import { requireRole } from '../../middleware/authMiddleware.js';
import { BackupService } from '../../services/backup.service.js';

const service = new BackupService();
export const backupRouter = Router();

backupRouter.get('/', requireRole('ADMIN'), (_req, res) => {
  res.json({ success: true, data: service.listBackups() });
});

backupRouter.post('/create', requireRole('ADMIN'), (_req, res) => {
  const backup = service.createBackup();
  const pruned = service.pruneBackups(30);
  res.status(201).json({ success: true, data: { ...backup, pruned } });
});
