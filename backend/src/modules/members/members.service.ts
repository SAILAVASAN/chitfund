import { z } from 'zod';
import { AppError } from '../../middleware/errorHandler.js';
import { MembersRepository } from './members.repository.js';
import crypto from 'node:crypto';
import { getDb, hashPassword } from '../../db/database.js';
import { env } from '../../config/env.js';
import { EmailService } from '../../services/email.service.js';

const createMemberSchema = z.object({
  full_name: z.string().min(2).max(80),
  phone: z.string().min(8).max(20),
  email: z.string().email(),
  kyc_status: z.enum(['VERIFIED', 'PENDING', 'REJECTED']).default('PENDING'),
  pan_number: z.string().max(16).optional(),
  address: z.string().max(160).optional(),
});

export class MembersService {
  constructor(private readonly repo = new MembersRepository()) {}

  listMembers() {
    return this.repo.findAll();
  }

  createMember(payload: unknown) {
    const parsed = createMemberSchema.parse(payload);
    try {
      return this.repo.create(parsed);
    } catch {
      throw new AppError(409, 'Member with this phone number already exists', 'DUPLICATE_MEMBER');
    }
  }

  updateKyc(id: number, status: unknown) {
    const kyc = z.enum(['VERIFIED', 'PENDING', 'REJECTED']).parse(status);
    const updated = this.repo.updateKyc(id, kyc);
    if (!updated) {
      throw new AppError(404, 'Member not found', 'MEMBER_NOT_FOUND');
    }
    return updated;
  }

  async inviteMember(id: number) {
    const db = getDb();
    const member = db
      .prepare('SELECT id, full_name, phone, email FROM members WHERE id = ?')
      .get(id) as
      | { id: number; full_name: string; phone: string; email: string }
      | undefined;

    if (!member) {
      throw new AppError(404, 'Member not found', 'MEMBER_NOT_FOUND');
    }

    let user = db.prepare('SELECT id FROM users WHERE member_id = ?').get(id) as { id: number } | undefined;
    if (!user) {
      const existingEmail = db.prepare('SELECT id FROM users WHERE email = ?').get(member.email.toLowerCase().trim());
      if (existingEmail) {
        throw new AppError(409, 'This email is already linked to another account', 'ACCOUNT_EXISTS');
      }
      const randomPassword = crypto.randomBytes(32).toString('base64url');
      const result = db
        .prepare(`
        INSERT INTO users (name, email, password_hash, role, member_id)
        VALUES (?, ?, ?, 'MEMBER', ?)
      `)
        .run(member.full_name, member.email.toLowerCase().trim(), hashPassword(randomPassword), id);
      user = { id: Number(result.lastInsertRowid) };
    }

    const rawToken = crypto.randomBytes(32).toString('base64url');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    db.prepare('DELETE FROM password_reset_tokens WHERE user_id = ?').run(user.id);
    db.prepare(`
      INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
      VALUES (?, ?, datetime('now', '+30 minutes'))
    `).run(user.id, tokenHash);

    const setupUrl = `${env.publicBaseUrl}/setup/${rawToken}`;
    const message = `Welcome to ChitFlow, ${member.full_name}. Activate your member portal securely: ${setupUrl}. This link expires in 30 minutes.`;

    let emailStatus: 'SENT' | 'SANDBOX' | 'FAILED' = 'SANDBOX';
    let emailProviderId: string | null = null;

    if (env.smtpHost && env.smtpUser && env.smtpPassword) {
      try {
        const emailResult = await new EmailService().sendMemberInvite({
          to: member.email,
          memberName: member.full_name,
          setupUrl,
          expiresInMinutes: 30,
        });
        emailStatus = 'SENT';
        emailProviderId = emailResult.messageId;
      } catch (error) {
        emailStatus = 'FAILED';
      }
    }

    db.prepare(`
      INSERT INTO audit_events (actor_email, action, entity_type, entity_id, status, details)
      VALUES (?, 'MEMBER_INVITE_EMAIL', 'MEMBER', ?, ?, ?)
    `).run(
      member.email,
      String(member.id),
      emailStatus,
      emailProviderId ? `SMTP accepted message ${emailProviderId}` : 'SMTP not configured; setup link available for manual delivery',
    );

    return {
      member_id: member.id,
      member_name: member.full_name,
      phone: member.phone,
      email: member.email,
      setup_url: setupUrl,
      setup_token: env.nodeEnv === 'production' ? undefined : rawToken,
      expires_in_minutes: 30,
      email_status: emailStatus,
      message,
    };
  }
}
