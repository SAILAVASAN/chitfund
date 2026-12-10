import crypto from 'node:crypto';
import { env } from '../../config/env.js';
import type { CreatedProviderPaymentLink, PaymentProvider, PaymentVerification, PaymentLinkRequest } from './paymentProvider.js';

export class RazorpayProvider implements PaymentProvider {
  async createPaymentLink(request: PaymentLinkRequest): Promise<CreatedProviderPaymentLink> {
    if (!env.razorpayKeyId || !env.razorpayKeySecret) {
      throw new Error('Razorpay credentials are not configured');
    }

    const response = await fetch('https://api.razorpay.com/v1/payment_links', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${env.razorpayKeyId}:${env.razorpayKeySecret}`).toString('base64')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: request.amountPaise,
        currency: 'INR',
        reference_id: request.reference,
        description: request.description,
        callback_url: request.callbackUrl,
        callback_method: 'get',
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Razorpay payment-link creation failed: ${body.slice(0, 300)}`);
    }

    const link = await response.json() as { id: string; short_url: string; status: string };
    return {
      provider: 'RAZORPAY',
      providerLinkId: link.id,
      shortUrl: link.short_url,
      status: link.status,
    };
  }

  async verifyPaymentStatus(paymentId: string): Promise<PaymentVerification | null> {
    if (!env.razorpayKeyId || !env.razorpayKeySecret) return null;

    const response = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
      headers: {
        Authorization: `Basic ${Buffer.from(`${env.razorpayKeyId}:${env.razorpayKeySecret}`).toString('base64')}`,
      },
    });

    if (response.status === 404) return null;
    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Razorpay payment verification failed: ${body.slice(0, 300)}`);
    }

    const payment = await response.json() as { id: string; status: string; amount: number; invoice_id?: string };
    if (!['captured', 'authorized', 'failed', 'pending'].includes(payment.status)) return null;

    return {
      providerPaymentId: payment.id,
      providerReference: payment.invoice_id ?? payment.id,
      amountPaise: payment.amount,
      status: payment.status as PaymentVerification['status'],
    };
  }

  verifyWebhookSignature(rawBody: Buffer, signature: string): boolean {
    if (!env.razorpayWebhookSecret) return false;
    const expected = crypto.createHmac('sha256', env.razorpayWebhookSecret).update(rawBody).digest('hex');
    const actual = Buffer.from(signature);
    const wanted = Buffer.from(expected);
    return actual.length === wanted.length && crypto.timingSafeEqual(actual, wanted);
  }
}
