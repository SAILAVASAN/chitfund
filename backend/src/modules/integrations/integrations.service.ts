import crypto from 'node:crypto';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { getDb } from '../../db/database.js';
import { AppError } from '../../middleware/errorHandler.js';
import { RazorpayProvider } from './razorpayProvider.js';

const webhookSchema = z.object({
  link_code: z.string().min(4),
  gateway_ref: z.string().min(3).optional(),
  amount: z.number().int().positive().optional(),
});

export class IntegrationsService {
  getOrCreatePaymentLink(installmentId: number) {
    const db = getDb();
    const inst = db
      .prepare(`
        SELECT i.*, g.name AS group_name, m.full_name AS member_name, m.phone AS member_phone
        FROM installments i
        JOIN chit_groups g ON g.id = i.group_id
        JOIN members m ON m.id = i.member_id
        WHERE i.id = ?
      `)
      .get(installmentId) as
      | {
          id: number;
          net_payable: number;
          paid_amount: number;
          status: string;
          cycle_number: number;
          group_name: string;
          member_name: string;
          member_phone: string;
        }
      | undefined;

    if (!inst) {
      throw new AppError(404, 'Installment not found', 'INSTALLMENT_NOT_FOUND');
    }
    if (inst.status === 'PAID') {
      throw new AppError(400, 'Installment is already paid', 'ALREADY_PAID');
    }

    const existing = db
      .prepare("SELECT * FROM payment_links WHERE installment_id = ? AND status = 'ACTIVE' ORDER BY id DESC LIMIT 1")
      .get(installmentId);
    if (existing) return existing;

    const amount = Math.max(1, inst.net_payable - inst.paid_amount);
    const linkCode = `UPI-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const note = encodeURIComponent(`${inst.group_name} Cycle ${inst.cycle_number}`);
    const upiUri = `upi://pay?pa=chitflow@icici&pn=ChitFlow%20Pro&am=${amount}&cu=INR&tn=${note}&tr=${linkCode}`;
    const shortUrl = `${env.publicBaseUrl}/p/${linkCode}`;

    const res = db
      .prepare(`
        INSERT INTO payment_links (installment_id, link_code, upi_uri, short_url, amount, status)
        VALUES (?, ?, ?, ?, ?, 'ACTIVE')
      `)
      .run(installmentId, linkCode, upiUri, shortUrl, amount);

    return db.prepare('SELECT * FROM payment_links WHERE id = ?').get(Number(res.lastInsertRowid));
  }

  async sendReminder(installmentId: number, channel: 'WHATSAPP' | 'SMS' = 'WHATSAPP') {
    const db = getDb();
    const inst = db
      .prepare(`
        SELECT i.id, i.member_id, i.net_payable, i.due_date, i.cycle_number,
               g.name AS group_name, m.full_name AS member_name, m.phone AS member_phone
        FROM installments i
        JOIN chit_groups g ON g.id = i.group_id
        JOIN members m ON m.id = i.member_id
        WHERE i.id = ?
      `)
      .get(installmentId) as
      | {
          id: number;
          member_id: number;
          net_payable: number;
          due_date: string;
          cycle_number: number;
          group_name: string;
          member_name: string;
          member_phone: string;
        }
      | undefined;

    if (!inst) {
      throw new AppError(404, 'Installment not found', 'INSTALLMENT_NOT_FOUND');
    }

    const link = this.getOrCreatePaymentLink(installmentId) as { short_url: string; link_code: string };
    const messageBody = `Hi ${inst.member_name}, your ${inst.group_name} (Cycle ${inst.cycle_number}) installment of ₹${inst.net_payable.toLocaleString('en-IN')} is due on ${inst.due_date}. Pay via UPI: ${link.short_url}`;

    let providerMode: 'LIVE' | 'SANDBOX' = 'SANDBOX';
    let deliveryStatus: 'SENT' | 'DELIVERED' | 'FAILED' = 'DELIVERED';

    if (channel === 'WHATSAPP' && env.whatsappApiUrl && env.whatsappToken) {
      providerMode = 'LIVE';
      try {
        const resp = await fetch(env.whatsappApiUrl, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${env.whatsappToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: inst.member_phone.replace(/\s+/g, ''),
            type: 'text',
            text: { body: messageBody },
          }),
        });
        deliveryStatus = resp.ok ? 'SENT' : 'FAILED';
      } catch {
        deliveryStatus = 'FAILED';
      }
    } else if (channel === 'SMS' && env.twilioAccountSid && env.twilioAuthToken && env.twilioFromNumber) {
      providerMode = 'LIVE';
      try {
        const auth = Buffer.from(`${env.twilioAccountSid}:${env.twilioAuthToken}`).toString('base64');
        const params = new URLSearchParams({
          To: inst.member_phone.replace(/\s+/g, ''),
          From: env.twilioFromNumber,
          Body: messageBody,
        });
        const resp = await fetch(
          `https://api.twilio.com/2010-04-01/Accounts/${env.twilioAccountSid}/Messages.json`,
          {
            method: 'POST',
            headers: {
              Authorization: `Basic ${auth}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: params.toString(),
          },
        );
        deliveryStatus = resp.ok ? 'SENT' : 'FAILED';
      } catch {
        deliveryStatus = 'FAILED';
      }
    }

    const res = db
      .prepare(`
        INSERT INTO notification_dispatches
          (installment_id, member_id, channel, recipient_phone, message_body, payment_link_url, provider_mode, delivery_status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        inst.id,
        inst.member_id,
        channel,
        inst.member_phone,
        messageBody,
        link.short_url,
        providerMode,
        deliveryStatus,
      );

    return {
      dispatch: db.prepare('SELECT * FROM notification_dispatches WHERE id = ?').get(Number(res.lastInsertRowid)),
      link,
    };
  }

  reconcileUpiWebhook(payload: unknown) {
    const parsed = webhookSchema.parse(payload);
    const db = getDb();

    const link = db
      .prepare('SELECT * FROM payment_links WHERE link_code = ?')
      .get(parsed.link_code) as
      | { id: number; installment_id: number; amount: number; status: string; link_code: string }
      | undefined;

    if (!link) {
      throw new AppError(404, 'Payment link not found', 'LINK_NOT_FOUND');
    }
    if (link.status === 'PAID') {
      throw new AppError(400, 'Payment link already reconciled', 'ALREADY_RECONCILED');
    }

    const inst = db
      .prepare(`
        SELECT i.id, i.member_id, i.net_payable, m.full_name AS member_name, g.name AS group_name
        FROM installments i
        JOIN members m ON m.id = i.member_id
        JOIN chit_groups g ON g.id = i.group_id
        WHERE i.id = ?
      `)
      .get(link.installment_id) as
      | { id: number; member_id: number; net_payable: number; member_name: string; group_name: string }
      | undefined;

    if (!inst) {
      throw new AppError(404, 'Linked installment not found', 'INSTALLMENT_NOT_FOUND');
    }

    const paidAmount = parsed.amount ?? link.amount;
    const gatewayRef = parsed.gateway_ref ?? `UTR${Date.now().toString().slice(-8)}`;
    const receiptNo = `RCP-UPI-${Date.now().toString().slice(-5)}-${inst.id}`;

    db.exec('BEGIN');
    try {
      db.prepare(`
        UPDATE payment_links
        SET status = 'PAID', gateway_ref = ?, paid_at = datetime('now')
        WHERE id = ?
      `).run(gatewayRef, link.id);

      db.prepare(`
        UPDATE installments
        SET paid_amount = ?, paid_at = datetime('now'), payment_method = 'UPI_LINK', receipt_no = ?, status = 'PAID'
        WHERE id = ?
      `).run(paidAmount, receiptNo, inst.id);

      db.prepare('UPDATE members SET reliability_score = MIN(100, reliability_score + 1) WHERE id = ?').run(
        inst.member_id,
      );

      db.prepare(`
        INSERT INTO automation_logs (rule_key, action_type, target_summary, status, details)
        VALUES ('UPI_WEBHOOK', 'AUTO_RECONCILED', ?, 'SUCCESS', ?)
      `).run(
        `${inst.member_name} • ${inst.group_name}`,
        `Auto-reconciled ₹${paidAmount.toLocaleString('en-IN')} via ${link.link_code} (Ref: ${gatewayRef}, Receipt: ${receiptNo}).`,
      );

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    return {
      link_code: link.link_code,
      gateway_ref: gatewayRef,
      receipt_no: receiptNo,
      paid_amount: paidAmount,
      installment_id: inst.id,
    };
  }

  async reconcileProviderPayment(payload: {
    provider: 'RAZORPAY';
    providerEventId: string;
    providerPaymentId: string;
    providerLinkId?: string;
    reference?: string;
    amountPaise: number;
  }) {
    const db = getDb();

    const existingEvent = db
      .prepare('SELECT * FROM payment_events WHERE provider = ? AND provider_event_id = ?')
      .get(payload.provider, payload.providerEventId);
    if (existingEvent) {
      return { already_processed: true, provider_event_id: payload.providerEventId };
    }

    let link = payload.providerLinkId
      ? db.prepare('SELECT * FROM payment_links WHERE provider_link_id = ?').get(payload.providerLinkId)
      : undefined;

    if (!link && payload.reference) {
      link = db.prepare('SELECT * FROM payment_links WHERE link_code = ?').get(payload.reference) as typeof link;
    }

    if (!link) {
      throw new AppError(404, 'Provider payment link could not be matched', 'PAYMENT_LINK_NOT_FOUND');
    }

    const matchedLink = link as {
      id: number;
      installment_id: number;
      amount: number;
      status: string;
      link_code: string;
    };

    if (matchedLink.status === 'PAID') {
      db.prepare(`
        INSERT INTO payment_events
          (provider, provider_event_id, provider_payment_id, payment_link_id, installment_id, amount, status, payload_json)
        VALUES (?, ?, ?, ?, ?, ?, 'ALREADY_PAID', ?)
      `).run(
        payload.provider,
        payload.providerEventId,
        payload.providerPaymentId,
        matchedLink.id,
        matchedLink.installment_id,
        payload.amountPaise / 100,
        JSON.stringify(payload),
      );
      return { already_processed: true, provider_event_id: payload.providerEventId };
    }

    const amountRupees = payload.amountPaise / 100;
    if (!Number.isInteger(amountRupees) || amountRupees !== matchedLink.amount) {
      throw new AppError(409, 'Verified payment amount does not match the linked installment', 'PAYMENT_AMOUNT_MISMATCH');
    }

    const inst = db.prepare(`
      SELECT i.id, i.member_id, i.net_payable, i.paid_amount, i.status,
             m.full_name AS member_name, g.name AS group_name
      FROM installments i
      JOIN members m ON m.id = i.member_id
      JOIN chit_groups g ON g.id = i.group_id
      WHERE i.id = ?
    `).get(matchedLink.installment_id) as
      | { id: number; member_id: number; net_payable: number; paid_amount: number; status: string; member_name: string; group_name: string }
      | undefined;

    if (!inst || inst.status === 'PAID') {
      throw new AppError(404, 'Linked installment is unavailable or already paid', 'INSTALLMENT_NOT_FOUND');
    }

    const outstanding = inst.net_payable - inst.paid_amount;
    if (amountRupees > outstanding) {
      throw new AppError(409, 'Verified payment exceeds the outstanding amount', 'PAYMENT_OVERPAYMENT');
    }

    const receiptNo = `RCP-RZP-${Date.now().toString().slice(-8)}-${inst.id}`;

    db.exec('BEGIN');
    try {
      db.prepare(`
        UPDATE payment_links
        SET status = 'PAID', gateway_ref = ?, paid_at = datetime('now'), provider = ?, provider_link_id = COALESCE(provider_link_id, ?)
        WHERE id = ? AND status != 'PAID'
      `).run(payload.providerPaymentId, payload.provider, payload.providerLinkId ?? null, matchedLink.id);

      db.prepare(`
        UPDATE installments
        SET paid_amount = ?, paid_at = datetime('now'), payment_method = 'RAZORPAY', receipt_no = ?, status = 'PAID'
        WHERE id = ? AND status != 'PAID'
      `).run(inst.paid_amount + amountRupees, receiptNo, inst.id);

      db.prepare(`
        INSERT INTO payment_events
          (provider, provider_event_id, provider_payment_id, payment_link_id, installment_id, amount, status, payload_json)
        VALUES (?, ?, ?, ?, ?, ?, 'PROCESSED', ?)
      `).run(
        payload.provider,
        payload.providerEventId,
        payload.providerPaymentId,
        matchedLink.id,
        inst.id,
        amountRupees,
        JSON.stringify(payload),
      );

      db.prepare('UPDATE members SET reliability_score = MIN(100, reliability_score + 1) WHERE id = ?').run(inst.member_id);
      db.prepare(`
        INSERT INTO automation_logs (rule_key, action_type, target_summary, status, details)
        VALUES ('RAZORPAY_WEBHOOK', 'AUTO_RECONCILED', ?, 'SUCCESS', ?)
      `).run(
        `${inst.member_name} • ${inst.group_name}`,
        `Provider-verified ₹${amountRupees.toLocaleString('en-IN')} payment reconciled (Provider: ${payload.provider}, Payment: ${payload.providerPaymentId}, Receipt: ${receiptNo}).`,
      );

      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }

    return {
      already_processed: false,
      provider_event_id: payload.providerEventId,
      provider_payment_id: payload.providerPaymentId,
      receipt_no: receiptNo,
      paid_amount: amountRupees,
      installment_id: inst.id,
    };
  }

  listDispatches(limit = 25) {
    const db = getDb();
    return db
      .prepare(`
        SELECT d.*, m.full_name AS member_name
        FROM notification_dispatches d
        JOIN members m ON m.id = d.member_id
        ORDER BY d.id DESC
        LIMIT ?
      `)
      .all(limit);
  }

  listPaymentLinks() {
    const db = getDb();
    return db
      .prepare(`
        SELECT pl.*, i.cycle_number, i.status AS installment_status,
               m.full_name AS member_name, g.name AS group_name
        FROM payment_links pl
        JOIN installments i ON i.id = pl.installment_id
        JOIN members m ON m.id = i.member_id
        JOIN chit_groups g ON g.id = i.group_id
        ORDER BY pl.id DESC
      `)
      .all();
  }
}
