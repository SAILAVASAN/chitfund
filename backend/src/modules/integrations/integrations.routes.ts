import { Router } from 'express';
import { env } from '../../config/env.js';
import { requireAuth } from '../../middleware/authMiddleware.js';
import { AppError } from '../../middleware/errorHandler.js';
import { IntegrationsService } from './integrations.service.js';

const service = new IntegrationsService();
export const integrationsRouter = Router();

integrationsRouter.get('/dispatches', requireAuth, (req, res) => {
  const limit = req.query.limit ? Number(req.query.limit) : 25;
  res.json({ success: true, data: service.listDispatches(limit) });
});

integrationsRouter.get('/payment-links', requireAuth, (_req, res) => {
  res.json({ success: true, data: service.listPaymentLinks() });
});

integrationsRouter.post('/payment-links/:installmentId', requireAuth, async (req, res) => {
  const installmentId = Number(req.params.installmentId);
  const channel = req.body?.channel === 'SMS' ? 'SMS' : 'WHATSAPP';
  const send = req.body?.send !== false;
  if (send) {
    const result = await service.sendReminder(installmentId, channel);
    res.status(201).json({ success: true, data: result });
    return;
  }
  const link = service.getOrCreatePaymentLink(installmentId);
  res.status(201).json({ success: true, data: { link } });
});

// Public webhook endpoint for Razorpay/Cashfree UPI callbacks
integrationsRouter.post('/webhooks/upi', (req, res) => {
  const secret = req.headers['x-webhook-secret'];
  if (secret !== env.paymentWebhookSecret) {
    throw new AppError(401, 'Invalid webhook signature', 'INVALID_WEBHOOK_SECRET');
  }
  const result = service.reconcileUpiWebhook(req.body);
  res.json({ success: true, data: result });
});

// Authenticated simulation endpoint for dashboard demo
integrationsRouter.post('/webhooks/upi/simulate', requireAuth, (req, res) => {
  const result = service.reconcileUpiWebhook(req.body);
  res.json({ success: true, data: result });
});
