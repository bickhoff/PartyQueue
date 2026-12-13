import { beforeAll, describe, expect, it, vi } from 'vitest';
import { safeNextPath } from '@/lib/api';
import { createSessionToken, readSessionToken } from '@/server/auth/session';
import { consume } from '@/server/rate-limit';
import { guestName, settingsPatch } from '@/server/schemas';
import { detectFileType } from '@/server/services/photos';

beforeAll(() => vi.stubEnv('SESSION_SECRET', 'test-secret-with-at-least-32-characters'));

describe('session token', () => {
  it('returns the role of a valid token', () => {
    expect(readSessionToken(createSessionToken('admin'))).toBe('admin');
  });

  it('rejects a forged role', () => {
    const [, signature] = createSessionToken('kiosk').split('.');
    const forged = Buffer.from(JSON.stringify({ role: 'admin', exp: Date.now() + 60_000 })).toString('base64url');
    expect(readSessionToken(`${forged}.${signature}`)).toBeNull();
  });

  it('rejects expired and malformed tokens', () => {
    expect(readSessionToken(createSessionToken('admin', -1))).toBeNull();
    expect(readSessionToken('nonsense')).toBeNull();
    expect(readSessionToken(undefined)).toBeNull();
  });
});

describe('rate limit', () => {
  it('blocks after the maximum and recovers after the window', () => {
    expect(consume('test', 2, 1000, 0)).toBe(true);
    expect(consume('test', 2, 1000, 10)).toBe(true);
    expect(consume('test', 2, 1000, 20)).toBe(false);
    expect(consume('test', 2, 1000, 1001)).toBe(true);
  });
});

describe('input validation', () => {
  it('reserves the names used by the app', () => {
    expect(guestName.safeParse('AI DJ').success).toBe(false);
    expect(guestName.safeParse('  Alex ').data).toBe('Alex');
  });

  it('refuses unknown settings', () => {
    expect(settingsPatch.safeParse({ spotifyTokens: 'x' }).success).toBe(false);
  });

  it('only follows paths of this app after login', () => {
    expect(safeNextPath('/dj')).toBe('/dj');
    expect(safeNextPath('//evil.example')).toBe('/admin');
    expect(safeNextPath('https://evil.example')).toBe('/admin');
    expect(safeNextPath('/\\evil.example')).toBe('/admin');
  });

  it('detects uploads by their content', () => {
    expect(detectFileType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))?.contentType).toBe('image/jpeg');
    expect(detectFileType(new TextEncoder().encode('<svg onload="alert(1)">'))).toBeNull();
    expect(detectFileType(new TextEncoder().encode('<html>'))).toBeNull();
  });
});
