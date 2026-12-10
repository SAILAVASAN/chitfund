import { describe, expect, it } from 'vitest';
import { createApp } from './app.js';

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
});
