import path from 'node:path';

export const env = {
  port: Number(process.env.PORT ?? 4000),
  dbPath: process.env.DB_PATH ?? path.resolve(process.cwd(), 'data', 'chitfund.db'),
  corsOrigin: process.env.CORS_ORIGIN ?? '*',
  automationIntervalMs: Number(process.env.AUTOMATION_INTERVAL_MS ?? 60_000),
  authSecret: process.env.AUTH_SECRET ?? 'chitflow-pro-dev-secret-change-in-prod',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '24h',
  publicBaseUrl: process.env.PUBLIC_BASE_URL ?? 'https://pay.chitflow.in',
  whatsappApiUrl: process.env.WHATSAPP_API_URL ?? '',
  whatsappToken: process.env.WHATSAPP_TOKEN ?? '',
  twilioAccountSid: process.env.TWILIO_ACCOUNT_SID ?? '',
  twilioAuthToken: process.env.TWILIO_AUTH_TOKEN ?? '',
  twilioFromNumber: process.env.TWILIO_FROM_NUMBER ?? '',
  paymentWebhookSecret: process.env.PAYMENT_WEBHOOK_SECRET ?? 'chitflow-webhook-secret',
};
