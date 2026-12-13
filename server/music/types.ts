import type { Track } from '@/lib/types';

export interface Playback {
  current: (Track & { progressMs: number; isPlaying: boolean }) | null;
  /** What the player will play next, in order. */
  upNext: Track[];
}

/** The streaming service behind the jukebox. */
export interface MusicProvider {
  search(query: string, limit: number): Promise<Track[]>;
  getTrack(id: string): Promise<Track | null>;
  getPlayback(): Promise<Playback>;
  /** Each control method resolves to false if the player did not accept it. */
  enqueue(trackId: string): Promise<boolean>;
  skip(): Promise<boolean>;
  pause(): Promise<boolean>;
  resume(): Promise<boolean>;
  /** Whether a host account is linked. */
  isConnected(): Promise<boolean>;
}
