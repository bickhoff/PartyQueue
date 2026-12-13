import type { NowPlaying, QueueEntry, QueueView, Track } from '@/lib/types';
import { AI_DJ_NAME } from '@/lib/types';
import { estimateTempo, isGeminiConfigured } from '../ai/gemini';
import { isDemoMode } from '../config';
import { demoTrack } from '../demo/catalog';
import { HttpError } from '../errors';
import { publish } from '../events';
import { getMusic } from '../music';
import { withLock } from '../singleton';
import { getStore } from '../store';
import type { SongRecord, SongSource } from '../store/types';
import { explainPosition, similarity, sortQueue } from './queue-sorting';
import { getSettings } from './settings';

/** Requests handed to the player longer ago than this count as played. */
const PLAYBACK_WINDOW_MS = 6 * 60 * 60 * 1000;
/** The player needs a moment until a queued song shows up in its queue. */
const PLAYER_DELAY_MS = 8000;

/** A track in the player together with the request it came from, if any. */
interface Slot {
  track: Track;
  song: SongRecord | null;
}

const isPending = (song: SongRecord) => !song.queuedAt && !song.removedAt;

/**
 * The player only knows track IDs. If the same track was requested twice, the
 * requests are assigned in the order they were queued.
 */
export function matchRequests(tracks: Track[], songs: SongRecord[]): Slot[] {
  const since = new Date(Date.now() - PLAYBACK_WINDOW_MS).toISOString();
  const queued = songs
    .filter((s) => s.queuedAt && s.queuedAt > since)
    .sort((a, b) => a.queuedAt!.localeCompare(b.queuedAt!));

  const occurrences = new Map<string, number>();
  for (const track of tracks) occurrences.set(track.id, (occurrences.get(track.id) ?? 0) + 1);

  const matches = new Map<string, SongRecord[]>();
  for (const [trackId, count] of occurrences) {
    matches.set(trackId, queued.filter((s) => s.trackId === trackId).slice(-count));
  }
  return tracks.map((track) => ({ track, song: matches.get(track.id)!.shift() ?? null }));
}

/** Reads the player and skips the current song if its request was withdrawn. */
async function readPlayer(songs: SongRecord[]) {
  const music = getMusic();
  let playback = await music.getPlayback();
  const slotsOf = () => matchRequests([...(playback.current ? [playback.current] : []), ...playback.upNext], songs);
  let slots = slotsOf();

  if (playback.current && slots[0].song?.removedAt && (await music.skip())) {
    playback = await music.getPlayback();
    slots = slotsOf();
  }

  const current = playback.current ? { ...slots[0], playback: playback.current } : null;
  const upNext = (playback.current ? slots.slice(1) : slots).filter((slot) => !slot.song?.removedAt);
  return { current, upNext };
}

const mixable = ({ track, song }: Slot) => ({
  title: track.title,
  artist: track.artist,
  bpm: song?.bpm ?? null,
  musicalKey: song?.musicalKey ?? null,
});

function toEntry({ track, song }: Slot, guestId: string | null): QueueEntry {
  return {
    id: song?.id ?? `player-${track.id}`,
    trackId: track.id,
    title: track.title,
    artist: track.artist,
    albumCover: track.albumCover,
    bpm: song?.bpm ?? null,
    musicalKey: song?.musicalKey ?? null,
    requestedBy: song?.requestedBy ?? null,
    isMine: !!song?.guestId && song.guestId === guestId,
  };
}

const songSlot = (song: SongRecord): Slot => ({
  song,
  track: { id: song.trackId, title: song.title, artist: song.artist, albumCover: song.albumCover, durationMs: 0 },
});

/**
 * The upcoming songs in the order they will play: requests already in the
 * player, then waiting requests, then whatever the player adds by itself.
 */
export async function getQueueView(guestId: string | null): Promise<QueueView> {
  const [songs, settings] = await Promise.all([getStore().songs.list(), getSettings()]);
  const player = await readPlayer(songs);

  const requested = player.upNext.filter((slot) => slot.song);
  const automatic = player.upNext.filter((slot) => !slot.song);
  const pending = songs.filter(isPending);

  const before = requested.at(-1) ?? player.current;
  const waiting = settings.smartQueue
    ? sortQueue(pending, before && mixable(before), settings.baseBpm)
    : pending.toReversed();

  const currentSong: NowPlaying | null = player.current && {
    ...toEntry(player.current, guestId),
    progressMs: player.current.playback.progressMs,
    durationMs: player.current.playback.durationMs,
    isPlaying: player.current.playback.isPlaying,
  };
  const queue = [...requested, ...waiting.map(songSlot), ...automatic].map((slot) => toEntry(slot, guestId));

  // The same autoplay track can appear twice; IDs must stay unique for the UI.
  const seen = new Map<string, number>();
  for (const entry of queue) {
    const count = seen.get(entry.id) ?? 0;
    seen.set(entry.id, count + 1);
    if (count) entry.id = `${entry.id}-${count}`;
  }
  return { currentSong, queue };
}

/** All requests, newest first. */
export async function getWishlist(guestId: string | null): Promise<QueueEntry[]> {
  const songs = await getStore().songs.list();
  return songs.filter((s) => !s.removedAt).map((song) => toEntry(songSlot(song), guestId));
}

/** Hands waiting requests to the player when it is time. */
export function fillQueue(): Promise<void> {
  return withLock('fill-queue', async () => {
    const store = getStore();
    const music = getMusic();
    const songs = await store.songs.list();
    const settings = await getSettings();
    const player = await readPlayer(songs);
    const pending = songs.filter(isPending);
    if (pending.length === 0) return;

    if (!settings.smartQueue) {
      for (const song of pending.toReversed()) {
        if (!(await music.enqueue(song.trackId))) return;
        await store.songs.markQueued(song.id);
      }
      publish('queue');
      return;
    }

    // Keep exactly one request ahead, so that later wishes can still be sorted in.
    if (player.upNext.some((slot) => slot.song)) return;
    const justQueued = new Date(Date.now() - PLAYER_DELAY_MS).toISOString();
    if (!isDemoMode() && songs.some((s) => s.queuedAt && s.queuedAt > justQueued)) return;

    const [next] = sortQueue(pending, player.current && mixable(player.current), settings.baseBpm);
    if (await music.enqueue(next.trackId)) {
      await store.songs.markQueued(next.id);
      publish('queue');
    }
  });
}

async function tempoOf(track: Track): Promise<{ bpm: number | null; musicalKey: string | null }> {
  if (isDemoMode()) {
    const demo = demoTrack(track.id);
    return { bpm: demo?.bpm ?? null, musicalKey: demo?.musicalKey ?? null };
  }
  if (isGeminiConfigured()) {
    try {
      return await estimateTempo(track.title, track.artist);
    } catch (error) {
      console.warn('Tempo estimation failed:', error);
    }
  }
  return { bpm: null, musicalKey: null };
}

export async function requestSong(
  trackId: string,
  requester: { name: string; guestId: string | null; source: SongSource },
): Promise<{ position: number; positionReason: string }> {
  const store = getStore();
  const track = await getMusic().getTrack(trackId);
  if (!track) throw new HttpError(404, 'Song nicht gefunden');
  const tempo = await tempoOf(track);

  const added = await withLock('request-song', async () => {
    const songs = await store.songs.list();
    const player = await readPlayer(songs);
    const duplicate =
      songs.some((s) => isPending(s) && s.trackId === trackId) ||
      player.current?.track.id === trackId ||
      player.upNext.some((slot) => slot.song && slot.track.id === trackId);
    if (duplicate) throw new HttpError(409, 'Der Song ist schon in der Warteschlange');

    return store.songs.add({
      trackId,
      title: track.title,
      artist: track.artist,
      albumCover: track.albumCover,
      ...tempo,
      requestedBy: requester.source === 'ai' ? AI_DJ_NAME : requester.name,
      guestId: requester.guestId,
      source: requester.source,
    });
  });

  await fillQueue();
  publish('queue');

  const { currentSong, queue } = await getQueueView(requester.guestId);
  const index = queue.findIndex((entry) => entry.id === added.id);
  const previous = index > 0 ? queue[index - 1] : currentSong;
  return {
    position: index >= 0 ? index + 1 : 1,
    positionReason: explainPosition(added, previous, previous ? similarity(previous, added) : 0),
  };
}

export async function removeSong(id: string, user: { guestId: string; isAdmin: boolean }): Promise<void> {
  const store = getStore();
  const songs = await store.songs.list();
  const song = songs.find((s) => s.id === id && !s.removedAt);
  if (!song) throw new HttpError(404, 'Song nicht gefunden');
  if (!user.isAdmin && song.guestId !== user.guestId) {
    throw new HttpError(403, 'Du kannst nur deine eigenen Wünsche entfernen');
  }
  await store.songs.markRemoved(id);
  // Reading the player skips the song right away if it is currently playing.
  await readPlayer(await store.songs.list());
  publish('queue');
}
