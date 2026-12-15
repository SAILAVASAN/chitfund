import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { requireAuth, requireRole } from './middleware/authMiddleware.js';
import { analyticsRouter } from './modules/analytics/analytics.routes.js';
import { auctionsRouter } from './modules/auctions/auctions.routes.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { automationRouter } from './modules/automation/automation.routes.js';
import { enquiriesRouter } from './modules/enquiries/enquiries.routes.js';
import { groupsRouter } from './modules/groups/groups.routes.js';
import { integrationsRouter } from './modules/integrations/integrations.routes.js';
import { membersRouter } from './modules/members/members.routes.js';
import { paymentsRouter } from './modules/payments/payments.routes.js';
import { portalRouter } from './modules/portal/portal.routes.js';
import { intelligenceRouter } from './modules/intelligence/intelligence.routes.js';
import { auditRouter } from './modules/integrations/audit.routes.js';
import { backupRouter } from './modules/integrations/backup.routes.js';

export function createApp() {
  const app = express();

  app.use(cors({ origin: env.corsOrigin }));
  app.use(express.json({
    verify: (req, _res, buffer) => {
      (req as express.Request & { rawBody?: Buffer }).rawBody = Buffer.from(buffer);
    },
  }));

  app.get('/api/health', (_req, res) => {
    res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/analytics', requireAuth, requireRole('ADMIN', 'STAFF'), analyticsRouter);
  app.use('/api/groups', requireAuth, requireRole('ADMIN', 'STAFF'), groupsRouter);
  app.use('/api/members', requireAuth, requireRole('ADMIN', 'STAFF'), membersRouter);
  app.use('/api/auctions', requireAuth, requireRole('ADMIN', 'STAFF'), auctionsRouter);
  app.use('/api/payments', requireAuth, requireRole('ADMIN', 'STAFF'), paymentsRouter);
  app.use('/api/automation', requireAuth, requireRole('ADMIN', 'STAFF'), automationRouter);
  app.use('/api/integrations', integrationsRouter);
  app.use('/api/portal', portalRouter);
  app.use('/api/enquiries', enquiriesRouter);
  app.use('/api/intelligence', intelligenceRouter);
  app.use('/api/audit', requireAuth, requireRole('ADMIN', 'STAFF'), auditRouter);
  app.use('/api/backups', requireAuth, requireRole('ADMIN', 'STAFF'), backupRouter);

  const distCandidates = [
    path.resolve(process.cwd(), 'frontend', 'dist'),
    path.resolve(process.cwd(), '..', 'frontend', 'dist'),
  ];
  const frontendDist = distCandidates.find((p) => fs.existsSync(path.join(p, 'index.html')));

  if (frontendDist) {
    app.use(express.static(frontendDist));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(frontendDist, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}
