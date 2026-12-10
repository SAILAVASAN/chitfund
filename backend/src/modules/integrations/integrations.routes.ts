import { Router } from 'express';
import { env } from '../../config/env.js';
import { requireAuth } from '../../middleware/authMiddleware.js';
import { AppError } from '../../middleware/errorHandler.js';
import { IntegrationsService } from './integrations.service.js';
import { RazorpayProvider } from './razorpayProvider.js';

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

// Public provider webhook: verify Razorpay signature and payment status before ledger reconciliation.
integrationsRouter.post('/webhooks/razorpay', async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  const rawBody = (req as Express.Request & { rawBody?: Buffer }).rawBody;
  const provider = new RazorpayProvider();

  if (typeof signature !== 'string' || !rawBody || !provider.verifyWebhookSignature(rawBody, signature)) {
    throw new AppError(401, 'Invalid Razorpay webhook signature', 'INVALID_WEBHOOK_SIGNATURE');
  }

  const event = req.body as {
    event?: string;
    payload?: {
      payment?: { entity?: { id?: string; amount?: number; status?: string } };
      payment_link?: { entity?: { id?: string; reference_id?: string } };
    };
  };

  if (event.event !== 'payment.captured' && event.event !== 'payment_link.paid') {
    res.json({ success: true, data: { ignored: true } });
    return;
  }

  const payment = event.payload?.payment?.entity;
  const paymentLink = event.payload?.payment_link?.entity;
  const paymentId = payment?.id;

  if (!paymentId || payment.status !== 'captured') {
    throw new AppError(400, 'Captured payment details are required', 'INVALID_PAYMENT_EVENT');
  }

  const verification = await provider.verifyPaymentStatus(paymentId);
  if (!verification || verification.status !== 'captured') {
    throw new AppError(409, 'Provider payment was not captured', 'PAYMENT_NOT_CAPTURED');
  }

  const result = await service.reconcileProviderPayment({
    provider: 'RAZORPAY',
    providerEventId: `${event.event}:${paymentId}`,
    providerPaymentId: paymentId,
    providerLinkId: paymentLink?.id,
    reference: paymentLink?.reference_id,
    amountPaise: verification.amountPaise,
  });

  res.json({ success: true, data: result });
});

// Authenticated simulation endpoint for dashboard demo only; never replaces provider verification in production.
integrationsRouter.post('/webhooks/upi/simulate', requireAuth, (req, res) => {
  if (env.nodeEnv === 'production') {
    throw new AppError(404, 'Demo payment reconciliation is disabled in production', 'DEMO_DISABLED');
  }
  const result = service.reconcileUpiWebhook(req.body);
  res.json({ success: true, data: result });
});
