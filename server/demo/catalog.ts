import type { Track } from '@/lib/types';

export interface DemoTrack extends Track {
  bpm: number;
  musicalKey: string;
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
  albumCover: `/demo/cover-${String(index + 1).padStart(2, '0')}.jpg`,
}));

export function demoTrack(id: string): DemoTrack | undefined {
  return DEMO_CATALOG.find((track) => track.id === id);
}
