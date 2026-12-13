import { lastfmApiKey } from '../config';

export const isLastfmConfigured = () => !!lastfmApiKey();

export async function similarTracks(artist: string, title: string, limit: number) {
  const params = new URLSearchParams({
    method: 'track.getsimilar',
    artist,
    track: title,
    api_key: lastfmApiKey()!,
    format: 'json',
    limit: String(limit),
  });
  const response = await fetch(`https://ws.audioscrobbler.com/2.0/?${params}`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Last.fm returned status ${response.status}`);
  const data = (await response.json()) as {
    similartracks?: { track?: { name: string; artist: { name: string } }[] };
  };
  return (data.similartracks?.track ?? []).map((t) => ({ title: t.name, artist: t.artist.name }));
}
