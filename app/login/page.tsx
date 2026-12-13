'use client';

import { useState } from 'react';
import Link from 'next/link';
import { api, errorMessage, safeNextPath } from '@/lib/api';
import { usePublicConfig } from '@/lib/hooks';

export default function LoginPage() {
  const { demoMode } = usePublicConfig();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const login = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsBusy(true);
    const next = safeNextPath(new URLSearchParams(window.location.search).get('next'));
    try {
      // Logging in from the kiosk page only unlocks the kiosk, not the admin area.
      await api('/api/auth/login', { body: { password, kiosk: next === '/kiosk' } });
      // A full navigation, because `next` can also be an API route.
      window.location.assign(next);
    } catch (e) {
      setError(errorMessage(e));
      setIsBusy(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <form onSubmit={login} className="glass-card w-full max-w-sm p-8 rounded-2xl space-y-5">
        <h1 className="font-headline text-3xl font-bold text-center">Gastgeber-Login</h1>
        {demoMode ? (
          <p className="text-sm text-on-surface-variant text-center">In der Demo brauchst du kein Passwort.</p>
        ) : (
          <label className="block">
            <span className="block mb-2 text-sm font-semibold">Passwort</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoFocus
              className="w-full px-4 py-3 rounded-xl bg-surface-container-lowest border border-white/10 focus:outline-none focus:ring-2 focus:ring-secondary/50"
            />
          </label>
        )}
        {error && <p role="alert" className="text-error text-sm">{error}</p>}
        <button type="submit" disabled={isBusy} className="w-full py-3 rounded-xl bg-gradient-to-br from-primary to-primary-container text-white font-semibold disabled:opacity-50">
          {demoMode ? 'Als Gastgeber ausprobieren' : 'Anmelden'}
        </button>
        <p className="text-center text-sm">
          <Link href="/" className="text-on-surface-variant underline underline-offset-4">Zurück zur Jukebox</Link>
        </p>
      </form>
    </main>
  );
}
