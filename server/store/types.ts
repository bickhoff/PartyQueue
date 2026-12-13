import type { AccentColor, Settings } from '@/lib/types';

export type SongSource = 'guest' | 'ai' | 'dj';

export interface SongRecord {
  id: string;
  trackId: string;
  title: string;
  artist: string;
  albumCover: string;
  bpm: number | null;
  musicalKey: string | null;
  requestedBy: string;
  guestId: string | null;
  source: SongSource;
  requestedAt: string;
  /** Set once the song has been handed over to the music player. */
  queuedAt: string | null;
  removedAt: string | null;
}

export type NewSong = Omit<SongRecord, 'id' | 'requestedAt' | 'queuedAt' | 'removedAt'>;

export interface SuggestionRecord {
  id: string;
  trackId: string;
  title: string;
  artist: string;
  albumCover: string;
  category: string;
  color: AccentColor;
  expiresAt: string;
  voterKeys: string[];
}

export type NewSuggestion = Omit<SuggestionRecord, 'id' | 'voterKeys'>;

export interface PhotoRecord {
  id: string;
  url: string;
  thumbnailUrl: string;
  kind: 'image' | 'video';
  uploadedBy: string;
  uploadedAt: string;
  views: number;
  /** Object names in file storage, needed to delete the files again. */
  storagePaths: string[];
}

export type NewPhoto = Omit<PhotoRecord, 'id' | 'uploadedAt' | 'views'>;

export interface MustPlayRecord {
  id: string;
  trackId: string;
  title: string;
  artist: string;
  albumCover: string;
  playedCount: number;
}

export type NewMustPlay = Omit<MustPlayRecord, 'id' | 'playedCount'>;

export interface SpotifyTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

/** Everything stored under a key, with its value type. */
export interface SettingValues {
  app: Partial<Settings>;
  spotifyTokens: SpotifyTokens;
}

export interface Store {
  songs: {
    /** Newest first. */
    list(): Promise<SongRecord[]>;
    add(song: NewSong & { queuedAt?: string | null }): Promise<SongRecord>;
    markQueued(id: string): Promise<void>;
    markRemoved(id: string): Promise<void>;
    /** Deletes songs of the AI DJ that have not been played yet. */
    deletePendingAi(): Promise<number>;
  };
  suggestions: {
    list(): Promise<SuggestionRecord[]>;
    replace(suggestions: NewSuggestion[]): Promise<SuggestionRecord[]>;
    addVote(id: string, voterKey: string): Promise<void>;
    removeVote(id: string, voterKey: string): Promise<void>;
  };
  photos: {
    /** Newest first. */
    list(): Promise<PhotoRecord[]>;
    get(id: string): Promise<PhotoRecord | null>;
    add(photo: NewPhoto): Promise<PhotoRecord>;
    delete(id: string): Promise<void>;
    incrementViews(id: string): Promise<void>;
  };
  mustPlay: {
    list(): Promise<MustPlayRecord[]>;
    add(song: NewMustPlay): Promise<void>;
    remove(id: string): Promise<void>;
    incrementPlayed(id: string): Promise<void>;
  };
  settings: {
    get<K extends keyof SettingValues>(key: K): Promise<SettingValues[K] | null>;
    set<K extends keyof SettingValues>(key: K, value: SettingValues[K]): Promise<void>;
  };
  files: {
    /** Returns the public URL of the stored file. */
    upload(path: string, data: Uint8Array, contentType: string): Promise<string>;
    remove(paths: string[]): Promise<void>;
  };
}
