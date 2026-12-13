import Card from '@/components/Card';
import Icon from '@/components/Icon';
import type { SpotifyStatus } from '@/lib/types';

export default function SpotifyCard({ spotify, demoMode }: { spotify: SpotifyStatus; demoMode: boolean }) {
  return (
    <Card title="Spotify" icon="music" iconColor="text-[#1DB954]">
      {demoMode ? (
        <p className="text-on-surface-variant text-sm">
          In der Demo spielt ein simulierter Player. In einer echten Installation verbindest du hier dein Spotify-Premium-Konto.
        </p>
      ) : (
        <>
          <p className="flex items-center gap-2 text-sm">
            <Icon name={spotify.connected ? 'checkCircle' : 'alert'} className={`size-5 ${spotify.connected ? 'text-[#1DB954]' : 'text-error'}`} />
            {spotify.connected ? 'Verbunden' : 'Noch nicht verbunden'}
          </p>
          <div className="bg-surface-container p-4 rounded-xl text-xs text-on-surface-variant space-y-2">
            <p>
              Trage im{' '}
              <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noreferrer" className="text-secondary underline">
                Spotify Developer Dashboard
              </a>{' '}
              diese Redirect URI ein:
            </p>
            <code className="block break-all bg-surface-container-lowest p-2 rounded text-secondary">{spotify.redirectUri}</code>
            <p>Du brauchst ein Spotify-Premium-Konto.</p>
          </div>
          {spotify.configured ? (
            <a href="/api/auth/spotify" className="inline-block bg-[#1DB954] text-black font-bold py-3 px-6 rounded-full text-sm">
              {spotify.connected ? 'Neu verbinden' : 'Mit Spotify verbinden'}
            </a>
          ) : (
            <p className="text-error text-sm">SPOTIFY_CLIENT_ID und SPOTIFY_CLIENT_SECRET fehlen noch.</p>
          )}
        </>
      )}
    </Card>
  );
}
