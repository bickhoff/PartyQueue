import { geminiConfig } from '../config';

export const isGeminiConfigured = () => !!geminiConfig().apiKey;

async function generate(prompt: string): Promise<string> {
  const { apiKey, model } = geminiConfig();
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey! },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      cache: 'no-store',
      signal: AbortSignal.timeout(30_000),
    },
  );
  if (!response.ok) throw new Error(`Gemini API returned status ${response.status}`);
  const data = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
  };
  const parts = data.candidates?.[0]?.content?.parts ?? [];
  return parts
    .filter((part) => !part.thought)
    .map((part) => part.text ?? '')
    .join('');
}

/** Models often wrap JSON in prose or code fences, so only the JSON part is parsed. */
export function parseJson(text: string): unknown {
  const match = text.match(/\[[\s\S]*\]|\{[\s\S]*\}/);
  if (!match) throw new Error('The model returned no JSON');
  return JSON.parse(match[0]);
}

/** Puts user input on one line and limits its length before it goes into a prompt. */
const oneLine = (value: string) => value.replace(/\s+/g, ' ').slice(0, 200);

export interface TrackIdea {
  title: string;
  artist: string;
  category: string;
}

export async function suggestTracks(context: {
  count: number;
  eventName: string;
  vibe: string;
  timeOfDay: string;
  avoid: string[];
}): Promise<TrackIdea[]> {
  const prompt = `Du bist ein erfahrener Party-DJ für ein gemischtes Publikum. Schlage genau ${context.count} Songs für die Feier "${oneLine(context.eventName)}" vor.

Tageszeit: ${context.timeOfDay}
Gewünschte Stimmung: ${oneLine(context.vibe)}
Nicht vorschlagen: ${context.avoid.map(oneLine).join(', ') || 'keine Einschränkung'}

Wähle bekannte, mitsingbare oder tanzbare Songs, keine Balladen. Gib jedem Song eine kurze Kategorie mit höchstens vier Wörtern.

Antworte nur mit einem JSON-Array: [{"title": "...", "artist": "...", "category": "..."}]`;

  const result = parseJson(await generate(prompt));
  if (!Array.isArray(result)) return [];
  return result
    .filter((entry): entry is TrackIdea => typeof entry?.title === 'string' && typeof entry?.artist === 'string')
    .slice(0, context.count);
}

/** Estimates tempo and Camelot key. Spotify no longer offers these values to new apps. */
export async function estimateTempo(title: string, artist: string) {
  const result = parseJson(
    await generate(
      `Schätze Tempo (BPM) und Camelot-Tonart des Songs "${oneLine(title)}" von "${oneLine(artist)}". Antworte nur mit JSON: {"bpm": 120, "camelotKey": "8A"}`,
    ),
  ) as { bpm?: unknown; camelotKey?: unknown };

  const bpm = Number(result.bpm);
  const key = String(result.camelotKey ?? '').toUpperCase();
  return {
    bpm: bpm >= 40 && bpm <= 240 ? Math.round(bpm) : null,
    musicalKey: /^(1[0-2]|[1-9])[AB]$/.test(key) ? key : null,
  };
}
