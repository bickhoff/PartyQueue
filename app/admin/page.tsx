'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import PhotoLibrary from '@/components/admin/PhotoLibrary';
import SettingsForm from '@/components/admin/SettingsForm';
import SpotifyCard from '@/components/admin/SpotifyCard';
import Spinner from '@/components/Spinner';
import { showToast } from '@/components/Toast';
import { api, errorMessage } from '@/lib/api';
import { usePublicConfig } from '@/lib/hooks';
import type { Settings, SpotifyStatus } from '@/lib/types';

const SPOTIFY_RESULTS: Record<string, string> = {
  denied: 'Du hast die Berechtigung abgelehnt.',
  state: 'Die Anmeldung ist abgelaufen. Bitte noch einmal versuchen.',
  failed: 'Spotify hat die Anmeldung abgelehnt. Prüfe Client ID und Secret.',
};

export default function AdminPage() {
  const router = useRouter();
  const { demoMode } = usePublicConfig();
  const [data, setData] = useState<{ settings: Settings; spotify: SpotifyStatus } | null>(null);

  useEffect(() => {
    api<{ settings: Settings; spotify: SpotifyStatus }>('/api/settings')
      .then(setData)
      .catch((error) => showToast('Einstellungen nicht geladen', errorMessage(error), 'error'));

    // Result of the redirect back from Spotify.
    const result = new URLSearchParams(window.location.search).get('spotify');
    if (result === 'success') showToast('Spotify ist verbunden');
    else if (result) showToast('Spotify nicht verbunden', SPOTIFY_RESULTS[result], 'error');
  }, []);

  const logout = async () => {
    await api('/api/auth/login', { method: 'DELETE' });
    router.replace('/');
  };

  return (
    <main className="max-w-2xl mx-auto p-6 pt-12 pb-24 space-y-8">
      <header className="text-center">
        <h1 className="font-headline text-4xl md:text-5xl font-extrabold mb-2">
          Admin <span className="text-gradient-gold">Dashboard</span>
        </h1>
        <p className="text-on-surface-variant">Einstellungen für den Gastgeber</p>
      </header>

      {data ? (
        <>
          <SettingsForm initial={data.settings} />
          <SpotifyCard spotify={data.spotify} demoMode={demoMode} />
          <PhotoLibrary />
        </>
      ) : (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      )}

      <nav className="flex justify-center gap-6 text-sm font-medium text-on-surface-variant">
        <Link href="/" className="underline underline-offset-4">Zur Jukebox</Link>
        <Link href="/dj" className="underline underline-offset-4">Zum DJ-Pult</Link>
        <button onClick={logout} className="underline underline-offset-4">Abmelden</button>
      </nav>
    </main>
  );
}
