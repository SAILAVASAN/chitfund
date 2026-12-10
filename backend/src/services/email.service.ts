import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

export interface MemberInviteEmail {
  to: string;
  memberName: string;
  setupUrl: string;
  expiresInMinutes: number;
}

export class EmailService {
  private createTransport() {
    if (!env.smtpHost || !env.smtpUser || !env.smtpPassword) {
      throw new Error('SMTP is not configured');
    }

    return nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPassword,
      },
    });
  }

  async sendMemberInvite(invite: MemberInviteEmail): Promise<{ accepted: string[]; messageId: string }> {
    const transporter = this.createTransport();
    const result = await transporter.sendMail({
      from: env.smtpFrom,
      to: invite.to,
      subject: 'Activate your ChitFlow member account',
      text: `Welcome to ChitFlow, ${invite.memberName}.\n\nActivate your secure member account: ${invite.setupUrl}\n\nThis one-time link expires in ${invite.expiresInMinutes} minutes.\n\nDo not share this link with anyone.`,
      html: `
        <div style="background:#f4f6f9;padding:32px;font-family:Arial,sans-serif;color:#0f172a">
          <div style="max-width:560px;margin:auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:32px">
            <div style="color:#047857;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1px">Secure member invitation</div>
            <h1 style="font-size:24px;margin:12px 0 8px">Welcome to ChitFlow, ${invite.memberName}</h1>
            <p style="font-size:14px;line-height:22px;color:#475569">Activate your member portal to view chit groups, dues, auctions, payments, receipts, and reliability updates.</p>
            <a href="${invite.setupUrl}" style="display:inline-block;margin-top:16px;background:#065f46;color:#ffffff;text-decoration:none;padding:14px 20px;border-radius:10px;font-size:14px;font-weight:700">Activate member account</a>
            <p style="margin-top:20px;font-size:12px;line-height:20px;color:#64748b">This one-time setup link expires in ${invite.expiresInMinutes} minutes. Do not share it with anyone.</p>
          </div>
        </div>
      `,
    });

    return {
      accepted: result.accepted.map(String),
      messageId: result.messageId,
    };
  }
}
