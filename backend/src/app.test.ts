import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import { getDb } from './db/database.js';

async function startTestServer() {
  const app = createApp();
  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Test server address unavailable');
  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    close: () => new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve())),
  };
}

describe('ChitFlow API', () => {
  it('returns health status', async () => {
    const server = await startTestServer();
    try {
      const response = await fetch(`${server.baseUrl}/api/health`);
      const body = await response.json();
      expect(response.status).toBe(200);
      expect(body.success).toBe(true);
      expect(body.status).toBe('ok');
    } finally {
      await server.close();
    }
  });

  it('rejects protected API access without authentication', async () => {
    const server = await startTestServer();
    try {
      const response = await fetch(`${server.baseUrl}/api/members`);
      const body = await response.json();
      expect(response.status).toBe(401);
      expect(body.success).toBe(false);
      expect(body.error.code).toBe('UNAUTHORIZED');
    } finally {
      await server.close();
    }
  });

  it('temporarily locks an account after five failed login attempts', async () => {
    const server = await startTestServer();
    try {
      let lastStatus = 0;
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const response = await fetch(`${server.baseUrl}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'lockout-test@chitflow.in', password: 'incorrect8' }),
        });
        lastStatus = response.status;
      }
      expect(lastStatus).toBe(429);
    } finally {
      await server.close();
    }
  });

  it('allows valid administrator login', async () => {
    const server = await startTestServer();
    try {
      const response = await fetch(`${server.baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@chitflow.in', password: 'admin123' }),
      });
      const body = await response.json();
      expect(response.status).toBe(200);
      expect(body.success).toBe(true);
      expect(body.data.user.role).toBe('ADMIN');
      expect(body.data.token).toBeTruthy();
    } finally {
      await server.close();
    }
  });

  it('enforces secure member setup validation, token reuse prevention, and portal isolation', async () => {
    const server = await startTestServer();
    try {
      const adminRes = await fetch(`${server.baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@chitflow.in', password: 'admin123' }),
      });
      const adminToken = (await adminRes.json()).data.token as string;

      // Admin cannot access member portal
      const adminPortalRes = await fetch(`${server.baseUrl}/api/portal/me`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      expect(adminPortalRes.status).toBe(403);

      // Generate invite for member 6
      const inviteRes = await fetch(`${server.baseUrl}/api/members/6/invite`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      expect(inviteRes.status).toBe(201);
      const inviteBody = await inviteRes.json();
      const setupToken = inviteBody.data.setup_token as string;
      expect(setupToken).toBeTruthy();

      // Invalid token fails validation
      const invalidValidate = await fetch(`${server.baseUrl}/api/auth/member/setup/validate?token=invalid-token-123`);
      expect(invalidValidate.status).toBe(400);

      // Valid token passes validation
      const validValidate = await fetch(
        `${server.baseUrl}/api/auth/member/setup/validate?token=${encodeURIComponent(setupToken)}`,
      );
      expect(validValidate.status).toBe(200);
      const validateBody = await validValidate.json();
      expect(validateBody.data.valid).toBe(true);

      // Weak password rejected
      const weakSetup = await fetch(`${server.baseUrl}/api/auth/member/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: setupToken, password: 'weakpassword', confirm_password: 'weakpassword' }),
      });
      expect(weakSetup.status).toBe(400);

      // Strong password activates account
      const strongPass = 'MemberPass#2026';
      const setupRes = await fetch(`${server.baseUrl}/api/auth/member/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: setupToken, password: strongPass, confirm_password: strongPass }),
      });
      expect(setupRes.status).toBe(200);

      // Reused token is rejected
      const reuseRes = await fetch(`${server.baseUrl}/api/auth/member/setup/validate?token=${encodeURIComponent(setupToken)}`);
      expect(reuseRes.status).toBe(400);
      expect((await reuseRes.json()).error.code).toBe('INVITE_TOKEN_USED');

      // Expired token is rejected
      const db = getDb();
      const expiredRaw = crypto.randomBytes(32).toString('base64url');
      const expiredHash = crypto.createHash('sha256').update(expiredRaw).digest('hex');
      const memberUser = db.prepare('SELECT id FROM users WHERE member_id = 6').get() as { id: number };
      db.prepare(`
        INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
        VALUES (?, ?, datetime('now', '-5 minutes'))
      `).run(memberUser.id, expiredHash);
      const expiredRes = await fetch(
        `${server.baseUrl}/api/auth/member/setup/validate?token=${encodeURIComponent(expiredRaw)}`,
      );
      expect(expiredRes.status).toBe(400);
      expect((await expiredRes.json()).error.code).toBe('INVITE_TOKEN_EXPIRED');

      // Member login works and is strictly isolated to /api/portal
      const memberLogin = await fetch(`${server.baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: validateBody.data.email, password: strongPass }),
      });
      expect(memberLogin.status).toBe(200);
      const memberToken = (await memberLogin.json()).data.token as string;

      const memberPortal = await fetch(`${server.baseUrl}/api/portal/me`, {
        headers: { Authorization: `Bearer ${memberToken}` },
      });
      expect(memberPortal.status).toBe(200);
      const memberPortalJson = await memberPortal.json();
      const openAuc = memberPortalJson.data.open_auctions.find((a: { has_won: number }) => a.has_won === 0);

      for (const adminPath of ['/api/members', '/api/analytics/overview', '/api/payments', '/api/audit']) {
        const blocked = await fetch(`${server.baseUrl}${adminPath}`, {
          headers: { Authorization: `Bearer ${memberToken}` },
        });
        expect(blocked.status).toBe(403);
      }

      // Member with PENDING KYC cannot place a bid
      expect(openAuc).toBeTruthy();
      db.prepare("UPDATE members SET kyc_status = 'PENDING' WHERE id = 6").run();
      const kycBlockedBid = await fetch(`${server.baseUrl}/api/portal/auctions/${openAuc.id}/bid`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${memberToken}`,
        },
        body: JSON.stringify({ bid_discount: openAuc.bid_discount + 10000 }),
      });
      expect(kycBlockedBid.status).toBe(403);
      expect((await kycBlockedBid.json()).error.code).toBe('KYC_REQUIRED');

      // Member can also sign in using their mobile number
      const mobileLogin = await fetch(`${server.baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: inviteBody.data.phone, password: strongPass }),
      });
      expect(mobileLogin.status).toBe(200);

      // Resend invite revokes previous token and enforces 3-per-15m rate limit
      db.prepare('DELETE FROM member_invites WHERE member_id = 6').run();
      const firstSend = await fetch(`${server.baseUrl}/api/members/6/invite`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      expect(firstSend.status).toBe(201);
      const firstToken = (await firstSend.json()).data.setup_token as string;

      const resend = await fetch(`${server.baseUrl}/api/members/6/invite/resend`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      expect(resend.status).toBe(201);

      const oldTokenCheck = await fetch(
        `${server.baseUrl}/api/auth/member/setup/validate?token=${encodeURIComponent(firstToken)}`,
      );
      expect(oldTokenCheck.status).toBe(400);

      const thirdSend = await fetch(`${server.baseUrl}/api/members/6/invite/resend`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      expect(thirdSend.status).toBe(201);

      const fourthRateLimited = await fetch(`${server.baseUrl}/api/members/6/invite/resend`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      expect(fourthRateLimited.status).toBe(429);
      expect((await fourthRateLimited.json()).error.code).toBe('INVITE_RATE_LIMITED');
    } finally {
      await server.close();
    }
  });
});
