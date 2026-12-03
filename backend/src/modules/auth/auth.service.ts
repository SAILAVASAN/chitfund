import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { getDb } from '../../db/database.js';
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
  email: z.string().email(),
  password: z.string().min(4),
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
  login(payload: unknown) {
    const parsed = loginSchema.parse(payload);
    const db = getDb();
    const user = db
      .prepare('SELECT id, name, email, password_hash, role, member_id FROM users WHERE email = ?')
      .get(parsed.email.toLowerCase().trim()) as
      | { id: number; name: string; email: string; password_hash: string; role: UserRole; member_id: number | null }
      | undefined;

    if (!user || !verifyPassword(parsed.password, user.password_hash)) {
      throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const authUser: AuthUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      member_id: user.member_id ?? null,
    };
    return { token: signToken(authUser), user: authUser };
  }
}
