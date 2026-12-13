import type { Track } from '@/lib/types';
import { spotifyConfig } from '../config';
import type { Store, SpotifyTokens } from '../store/types';
import type { MusicProvider, Playback } from './types';

const API = 'https://api.spotify.com/v1';
const TOKEN_URL = 'https://accounts.spotify.com/api/token';
/** Spotify limits search results to 10 per request for apps in development mode. */
const MAX_SEARCH_RESULTS = 10;
const PLAYBACK_CACHE_MS = 5000;

interface SpotifyTrack {
  id: string;
  type?: string;
  name: string;
  artists: { name: string }[];
  album: { images?: { url: string }[] };
  duration_ms: number;
}

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
}

const toTrack = (t: SpotifyTrack): Track => ({
  id: t.id,
  title: t.name,
  artist: t.artists.map((a) => a.name).join(', '),
  albumCover: t.album.images?.[0]?.url ?? '',
  durationMs: t.duration_ms,
});

/** Podcast episodes can show up in the player and are ignored. */
const isTrack = (item: SpotifyTrack | null | undefined): item is SpotifyTrack =>
  !!item && (item.type === undefined || item.type === 'track');

async function requestToken(params: Record<string, string>): Promise<TokenResponse> {
  const { clientId, clientSecret } = spotifyConfig();
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
    },
    body: new URLSearchParams(params),
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Spotify token request failed with status ${response.status}`);
  return response.json() as Promise<TokenResponse>;
}

/** Exchanges the code of the OAuth callback for tokens of the host account. */
export async function exchangeCode(code: string): Promise<SpotifyTokens> {
  const data = await requestToken({
    grant_type: 'authorization_code',
    code,
    redirect_uri: spotifyConfig().redirectUri,
  });
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token!,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
}

export class SpotifyProvider implements MusicProvider {
  private appToken: { value: string; expiresAt: number } | null = null;
  private blockedUntil = 0;
  private playbackCache: { value: Playback; at: number } | null = null;
  private readonly knownTracks = new Map<string, Track>();

  constructor(private readonly store: Store) {}

  async search(query: string, limit: number): Promise<Track[]> {
    const params = new URLSearchParams({
      q: query,
      type: 'track',
      limit: String(Math.min(limit, MAX_SEARCH_RESULTS)),
    });
    const response = await this.call(`/search?${params}`, await this.getAppToken());
    if (!response?.ok) return [];
    const data = (await response.json()) as { tracks?: { items: SpotifyTrack[] } };
    return (data.tracks?.items ?? []).map((item) => this.remember(toTrack(item)));
  }

  async getTrack(id: string): Promise<Track | null> {
    const known = this.knownTracks.get(id);
    if (known) return known;
    const response = await this.call(`/tracks/${encodeURIComponent(id)}`, await this.getAppToken());
    if (!response?.ok) return null;
    return this.remember(toTrack((await response.json()) as SpotifyTrack));
  }

  async getPlayback(): Promise<Playback> {
    if (this.playbackCache && Date.now() - this.playbackCache.at < PLAYBACK_CACHE_MS) {
      return this.playbackCache.value;
    }
    const value: Playback = { current: null, upNext: [] };
    const token = await this.getHostToken();
    if (token) {
      const [playing, queue] = await Promise.all([
        this.call('/me/player/currently-playing', token),
        this.call('/me/player/queue', token),
      ]);
      // 204 means that nothing is playing.
      if (playing?.status === 200) {
        const data = (await playing.json()) as { item: SpotifyTrack | null; progress_ms: number; is_playing: boolean };
        if (isTrack(data.item)) {
          value.current = { ...toTrack(data.item), progressMs: data.progress_ms, isPlaying: data.is_playing };
        }
      }
      if (queue?.status === 200) {
        const data = (await queue.json()) as { queue: SpotifyTrack[] };
        value.upNext = data.queue.filter(isTrack).map(toTrack);
      }
    }
    this.playbackCache = { value, at: Date.now() };
    return value;
  }

  enqueue(trackId: string): Promise<boolean> {
    const uri = encodeURIComponent(`spotify:track:${trackId}`);
    return this.control('POST', `/me/player/queue?uri=${uri}`);
  }

  skip(): Promise<boolean> {
    return this.control('POST', '/me/player/next');
  }

  pause(): Promise<boolean> {
    return this.control('PUT', '/me/player/pause');
  }

  resume(): Promise<boolean> {
    return this.control('PUT', '/me/player/play');
  }

  async isConnected(): Promise<boolean> {
    return (await this.store.settings.get('spotifyTokens')) !== null;
  }

  private async control(method: 'POST' | 'PUT', path: string): Promise<boolean> {
    this.playbackCache = null;
    const token = await this.getHostToken();
    if (!token) return false;
    const response = await this.call(path, token, method);
    return response?.ok ?? false;
  }

  /** Performs an API request. Returns null while rate limited or on network errors. */
  private async call(path: string, token: string | null, method = 'GET'): Promise<Response | null> {
    if (!token || Date.now() < this.blockedUntil) return null;
    try {
      const response = await fetch(`${API}${path}`, {
        method,
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
        signal: AbortSignal.timeout(10_000),
      });
      if (response.status === 429) {
        const seconds = Number(response.headers.get('Retry-After')) || 60;
        this.blockedUntil = Date.now() + (seconds + 2) * 1000;
        console.warn(`Spotify rate limit reached, pausing requests for ${seconds} seconds`);
        return null;
      }
      if (!response.ok) console.warn(`Spotify ${method} ${path.split('?')[0]} returned ${response.status}`);
      return response;
    } catch (error) {
      console.error('Spotify request failed:', error);
      return null;
    }
  }

  /** Token of the app itself, sufficient for searching the catalog. */
  private async getAppToken(): Promise<string | null> {
    if (this.appToken && Date.now() < this.appToken.expiresAt) return this.appToken.value;
    try {
      const data = await requestToken({ grant_type: 'client_credentials' });
      this.appToken = { value: data.access_token, expiresAt: Date.now() + (data.expires_in - 60) * 1000 };
      return this.appToken.value;
    } catch (error) {
      console.error(error);
      return null;
    }
  }

  /** Token of the host account, needed to control playback. */
  private async getHostToken(): Promise<string | null> {
    const tokens = await this.store.settings.get('spotifyTokens');
    if (!tokens) return null;
    if (Date.now() < tokens.expiresAt - 60_000) return tokens.accessToken;
    try {
      const data = await requestToken({ grant_type: 'refresh_token', refresh_token: tokens.refreshToken });
      await this.store.settings.set('spotifyTokens', {
        accessToken: data.access_token,
        refreshToken: data.refresh_token ?? tokens.refreshToken,
        expiresAt: Date.now() + data.expires_in * 1000,
      });
      return data.access_token;
    } catch (error) {
      console.error(error);
      return null;
    }
  }

  private remember(track: Track): Track {
    if (this.knownTracks.size > 500) this.knownTracks.clear();
    this.knownTracks.set(track.id, track);
    return track;
  }
}
