import { randomBytes } from 'node:crypto';
import { singleton } from './singleton';

const env = (name: string) => process.env[name]?.trim() || undefined;

export function isDemoMode(): boolean {
  return env('DEMO_MODE') === 'true';
}

export function appUrl(): string {
  return (env('APP_URL') ?? env('RENDER_EXTERNAL_URL') ?? 'http://127.0.0.1:3000').replace(/\/+$/, '');
}

export function sessionSecret(): string {
  const secret = env('SESSION_SECRET');
  if (secret && secret.length >= 32) return secret;
  // The demo has nothing to protect, so a throwaway secret per start is fine.
  if (isDemoMode()) return singleton('demo-secret', () => randomBytes(32).toString('hex'));
  throw new Error('SESSION_SECRET is missing or shorter than 32 characters. Run `npm run setup`.');
}

export function adminPassword(): string | undefined {
  return env('ADMIN_PASSWORD');
}

export function supabaseConfig() {
  const url = env('SUPABASE_URL');
  const serviceKey = env('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) {
    throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required. Run `npm run setup` or set DEMO_MODE=true.');
  }
  return { url, serviceKey };
}

export function spotifyConfig() {
  return {
    clientId: env('SPOTIFY_CLIENT_ID') ?? '',
    clientSecret: env('SPOTIFY_CLIENT_SECRET') ?? '',
    redirectUri: `${appUrl()}/api/auth/callback/spotify`,
  };
}

export function geminiConfig() {
  return { apiKey: env('GEMINI_API_KEY'), model: env('GEMINI_MODEL') ?? 'gemma-4-31b-it' };
}

export function lastfmApiKey(): string | undefined {
  return env('LASTFM_API_KEY');
}

export function defaultEventName(): string {
  return env('EVENT_NAME') ?? 'PartyQueue';
}

export function timeZone(): string {
  return env('TIMEZONE') ?? 'Europe/Berlin';
}
