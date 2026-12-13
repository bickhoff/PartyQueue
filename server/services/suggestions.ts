import { randomUUID } from 'node:crypto';
import type { AccentColor, Suggestion } from '@/lib/types';
import { isGeminiConfigured, suggestTracks } from '../ai/gemini';
import { isLastfmConfigured, similarTracks } from '../ai/lastfm';
import { isDemoMode, timeZone } from '../config';
import { DEMO_CATALOG } from '../demo/catalog';
import { HttpError } from '../errors';
import { publish } from '../events';
import { getMusic } from '../music';
import { singleton, withLock } from '../singleton';
import { getStore } from '../store';
import type { NewSuggestion, SongRecord, SuggestionRecord } from '../store/types';
import { requestSong } from './queue';
import { getSettings } from './settings';

export const ROUND_MS = 3 * 60 * 1000;
const COLORS: AccentColor[] = ['primary', 'secondary', 'tertiary'];
const FALLBACK = [
  { title: 'September', artist: 'Earth, Wind & Fire' },
  { title: 'Dancing Queen', artist: 'ABBA' },
  { title: 'Levitating', artist: 'Dua Lipa' },
  { title: "Stayin' Alive", artist: 'Bee Gees' },
];

type Candidate = Pick<NewSuggestion, 'trackId' | 'title' | 'artist' | 'albumCover' | 'category'>;

const activity = () => singleton('suggestion-activity', () => ({ viewedAt: 0 }));
const isExpired = (suggestions: SuggestionRecord[]) =>
  suggestions.every((s) => s.expiresAt <= new Date().toISOString());

const toView = (s: SuggestionRecord, voterKey: string): Suggestion => ({
  id: s.id,
  trackId: s.trackId,
  title: s.title,
  artist: s.artist,
  albumCover: s.albumCover,
  category: s.category,
  color: s.color,
  votes: s.voterKeys.length,
  hasVoted: s.voterKeys.includes(voterKey),
  expiresAt: s.expiresAt,
});

export async function listSuggestions(voterKey: string): Promise<Suggestion[]> {
  activity().viewedAt = Date.now();
  if (!(await getSettings()).aiEnabled) return [];
  await rotateSuggestions();
  return (await getStore().suggestions.list()).map((s) => toView(s, voterKey));
}

/** Kiosk devices are shared by many guests, so each tap there counts. */
export async function vote(id: string, voter: { key: string; isKiosk: boolean }): Promise<{ voted: boolean }> {
  const store = getStore();
  const suggestion = (await store.suggestions.list()).find((s) => s.id === id);
  if (!suggestion) throw new HttpError(404, 'Diese Abstimmung ist schon beendet');

  const voted = voter.isKiosk || !suggestion.voterKeys.includes(voter.key);
  if (voter.isKiosk) await store.suggestions.addVote(id, `kiosk:${randomUUID()}`);
  else if (voted) await store.suggestions.addVote(id, voter.key);
  else await store.suggestions.removeVote(id, voter.key);

  publish('suggestions');
  return { voted };
}

/** Ends the running round if it is over and starts the next one. */
export function rotateSuggestions(options: { force?: boolean } = {}): Promise<void> {
  return withLock('suggestions', async () => {
    const store = getStore();
    const settings = await getSettings();
    if (!settings.aiEnabled) return;

    const running = await store.suggestions.list();
    if (!options.force && running.length > 0 && !isExpired(running)) return;

    await queueWinner(running, settings.autoSelectWinner);
    const expiresAt = new Date(Date.now() + ROUND_MS).toISOString();
    const candidates = await findCandidates(running.map((s) => s.trackId));
    await store.suggestions.replace(
      candidates.map((c, index) => ({ ...c, color: COLORS[index % COLORS.length], expiresAt })),
    );
    publish('suggestions');
  });
}

/** Replaces the current choices without picking a winner. */
export function regenerateSuggestions(): Promise<void> {
  return withLock('suggestions', async () => {
    await getStore().suggestions.replace([]);
  }).then(() => rotateSuggestions());
}

/** Called periodically. Does nothing while nobody is looking, to save API calls. */
export async function rotateIfInUse(): Promise<void> {
  const running = await getStore().suggestions.list();
  if (running.length === 0 || !isExpired(running)) return;
  const inUse = Date.now() - activity().viewedAt < ROUND_MS || running.some((s) => s.voterKeys.length > 0);
  if (inUse) await rotateSuggestions();
}

async function queueWinner(round: SuggestionRecord[], autoSelect: boolean): Promise<void> {
  if (round.length === 0) return;
  const winner = round.reduce((best, s) => (s.voterKeys.length > best.voterKeys.length ? s : best));
  if (winner.voterKeys.length === 0 && !autoSelect) return;
  try {
    await requestSong(winner.trackId, { name: '', guestId: null, source: 'ai' });
  } catch (error) {
    // The winner may have been requested by a guest in the meantime.
    if (!(error instanceof HttpError)) throw error;
  }
}

async function findCandidates(previousTrackIds: string[]): Promise<Candidate[]> {
  const songs = await getStore().songs.list();
  const recent = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();
  const excluded = new Set([
    ...songs.filter((s) => s.requestedAt > recent).map((s) => s.trackId),
    ...previousTrackIds,
  ]);
  return isDemoMode() ? demoCandidates(excluded) : liveCandidates(excluded, songs);
}

function demoCandidates(excluded: Set<string>): Candidate[] {
  const categories = ['Tanzflächen-Garant', 'Zum Mitsingen', 'Geheimtipp', 'Sanfter Groove'];
  return DEMO_CATALOG.filter((t) => !excluded.has(t.id))
    .sort(() => Math.random() - 0.5)
    .slice(0, 3)
    .map((t, index) => ({
      trackId: t.id,
      title: t.title,
      artist: t.artist,
      albumCover: t.albumCover,
      category: categories[index % categories.length],
    }));
}

async function liveCandidates(excluded: Set<string>, songs: SongRecord[]): Promise<Candidate[]> {
  const settings = await getSettings();
  const music = getMusic();
  const candidates: Candidate[] = [];

  /** Looks an idea up in the catalog and keeps it if it is new. */
  const add = async (idea: { title: string; artist: string }, category: string) => {
    const [track] = await music.search(`${idea.title} ${idea.artist}`, 1);
    if (!track || excluded.has(track.id)) return false;
    excluded.add(track.id);
    candidates.push({
      trackId: track.id,
      title: track.title,
      artist: track.artist,
      albumCover: track.albumCover,
      category,
    });
    return true;
  };

  if (settings.aiSuggestionCount > 0 && isGeminiConfigured()) {
    try {
      const hour = Number(
        new Intl.DateTimeFormat('de-DE', { hour: 'numeric', hourCycle: 'h23', timeZone: timeZone() })
          .formatToParts()
          .find((part) => part.type === 'hour')!.value,
      );
      const ideas = await suggestTracks({
        count: settings.aiSuggestionCount,
        eventName: settings.eventName,
        vibe: settings.partyVibe,
        timeOfDay: hour < 18 ? 'Nachmittag' : 'Abend',
        avoid: songs.slice(0, 30).map((s) => `${s.title} - ${s.artist}`),
      });
      for (const idea of ideas) await add(idea, idea.category || 'Vom DJ empfohlen');
    } catch (error) {
      console.warn('AI suggestions failed:', error);
    }
  }

  if (settings.lastfmSuggestionCount > 0 && isLastfmConfigured() && songs.length > 0) {
    try {
      const seed = songs[0];
      const similar = await similarTracks(seed.artist.split(',')[0], seed.title, 25);
      let added = 0;
      for (const idea of similar.sort(() => Math.random() - 0.5)) {
        if (added >= settings.lastfmSuggestionCount) break;
        if (await add(idea, 'Könnte dir gefallen')) added += 1;
      }
    } catch (error) {
      console.warn('Last.fm suggestions failed:', error);
    }
  }

  // Without any AI service there should still be something to vote on.
  if (candidates.length === 0) {
    for (const idea of FALLBACK) {
      if (candidates.length >= 3) break;
      await add(idea, 'Partyklassiker');
    }
  }
  return candidates;
}
