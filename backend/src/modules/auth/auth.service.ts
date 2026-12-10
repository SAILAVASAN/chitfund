import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { getDb, hashPassword } from '../../db/database.js';
import { AppError } from '../../middleware/errorHandler.js';

export type UserRole = 'ADMIN' | 'STAFF' | 'MEMBER';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  member_id: number | null;
}

const loginSchema = z.object({
  email: z.string().trim().email().transform((email) => email.toLowerCase()),
  password: z.string().min(8).max(72),
});

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(key, 'hex'), Buffer.from(derived, 'hex'));
}

function signToken(payload: AuthUser): string {
  return jwt.sign(payload, env.authSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

export function verifyToken(token: string): AuthUser {
  try {
    const decoded = jwt.verify(token, env.authSecret) as jwt.JwtPayload & AuthUser;
    return {
      id: decoded.id,
      name: decoded.name,
      email: decoded.email,
      role: decoded.role,
      member_id: decoded.member_id ?? null,
    };
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      throw new AppError(401, 'Session expired. Please sign in again.', 'TOKEN_EXPIRED');
    }
    throw new AppError(401, 'Invalid authentication token', 'UNAUTHORIZED');
  }
}

export class AuthService {
  login(payload: unknown, ipAddress?: string) {
    const parsed = loginSchema.parse(payload);
    const db = getDb();
    const email = parsed.email;

    const attempt = db.prepare(`
      SELECT failed_attempts, locked_until
      FROM login_attempts
      WHERE email = ?
    `).get(email) as { failed_attempts: number; locked_until: string | null } | undefined;

    if (attempt?.locked_until) {
      const lockActive = db.prepare("SELECT locked_until > datetime('now') AS active FROM login_attempts WHERE email = ?")
        .get(email) as { active: number } | undefined;
      if (lockActive?.active === 1) {
        db.prepare(`
          INSERT INTO audit_events (actor_email, action, entity_type, status, details, ip_address)
          VALUES (?, 'LOGIN_BLOCKED', 'USER', 'BLOCKED', 'Login rejected because account is temporarily locked', ?)
        `).run(email, ipAddress ?? null);
        throw new AppError(429, 'Too many failed attempts. Try again in 15 minutes.', 'LOGIN_LOCKED');
      }
      db.prepare('DELETE FROM login_attempts WHERE email = ?').run(email);
    }

    const user = db
      .prepare('SELECT id, name, email, password_hash, role, member_id FROM users WHERE email = ?')
      .get(email) as
      | { id: number; name: string; email: string; password_hash: string; role: UserRole; member_id: number | null }
      | undefined;

    if (!user || !verifyPassword(parsed.password, user.password_hash)) {
      db.prepare(`
        INSERT INTO login_attempts (email, failed_attempts, last_attempt_at, updated_at)
        VALUES (?, 1, datetime('now'), datetime('now'))
        ON CONFLICT(email) DO UPDATE SET
          failed_attempts = failed_attempts + 1,
          last_attempt_at = datetime('now'),
          updated_at = datetime('now'),
          locked_until = CASE
            WHEN failed_attempts + 1 >= 5 THEN datetime('now', '+15 minutes')
            ELSE locked_until
          END
      `).run(email);

      const updated = db.prepare('SELECT failed_attempts FROM login_attempts WHERE email = ?').get(email) as { failed_attempts: number };
      db.prepare(`
        INSERT INTO audit_events (actor_email, action, entity_type, status, details, ip_address)
        VALUES (?, 'LOGIN_FAILED', 'USER', 'FAILED', ?, ?)
      `).run(email, `${updated.failed_attempts} of 5 failed attempts`, ipAddress ?? null);

      throw new AppError(updated.failed_attempts >= 5 ? 429 : 401,
        updated.failed_attempts >= 5
          ? 'Too many failed attempts. Try again in 15 minutes.'
          : 'Invalid email or password',
        updated.failed_attempts >= 5 ? 'LOGIN_LOCKED' : 'INVALID_CREDENTIALS');
    }

    db.prepare('DELETE FROM login_attempts WHERE email = ?').run(email);
    db.prepare(`
      INSERT INTO audit_events (actor_user_id, actor_email, action, entity_type, entity_id, status, details, ip_address)
      VALUES (?, ?, 'LOGIN_SUCCESS', 'USER', ?, 'SUCCESS', 'User signed in successfully', ?)
    `).run(user.id, email, String(user.id), ipAddress ?? null);

    const authUser: AuthUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      member_id: user.member_id ?? null,
    };
    return { token: signToken(authUser), user: authUser };
  }

  register(payload: unknown) {
    const registerSchema = z.object({
      name: z.string().trim().min(2).max(120),
      email: z.string().email(),
      password: z.string().min(8).max(72),
    });
    const parsed = registerSchema.parse(payload);
    const db = getDb();
    const existingUser = db
      .prepare('SELECT id FROM users WHERE email = ?')
      .get(parsed.email.toLowerCase().trim());

    if (existingUser) {
      throw new AppError(409, 'Email already in use', 'EMAIL_CONFLICT');
    }

    const hashedPassword = hashPassword(parsed.password);
    const result = db
      .prepare(
        'INSERT INTO users (name, email, password_hash, role, member_id) VALUES (?, ?, ?, ?, ?)'
      )
      .run(parsed.name, parsed.email.toLowerCase().trim(), hashedPassword, 'MEMBER', null);

    const newUser: AuthUser = {
      id: Number(result.lastInsertRowid),
      name: parsed.name,
      email: parsed.email,
      role: 'MEMBER',
      member_id: null,
    };

    return { token: signToken(newUser), user: newUser };
  }

  createAccount(payload: unknown, actor?: AuthUser) {
    const schema = z.object({
      name: z.string().trim().min(2).max(120),
      email: z.string().email(),
      password: z.string().min(8).max(72),
      role: z.enum(['ADMIN', 'STAFF', 'MEMBER']),
      member_id: z.number().int().positive().nullable().optional(),
    });
    const parsed = schema.parse(payload);
    const db = getDb();

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(parsed.email.toLowerCase().trim());
    if (existing) {
      throw new AppError(409, 'An account already exists for this email', 'ACCOUNT_EXISTS');
    }

    const result = db.prepare(`
      INSERT INTO users (name, email, password_hash, role, member_id)
      VALUES (?, ?, ?, ?, ?)
    `).run(parsed.name, parsed.email.toLowerCase().trim(), hashPassword(parsed.password), parsed.role, parsed.member_id ?? null);

    db.prepare(`
      INSERT INTO audit_events (actor_user_id, actor_email, action, entity_type, entity_id, details)
      VALUES (?, ?, 'ACCOUNT_CREATED', 'USER', ?, ?)
    `).run(actor?.id ?? null, actor?.email ?? null, String(result.lastInsertRowid), `Created ${parsed.role} account ${parsed.email}`);

    return db.prepare('SELECT id, name, email, role, member_id FROM users WHERE id = ?').get(result.lastInsertRowid);
  }

  requestPasswordReset(payload: unknown) {
    const parsed = z.object({ email: z.string().email() }).parse(payload);
    const db = getDb();
    const email = parsed.email.toLowerCase().trim();
    const user = db.prepare('SELECT id, email FROM users WHERE email = ?').get(email) as { id: number; email: string } | undefined;

    if (user) {
      const rawToken = crypto.randomBytes(32).toString('base64url');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      db.prepare("DELETE FROM password_reset_tokens WHERE user_id = ? OR expires_at <= datetime('now')").run(user.id);
      db.prepare(`
        INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
        VALUES (?, ?, datetime('now', '+30 minutes'))
      `).run(user.id, tokenHash);
      db.prepare(`
        INSERT INTO audit_events (actor_email, action, entity_type, entity_id, details)
        VALUES (?, 'PASSWORD_RESET_REQUESTED', 'USER', ?, 'Password reset requested')
      `).run(email, String(user.id));

      if (env.nodeEnv !== 'production') {
        return { reset_token: rawToken, expires_in_minutes: 30 };
      }
    }

    return { message: 'If that email exists, a password reset link has been sent.' };
  }

  resetPassword(payload: unknown) {
    const parsed = z.object({
      token: z.string().min(32).max(128),
      password: z.string().min(8).max(72),
    }).parse(payload);
    const db = getDb();
    const tokenHash = crypto.createHash('sha256').update(parsed.token).digest('hex');
    const reset = db.prepare(`
      SELECT rt.id, rt.user_id
      FROM password_reset_tokens rt
      WHERE rt.token_hash = ? AND rt.used_at IS NULL AND rt.expires_at > datetime('now')
    `).get(tokenHash) as { id: number; user_id: number } | undefined;

    if (!reset) {
      throw new AppError(400, 'Reset link is invalid or expired', 'INVALID_RESET_TOKEN');
    }

    db.exec('BEGIN');
    try {
      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(parsed.password), reset.user_id);
      db.prepare("UPDATE password_reset_tokens SET used_at = datetime('now') WHERE id = ?").run(reset.id);
      db.prepare(`
        INSERT INTO audit_events (actor_user_id, action, entity_type, entity_id, details)
        VALUES (?, 'PASSWORD_RESET_COMPLETED', 'USER', ?, 'Password reset completed')
      `).run(reset.user_id, String(reset.user_id));
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }

    return { message: 'Password updated successfully.' };
  }

  setupMemberAccount(payload: unknown) {
    const parsed = z.object({
      token: z.string().min(32).max(128),
      password: z.string().min(8).max(72),
    }).parse(payload);

    const db = getDb();
    const tokenHash = crypto.createHash('sha256').update(parsed.token).digest('hex');
    const invite = db.prepare(`
      SELECT id, user_id
      FROM password_reset_tokens
      WHERE token_hash = ? AND used_at IS NULL AND expires_at > datetime('now')
    `).get(tokenHash) as { id: number; user_id: number } | undefined;

    if (!invite) {
      throw new AppError(400, 'Invitation link is invalid or expired', 'INVALID_INVITE_TOKEN');
    }

    db.exec('BEGIN');
    try {
      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(parsed.password), invite.user_id);
      db.prepare("UPDATE password_reset_tokens SET used_at = datetime('now') WHERE id = ?").run(invite.id);
      db.prepare(`
        INSERT INTO audit_events (actor_user_id, action, entity_type, entity_id, details)
        VALUES (?, 'MEMBER_ACCOUNT_ACTIVATED', 'USER', ?, 'Member completed secure account setup')
      `).run(invite.user_id, String(invite.user_id));
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }

    return { message: 'Account activated successfully. You can now sign in.' };
  }
}
