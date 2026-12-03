import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { requireAuth } from './middleware/authMiddleware.js';
import { analyticsRouter } from './modules/analytics/analytics.routes.js';
import { auctionsRouter } from './modules/auctions/auctions.routes.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { automationRouter } from './modules/automation/automation.routes.js';
import { groupsRouter } from './modules/groups/groups.routes.js';
import { integrationsRouter } from './modules/integrations/integrations.routes.js';
import { membersRouter } from './modules/members/members.routes.js';
import { paymentsRouter } from './modules/payments/payments.routes.js';
import { portalRouter } from './modules/portal/portal.routes.js';

export function createApp() {
  const app = express();

  app.use(cors({ origin: env.corsOrigin }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/analytics', requireAuth, analyticsRouter);
  app.use('/api/groups', requireAuth, groupsRouter);
  app.use('/api/members', requireAuth, membersRouter);
  app.use('/api/auctions', requireAuth, auctionsRouter);
  app.use('/api/payments', requireAuth, paymentsRouter);
  app.use('/api/automation', requireAuth, automationRouter);
  app.use('/api/integrations', integrationsRouter);
  app.use('/api/portal', portalRouter);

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
