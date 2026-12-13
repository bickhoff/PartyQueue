/** Data shapes shared between the API and the browser. */

export interface Track {
  id: string;
  title: string;
  artist: string;
  albumCover: string;
  durationMs: number;
}

export interface QueueEntry {
  id: string;
  trackId: string;
  title: string;
  artist: string;
  albumCover: string;
  bpm: number | null;
  musicalKey: string | null;
  /** `null` for tracks the music service added on its own. */
  requestedBy: string | null;
  /** True if the current visitor made this request and may remove it. */
  isMine: boolean;
}

export interface NowPlaying extends QueueEntry {
  progressMs: number;
  durationMs: number;
  isPlaying: boolean;
}

export interface QueueView {
  currentSong: NowPlaying | null;
  queue: QueueEntry[];
}

export type AccentColor = 'primary' | 'secondary' | 'tertiary';

export interface Suggestion {
  id: string;
  trackId: string;
  title: string;
  artist: string;
  albumCover: string;
  category: string;
  color: AccentColor;
  votes: number;
  hasVoted: boolean;
  expiresAt: string;
}

export interface Photo {
  id: string;
  url: string;
  thumbnailUrl: string;
  kind: 'image' | 'video';
  uploadedBy: string;
  uploadedAt: string;
}

export interface MustPlaySong {
  id: string;
  trackId: string;
  title: string;
  artist: string;
  albumCover: string;
  playedCount: number;
}

export interface DjStats {
  totalRequests: number;
  totalPlayed: number;
  leaderboard: { name: string; total: number; played: number }[];
  totalPhotoViews: number;
  topPhotos: (Photo & { views: number })[];
}

export interface Settings {
  eventName: string;
  partyVibe: string;
  baseBpm: number;
  aiEnabled: boolean;
  autoSelectWinner: boolean;
  smartQueue: boolean;
  aiSuggestionCount: number;
  lastfmSuggestionCount: number;
}

/** The part of the configuration every visitor may see. */
export interface PublicConfig {
  eventName: string;
  aiEnabled: boolean;
  demoMode: boolean;
}

export interface SpotifyStatus {
  configured: boolean;
  connected: boolean;
  redirectUri: string;
}

export type LiveEvent = 'queue' | 'suggestions' | 'photos';

/** Display name of requests made by the automatic DJ. */
export const AI_DJ_NAME = 'AI DJ';
