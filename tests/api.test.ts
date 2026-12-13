import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as login } from '@/app/api/auth/login/route';
import { GET as getStats } from '@/app/api/dj/stats/route';

beforeEach(() => {
  vi.stubEnv('DEMO_MODE', 'false');
  vi.stubEnv('ADMIN_PASSWORD', 'correct-horse-battery');
  vi.stubEnv('SESSION_SECRET', 'test-secret-with-at-least-32-characters');
});

const segment = { params: Promise.resolve({}) };
const sessionCookie = (response: Response) =>
  response.headers.getSetCookie().find((cookie) => cookie.startsWith('pq_session='));
const loginRequest = (password: string, headers: Record<string, string> = {}) =>
  new NextRequest('http://localhost/api/auth/login', {
    method: 'POST',
    headers,
    body: JSON.stringify({ password }),
  });

describe('login', () => {
  it('rejects a wrong password', async () => {
    const response = await login(loginRequest('wrong'), segment);
    expect(response.status).toBe(401);
    expect(sessionCookie(response)).toBeUndefined();
  });

  it('sets an HttpOnly session cookie for the right password', async () => {
    const response = await login(loginRequest('correct-horse-battery'), segment);
    expect(response.status).toBe(200);
    expect(sessionCookie(response)).toMatch(/HttpOnly.*SameSite=lax/i);
  });

  it('refuses requests from other websites', async () => {
    const headers = { origin: 'https://evil.example', host: 'localhost' };
    expect((await login(loginRequest('correct-horse-battery', headers), segment)).status).toBe(403);
  });

  it('stops guessing after ten attempts from one address', async () => {
    const headers = { 'x-forwarded-for': '203.0.113.7' };
    for (let i = 0; i < 10; i++) await login(loginRequest('wrong', headers), segment);
    expect((await login(loginRequest('correct-horse-battery', headers), segment)).status).toBe(429);
  });
});

describe('host routes', () => {
  it('are closed without a session', async () => {
    const response = await getStats(new NextRequest('http://localhost/api/dj/stats'), segment);
    expect(response.status).toBe(401);
  });
});
