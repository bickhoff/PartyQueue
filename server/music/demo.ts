import type { Track } from '@/lib/types';
import { DEMO_CATALOG, demoTrack } from '../demo/catalog';
import { DEMO_PLAYING, DEMO_UP_NEXT } from '../demo/seed';
import type { MusicProvider, Playback } from './types';

const AUTOPLAY_PREVIEW = 3;

/** A simulated player that advances in real time. */
export class DemoPlayer implements MusicProvider {
  private current: Track | null = null;
  private queue: Track[] = [];
  private startedAt = 0;
  private pausedAtMs: number | null = null;
  private autoplayIndex = 0;

  constructor(private readonly now: () => number = Date.now) {
    this.reset();
  }

  reset(): void {
    this.current = demoTrack(DEMO_PLAYING)!;
    this.queue = [demoTrack(DEMO_UP_NEXT)!];
    this.startedAt = this.now() - this.current.durationMs * 0.3;
    this.pausedAtMs = null;
    this.autoplayIndex = 14;
  }

  async search(query: string, limit: number): Promise<Track[]> {
    const needle = query.trim().toLowerCase();
    return DEMO_CATALOG.filter((t) => `${t.title} ${t.artist}`.toLowerCase().includes(needle)).slice(0, limit);
  }

  async getTrack(id: string): Promise<Track | null> {
    return demoTrack(id) ?? null;
  }

  async getPlayback(): Promise<Playback> {
    this.advance();
    return {
      current: this.current && {
        ...this.current,
        progressMs: this.progress(),
        isPlaying: this.pausedAtMs === null,
      },
      upNext: [...this.queue, ...this.autoplay()],
    };
  }

  async enqueue(trackId: string): Promise<boolean> {
    const track = demoTrack(trackId);
    if (!track) return false;
    this.advance();
    this.queue.push(track);
    return true;
  }

  async skip(): Promise<boolean> {
    this.next(this.now());
    this.pausedAtMs = null;
    return true;
  }

  async pause(): Promise<boolean> {
    this.advance();
    this.pausedAtMs ??= this.progress();
    return true;
  }

  async resume(): Promise<boolean> {
    if (this.pausedAtMs !== null) {
      this.startedAt = this.now() - this.pausedAtMs;
      this.pausedAtMs = null;
    }
    return true;
  }

  async isConnected(): Promise<boolean> {
    return true;
  }

  private progress(): number {
    return this.pausedAtMs ?? this.now() - this.startedAt;
  }

  /** Moves on to the tracks that should have started since the last call. */
  private advance(): void {
    if (this.pausedAtMs !== null) return;
    // After a long idle period, do not replay every missed track.
    if (this.current && this.progress() > 30 * 60_000) this.startedAt = this.now();
    while (this.current && this.progress() >= this.current.durationMs) {
      this.next(this.startedAt + this.current.durationMs);
    }
  }

  private next(startedAt: number): void {
    const queued = this.queue.shift();
    if (queued) {
      this.current = queued;
    } else {
      [this.current] = this.autoplay();
      this.autoplayIndex += 1;
    }
    this.startedAt = startedAt;
  }

  private autoplay(): Track[] {
    return Array.from(
      { length: AUTOPLAY_PREVIEW },
      (_, i) => DEMO_CATALOG[(this.autoplayIndex + i) % DEMO_CATALOG.length],
    );
  }
}
