// Starts the development server in demo mode, on every operating system.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const next = createRequire(import.meta.url).resolve('next/dist/bin/next');
spawn(process.execPath, [next, 'dev', ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: { ...process.env, DEMO_MODE: 'true' },
}).on('exit', (code) => process.exit(code ?? 0));
