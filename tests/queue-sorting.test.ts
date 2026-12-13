import { describe, expect, it } from 'vitest';
import { keyCompatibility, similarity, sortQueue } from '@/server/services/queue-sorting';

const song = (title: string, bpm: number, musicalKey: string, minutesAgo = 0, artist = title) => ({
  title,
  artist,
  bpm,
  musicalKey,
  requestedAt: new Date(Date.UTC(2026, 0, 1, 20, 60 - minutesAgo)).toISOString(),
});

describe('keyCompatibility', () => {
  it('rates neighbours on the Camelot wheel as good matches', () => {
    expect(keyCompatibility('8A', '8A')).toBe(1);
    expect(keyCompatibility('8A', '9A')).toBe(0.9);
    expect(keyCompatibility('12A', '1A')).toBe(0.9);
    expect(keyCompatibility('8A', '8B')).toBe(0.85);
    expect(keyCompatibility('8A', '2B')).toBeLessThan(0.2);
  });

  it('is neutral if a key is unknown', () => {
    expect(keyCompatibility(null, '8A')).toBe(0.5);
  });
});

describe('similarity', () => {
  it('treats double time as the same tempo', () => {
    expect(similarity(song('a', 70, '8A'), song('b', 140, '8A'))).toBe(1);
  });
});

describe('sortQueue', () => {
  const playing = song('now', 120, '8A');

  it('prefers a small step up over a crash in tempo', () => {
    const sorted = sortQueue([song('slow', 80, '8A'), song('close', 123, '8A')], playing);
    expect(sorted.map((s) => s.title)).toEqual(['close', 'slow']);
  });

  it('avoids the same artist twice in a row', () => {
    const sorted = sortQueue([song('same', 120, '8A', 0, 'now'), song('other', 122, '9A')], playing);
    expect(sorted[0].title).toBe('other');
  });

  it('lets older requests move up', () => {
    const sorted = sortQueue([song('new', 121, '8A', 0), song('old', 121, '8A', 30)], playing);
    expect(sorted[0].title).toBe('old');
  });

  it('starts close to the base tempo if nothing is playing', () => {
    const sorted = sortQueue([song('fast', 150, '8A'), song('medium', 112, '8A')], null, 110);
    expect(sorted[0].title).toBe('medium');
  });
});
