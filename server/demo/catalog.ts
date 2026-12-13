import type { Track } from '@/lib/types';

export interface DemoTrack extends Track {
  bpm: number;
  musicalKey: string;
}

/** A small square cover, generated so that the demo needs no external images. */
export function coverArt(seed: number): string {
  const hue = (seed * 67) % 360;
  const shapes = [
    '<circle cx="50" cy="50" r="28" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="7"/><circle cx="50" cy="50" r="7" fill="#fff"/>',
    '<path d="M0 68 Q25 42 50 62 T100 50 V100 H0Z" fill="#fff" fill-opacity=".35"/><circle cx="72" cy="28" r="12" fill="#fff" fill-opacity=".85"/>',
    '<g fill="#fff" fill-opacity=".8"><rect x="22" y="48" width="9" height="30" rx="4"/><rect x="38" y="28" width="9" height="50" rx="4"/><rect x="54" y="40" width="9" height="38" rx="4"/><rect x="70" y="20" width="9" height="58" rx="4"/></g>',
    '<path d="M50 18 L80 76 H20Z" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="6" stroke-linejoin="round"/>',
  ];
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">` +
    `<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="hsl(${hue},68%,56%)"/>` +
    `<stop offset="1" stop-color="hsl(${(hue + 75) % 360},62%,26%)"/></linearGradient>` +
    `<rect width="100" height="100" fill="url(#g)"/>${shapes[seed % shapes.length]}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/* Invented songs and artists: title, artist, BPM, Camelot key, length in seconds. */
const SONGS: [string, string, number, string, number][] = [
  ['Konfetti im Haar', 'Die Lichtpiraten', 118, '8A', 128],
  ['Neon Harbor', 'Velvet Static', 112, '9A', 142],
  ['Sommerdach', 'Mira Kolb', 96, '8B', 135],
  ['Satellite Kisses', 'The Paper Comets', 124, '10A', 150],
  ['Tanz auf dem Balkon', 'Fuchs & Fichte', 120, '8A', 121],
  ['Midnight Lemonade', 'Juno Avenue', 108, '7B', 133],
  ['Kupferherz', 'Nordwind Kollektiv', 92, '5A', 146],
  ['Disco Orchard', 'Saffron Club', 122, '9B', 138],
  ['Letzte Bahn', 'Mira Kolb', 100, '4A', 129],
  ['Glitter Economy', 'Velvet Static', 128, '11A', 117],
  ['Rheinufer', 'Die Lichtpiraten', 104, '7A', 152],
  ['Cassette Weather', 'Low Tide Radio', 90, '3B', 144],
  ['Feuerwerk um Vier', 'Kassiopeia 7', 130, '12A', 126],
  ['Paper Lanterns', 'Juno Avenue', 98, '9B', 139],
  ['Wohnzimmerkönig', 'Fuchs & Fichte', 116, '6B', 111],
  ['Solar Waltz', 'The Paper Comets', 84, '2B', 158],
  ['Brausepulver', 'Kassiopeia 7', 126, '10B', 108],
  ['Slow Motion City', 'Low Tide Radio', 102, '8A', 147],
  ['Mandarinenhimmel', 'Nordwind Kollektiv', 110, '9A', 131],
  ['Electric Picnic', 'Saffron Club', 132, '11B', 119],
  ['Barfuß', 'Ada Winter', 88, '1B', 140],
  ['Holiday Static', 'Ada Winter', 114, '8B', 125],
  ['Zuckerwatte', 'Die Lichtpiraten', 140, '1A', 104],
  ['Harbor Lights Out', 'Velvet Static', 76, '6A', 156],
  ['Sternschnuppenjagd', 'Mira Kolb', 124, '10A', 132],
  ['Copper Moon', 'Juno Avenue', 106, '8A', 137],
];

export const DEMO_CATALOG: DemoTrack[] = SONGS.map(([title, artist, bpm, musicalKey, seconds], index) => ({
  id: `demo-${index + 1}`,
  title,
  artist,
  bpm,
  musicalKey,
  durationMs: seconds * 1000,
  albumCover: coverArt(index),
}));

export function demoTrack(id: string): DemoTrack | undefined {
  return DEMO_CATALOG.find((track) => track.id === id);
}
