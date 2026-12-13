/**
 * Orders requests like a DJ would: similar tempo, compatible keys on the Camelot
 * wheel, no artist twice in a row, and old requests slowly move to the front.
 */

export interface Mixable {
  title: string;
  artist: string;
  bpm: number | null;
  musicalKey: string | null;
}

export type Sorted<T> = T & { similarity: number };

/** How well two Camelot keys (for example "8A" and "9A") mix, from 0 to 1. */
export function keyCompatibility(a: string | null, b: string | null): number {
  const parse = (key: string | null) => key?.match(/^(1[0-2]|[1-9])([AB])$/i);
  const first = parse(a);
  const second = parse(b);
  if (!first || !second) return 0.5;

  const difference = Math.abs(Number(first[1]) - Number(second[1]));
  const steps = Math.min(difference, 12 - difference);
  const sameLetter = first[2].toUpperCase() === second[2].toUpperCase();

  if (steps === 0) return sameLetter ? 1 : 0.85;
  if (steps === 1 && sameLetter) return 0.9;
  if (steps === 2 && sameLetter) return 0.6;
  return Math.max(0.1, 1 - steps / 6);
}

/** Quality of the transition from one song to another, from 0 to 1. */
export function similarity(a: Mixable, b: Mixable): number {
  const keyWeight = 0.25;
  const keyScore = keyCompatibility(a.musicalKey, b.musicalKey);
  if (!a.bpm || !b.bpm) return keyScore;

  const bpmWeight = 0.4;
  // 70 and 140 BPM mix well, so half and double time count as close.
  const difference = Math.min(Math.abs(a.bpm - b.bpm), Math.abs(a.bpm - b.bpm * 2), Math.abs(a.bpm * 2 - b.bpm));
  const bpmScore = Math.max(0, 1 - difference / 25);
  return (bpmScore * bpmWeight + keyScore * keyWeight) / (bpmWeight + keyWeight);
}

const mainArtist = (artist: string) => artist.split(',')[0].trim().toLowerCase();

function transitionScore(previous: Mixable, next: Mixable): number {
  let score = similarity(previous, next);
  if (mainArtist(previous.artist) === mainArtist(next.artist)) score -= 0.35;

  if (previous.bpm && next.bpm) {
    // Give the dance floor a break after fast songs and wake it up after slow ones.
    if (previous.bpm > 135 && next.bpm > 135) score -= 0.15;
    if (previous.bpm < 85 && next.bpm < 85) score -= 0.15;

    const change = next.bpm - previous.bpm;
    if (change >= 0 && change <= 8) score += 0.15;
    else if (change > 12) score -= 0.15;
    else if (change < -15) score -= 0.25;
  }
  return score;
}

/**
 * @param pool requests in any order
 * @param previous the song that plays before the first of them
 * @param baseBpm preferred tempo when nothing is playing
 */
export function sortQueue<T extends Mixable & { requestedAt: string }>(
  pool: T[],
  previous: Mixable | null,
  baseBpm = 110,
): Sorted<T>[] {
  const remaining = [...pool].sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
  // Newest request gets no bonus, the oldest one the largest.
  const waitingBonus = new Map(remaining.map((song, index) => [song, (index / Math.max(1, pool.length)) * 0.25]));
  const sorted: Sorted<T>[] = [];
  let last = previous;

  const pickBest = (score: (song: T) => number): T => {
    let best = 0;
    for (let i = 1; i < remaining.length; i++) {
      if (score(remaining[i]) > score(remaining[best])) best = i;
    }
    return remaining.splice(best, 1)[0];
  };

  while (remaining.length > 0) {
    const from = last;
    const next = from
      ? pickBest((song) => transitionScore(from, song) + waitingBonus.get(song)!)
      : pickBest((song) => -Math.abs((song.bpm ?? baseBpm) - baseBpm));
    sorted.push({ ...next, similarity: from ? similarity(from, next) : 0 });
    last = next;
  }
  return sorted;
}

/** Tells the guest why the request landed where it did. */
export function explainPosition(song: Mixable, previous: Mixable | null, match: number): string {
  if (!previous) return song.bpm ? `Los geht's mit ${song.bpm} BPM` : 'Du eröffnest die Playlist!';
  const tempo = song.bpm && previous.bpm ? ` (${previous.bpm} → ${song.bpm} BPM)` : '';
  if (match >= 0.85) return `Perfekter Übergang nach „${previous.title}“${tempo}`;
  if (match >= 0.6) return `Sanfter Übergang von „${previous.title}“${tempo}`;
  return `Abwechslung nach „${previous.title}“${tempo}`;
}
