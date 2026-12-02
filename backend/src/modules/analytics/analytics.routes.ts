import { Router } from 'express';
import { AnalyticsService } from './analytics.service.js';

const service = new AnalyticsService();
export const analyticsRouter = Router();

analyticsRouter.get('/overview', (_req, res) => {
  res.json({ success: true, data: service.getOverview() });
});
