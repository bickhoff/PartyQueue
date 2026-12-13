import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getDemoPlayer } from '@/server/music';
import { DemoPlayer } from '@/server/music/demo';
import { getQueueView, getWishlist, matchRequests, removeSong, requestSong } from '@/server/services/queue';
import { getStats } from '@/server/services/stats';
import { listSuggestions, rotateSuggestions, vote } from '@/server/services/suggestions';
import { resetDemoData } from '@/server/store';

beforeEach(() => {
  vi.stubEnv('DEMO_MODE', 'true');
  resetDemoData();
  getDemoPlayer().reset();
});

const guest = { name: 'Toni', guestId: 'guest-toni', source: 'guest' as const };

describe('requesting songs', () => {
  it('adds a wish and reports its position', async () => {
    const result = await requestSong('demo-2', guest);
    expect(result.position).toBeGreaterThan(0);
    const mine = (await getQueueView('guest-toni')).queue.filter((s) => s.isMine);
    expect(mine.map((s) => s.trackId)).toEqual(['demo-2']);
  });

  it('refuses a song that is already waiting or playing', async () => {
    await expect(requestSong('demo-8', guest)).rejects.toMatchObject({ status: 409 });
    await expect(requestSong('demo-1', guest)).rejects.toMatchObject({ status: 409 });
  });

  it('refuses unknown tracks', async () => {
    await expect(requestSong('nope', guest)).rejects.toMatchObject({ status: 404 });
  });
});

describe('removing songs', () => {
  const ownWish = async () => {
    await requestSong('demo-2', guest);
    return (await getWishlist('guest-toni')).find((s) => s.isMine)!;
  };

  it('only lets guests remove their own wishes', async () => {
    const wish = await ownWish();
    await expect(removeSong(wish.id, { guestId: 'someone-else', isAdmin: false })).rejects.toMatchObject({ status: 403 });
    await removeSong(wish.id, { guestId: 'guest-toni', isAdmin: false });
    expect((await getWishlist('guest-toni')).some((s) => s.isMine)).toBe(false);
  });

  it('lets the host remove any wish', async () => {
    const wish = await ownWish();
    await expect(removeSong(wish.id, { guestId: 'host', isAdmin: true })).resolves.toBeUndefined();
  });
});

describe('statistics', () => {
  it('keeps the automatic DJ off the leaderboard', async () => {
    await requestSong('demo-2', { name: '', guestId: null, source: 'ai' });
    const names = (await getStats()).leaderboard.map((entry) => entry.name);
    expect(names).toContain('Alex');
    expect(names).not.toContain('AI DJ');
  });
});

describe('voting', () => {
  it('counts one vote per browser and queues the winner', async () => {
    const [, second] = await listSuggestions('guest-a');
    await vote(second.id, { key: 'guest-a', isKiosk: false });
    await vote(second.id, { key: 'guest-b', isKiosk: false });
    await vote(second.id, { key: 'guest-b', isKiosk: false });
    expect((await listSuggestions('guest-a')).find((s) => s.id === second.id)).toMatchObject({ votes: 1, hasVoted: true });

    await rotateSuggestions({ force: true });
    const wishes = await getWishlist(null);
    expect(wishes.find((s) => s.trackId === second.trackId)?.requestedBy).toBe('AI DJ');
  });

  it('counts every tap on the shared tablet', async () => {
    const [first] = await listSuggestions('tablet');
    await vote(first.id, { key: 'tablet', isKiosk: true });
    await vote(first.id, { key: 'tablet', isKiosk: true });
    expect((await listSuggestions('tablet'))[0].votes).toBe(2);
  });
});

describe('matchRequests', () => {
  it('assigns repeated tracks in the order they were queued', () => {
    const track = { id: 't', title: 'T', artist: 'A', albumCover: '', durationMs: 1 };
    const request = (id: string, minutesAgo: number) => ({
      id,
      trackId: 't',
      queuedAt: new Date(Date.now() - minutesAgo * 60_000).toISOString(),
    });
    const songs = [request('later', 1), request('earlier', 5)] as Parameters<typeof matchRequests>[1];
    expect(matchRequests([track, track], songs).map((slot) => slot.song?.id)).toEqual(['earlier', 'later']);
  });
});

describe('demo player', () => {
  it('moves on when a track has finished and keeps its position when paused', async () => {
    let now = 0;
    const player = new DemoPlayer(() => now);
    const first = (await player.getPlayback()).current!;

    await player.pause();
    now += 10 * 60_000;
    expect((await player.getPlayback()).current).toMatchObject({ id: first.id, isPlaying: false });

    await player.resume();
    now += first.durationMs;
    expect((await player.getPlayback()).current!.id).not.toBe(first.id);
  });
});
