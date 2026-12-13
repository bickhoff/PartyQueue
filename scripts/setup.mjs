// Interactive setup: asks for the settings, checks each service and writes .env.local.
import { randomBytes } from 'node:crypto';
import { chmodSync, copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const ENV_FILE = fileURLToPath(new URL('../.env.local', import.meta.url));
const TABLES = ['songs', 'suggestions', 'votes', 'photos', 'must_play', 'settings'];

const bold = (text) => `\x1b[1m${text}\x1b[0m`;
const ok = (text) => console.log(`  \x1b[32m✓\x1b[0m ${text}`);
const warn = (text) => console.log(`  \x1b[33m!\x1b[0m ${text}`);

// Output can be muted so that secrets do not appear on screen.
let muted = false;
const output = new Writable({
  write(chunk, encoding, done) {
    if (!muted) process.stdout.write(chunk, encoding);
    done();
  },
});
const terminal = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });

// Lines are queued, so that the wizard also works with piped input.
const lines = [];
const waiting = [];
let inputClosed = false;
terminal.on('line', (line) => (waiting.length ? waiting.shift()(line) : lines.push(line)));
terminal.on('close', () => {
  inputClosed = true;
  waiting.splice(0).forEach((resolve) => resolve(''));
});

async function ask(question, { fallback = '', secret = false } = {}) {
  const hint = fallback ? (secret ? ' [Enter = behalten]' : ` [${fallback}]`) : '';
  const prompt = `${question}${hint}: `;
  // readline redraws the line while the answer is edited, so it must know the question.
  if (inputClosed) process.stdout.write(prompt);
  else {
    terminal.setPrompt(prompt);
    terminal.prompt();
  }
  muted = secret;
  const answer = lines.length ? lines.shift() : inputClosed ? '' : await new Promise((resolve) => waiting.push(resolve));
  muted = false;
  if (secret) process.stdout.write('\n');
  return answer.trim() || fallback;
}

const confirm = async (question, fallback = 'j') => /^[jy]/i.test(await ask(`${question} (j/n)`, { fallback }));

function readExisting() {
  if (!existsSync(ENV_FILE)) return {};
  return Object.fromEntries(
    readFileSync(ENV_FILE, 'utf8')
      .split('\n')
      .map((line) => line.match(/^([A-Z_]+)=(.*)$/))
      .filter(Boolean)
      .map(([, key, value]) => [key, value.trim()]),
  );
}

/** Returns null if the request works, otherwise a description of the problem. */
async function probe(url, options) {
  try {
    const response = await fetch(url, { ...options, signal: AbortSignal.timeout(10_000) });
    return response.ok ? null : `Status ${response.status}`;
  } catch (error) {
    return error.cause?.code ?? error.message;
  }
}

async function setupSupabase(env) {
  console.log(`\n${bold('1. Supabase')} (Datenbank und Fotos, kostenloser Tarif reicht)`);
  console.log('  Projekt auf https://supabase.com anlegen. URL und "service_role"-Key stehen unter Project Settings → API.');

  for (;;) {
    env.SUPABASE_URL = (await ask('  Project URL', { fallback: env.SUPABASE_URL })).replace(/\/+$/, '');
    env.SUPABASE_SERVICE_ROLE_KEY = await ask('  Service role key', { fallback: env.SUPABASE_SERVICE_ROLE_KEY, secret: true });

    const headers = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` };
    const missing = [];
    let problem = null;
    for (const table of TABLES) {
      problem = await probe(`${env.SUPABASE_URL}/rest/v1/${table}?select=*&limit=1`, { headers });
      if (problem === 'Status 404') missing.push(table);
      else if (problem) break;
    }

    if (problem && problem !== 'Status 404') {
      warn(`Verbindung fehlgeschlagen (${problem}).`);
    } else if (missing.length > 0) {
      warn(`Es fehlen Tabellen: ${missing.join(', ')}`);
      console.log('  Öffne im Supabase-Dashboard den SQL Editor und führe supabase/schema.sql aus.');
    } else {
      ok('Verbunden, alle Tabellen vorhanden.');
      return;
    }
    if (!(await confirm('  Noch einmal prüfen?'))) return;
  }
}

async function setupSpotify(env) {
  console.log(`\n${bold('2. Spotify')} (Premium-Konto nötig)`);
  console.log('  App anlegen auf https://developer.spotify.com/dashboard und "Web API" auswählen.');
  console.log(`  Redirect URI dort eintragen: ${bold(`${env.APP_URL}/api/auth/callback/spotify`)}`);

  for (;;) {
    env.SPOTIFY_CLIENT_ID = await ask('  Client ID', { fallback: env.SPOTIFY_CLIENT_ID });
    env.SPOTIFY_CLIENT_SECRET = await ask('  Client Secret', { fallback: env.SPOTIFY_CLIENT_SECRET, secret: true });

    const basic = Buffer.from(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`).toString('base64');
    const problem = await probe('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: { Authorization: `Basic ${basic}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'grant_type=client_credentials',
    });
    if (!problem) return ok('Zugangsdaten sind gültig.');
    warn(`Spotify lehnt die Zugangsdaten ab (${problem}).`);
    if (!(await confirm('  Noch einmal eingeben?'))) return;
  }
}

async function setupOptional(env) {
  console.log(`\n${bold('3. Optional: KI-Vorschläge')} (Enter zum Überspringen)`);
  env.GEMINI_API_KEY = await ask('  Gemini API key (https://aistudio.google.com)', { fallback: env.GEMINI_API_KEY, secret: true });
  if (env.GEMINI_API_KEY) {
    const problem = await probe('https://generativelanguage.googleapis.com/v1beta/models', {
      headers: { 'x-goog-api-key': env.GEMINI_API_KEY },
    });
    if (problem) warn(`Key konnte nicht geprüft werden (${problem}).`);
    else ok('Gemini-Key ist gültig.');
  }
  env.LASTFM_API_KEY = await ask('  Last.fm API key (https://www.last.fm/api)', { fallback: env.LASTFM_API_KEY, secret: true });
}

async function main() {
  console.log(`\n${bold('PartyQueue einrichten')}\n`);
  const env = readExisting();
  const demo = await confirm('Nur die Demo ausprobieren (keine Konten nötig)?', env.DEMO_MODE === 'false' ? 'n' : 'j');
  env.DEMO_MODE = String(demo);

  env.EVENT_NAME = await ask('Name der Feier', { fallback: env.EVENT_NAME || 'PartyQueue' });
  if (!demo) {
    console.log('Adresse, unter der die Gäste die App öffnen. Lokal http://127.0.0.1:3000, sonst z. B. https://party.example.com');
    env.APP_URL = (await ask('App-Adresse', { fallback: env.APP_URL || 'http://127.0.0.1:3000' })).replace(/\/+$/, '');

    await setupSupabase(env);
    await setupSpotify(env);
    await setupOptional(env);

    console.log(`\n${bold('4. Passwort für DJ-Pult und Admin')}`);
    const generated = randomBytes(9).toString('base64url');
    const password = await ask('  Passwort (Enter = vorhandenes behalten oder eines erzeugen)', { fallback: env.ADMIN_PASSWORD, secret: true });
    env.ADMIN_PASSWORD = password || generated;
    if (!password) console.log(`  Dein neues Passwort: ${bold(generated)}`);
    else if (password.length < 10) warn('Kurzes Passwort. Für eine öffentliche Adresse besser mindestens 10 Zeichen.');
  }
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) env.SESSION_SECRET = randomBytes(32).toString('hex');

  if (existsSync(ENV_FILE)) copyFileSync(ENV_FILE, `${ENV_FILE}.backup`);
  const content = Object.entries(env)
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');
  writeFileSync(ENV_FILE, `# Created by \`npm run setup\`. Contains secrets, never commit this file.\n${content}\n`);
  chmodSync(ENV_FILE, 0o600);

  console.log('');
  ok('.env.local geschrieben.');
  console.log(`\nStarten mit ${bold('npm run dev')} und dann ${env.APP_URL || 'http://127.0.0.1:3000'} öffnen.`);
  if (!demo) console.log('Danach unter /admin anmelden und "Mit Spotify verbinden" wählen.');
  terminal.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
