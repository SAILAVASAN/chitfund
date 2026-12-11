import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(process.cwd(), '..', '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const nodeEnv = process.env.NODE_ENV ?? 'development';

function requiredProductionSecret(name: string, fallback: string): string {
  const value = process.env[name];
  if (nodeEnv === 'production' && !value) {
    throw new Error(`${name} is required in production`);
  }
  return value ?? fallback;
}

export const env = {
  port: Number(process.env.PORT ?? 4000),
  dbPath:
    process.env.DB_PATH ??
    (process.env.VERCEL ? '/tmp/chitfund.db' : path.resolve(process.cwd(), 'data', 'chitfund.db')),
  backupDir: process.env.BACKUP_DIR ?? '',
  corsOrigin: process.env.CORS_ORIGIN ?? '*',
  automationIntervalMs: Number(process.env.AUTOMATION_INTERVAL_MS ?? 60_000),
  authSecret: requiredProductionSecret('AUTH_SECRET', 'chitflow-pro-dev-secret-change-in-prod'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '24h',
  publicBaseUrl: process.env.PUBLIC_BASE_URL ?? 'https://pay.chitflow.in',
  whatsappApiUrl: process.env.WHATSAPP_API_URL ?? '',
  whatsappToken: process.env.WHATSAPP_TOKEN ?? '',
  twilioAccountSid: process.env.TWILIO_ACCOUNT_SID ?? '',
  twilioAuthToken: process.env.TWILIO_AUTH_TOKEN ?? '',
  twilioFromNumber: process.env.TWILIO_FROM_NUMBER ?? '',
  paymentWebhookSecret: requiredProductionSecret('PAYMENT_WEBHOOK_SECRET', 'chitflow-webhook-secret'),
  razorpayKeyId: process.env.RAZORPAY_KEY_ID ?? '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET ?? '',
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET ?? '',
  nodeEnv,
  smtpHost: process.env.SMTP_HOST ?? '',
  smtpPort: Number(process.env.SMTP_PORT ?? 587),
  smtpSecure: process.env.SMTP_SECURE === 'true',
  smtpUser: process.env.SMTP_USER ?? '',
  smtpPassword: process.env.SMTP_PASSWORD ?? '',
  smtpFrom: process.env.SMTP_FROM ?? 'ChitFlow Pro <no-reply@chitflow.in>',
};
