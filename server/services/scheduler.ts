import { isDemoMode } from '../config';
import { publish } from '../events';
import { getDemoPlayer } from '../music';
import { singleton } from '../singleton';
import { getStore, resetDemoData } from '../store';
import { fillQueue } from './queue';
import { rotateIfInUse } from './suggestions';

const DEMO_RESET_MS = 30 * 60 * 1000;

async function tick(): Promise<void> {
  const recent = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const songs = await getStore().songs.list();
  // Ask the music service only if a request is waiting or a withdrawn one could start.
  const needsPlayer = songs.some(
    (s) => (!s.queuedAt && !s.removedAt) || (s.removedAt && s.queuedAt && s.queuedAt > recent),
  );
  if (needsPlayer) await fillQueue();
  await rotateIfInUse();
}

/** Background jobs of the single server process. */
export function startScheduler(): void {
  singleton('scheduler', () => {
    let running = false;
    setInterval(async () => {
      if (running) return;
      running = true;
      try {
        await tick();
      } catch (error) {
        console.error('Scheduler failed:', error);
      } finally {
        running = false;
      }
    }, isDemoMode() ? 5000 : 10_000).unref();

    if (isDemoMode()) {
      setInterval(() => {
        resetDemoData();
        getDemoPlayer().reset();
        publish('queue', 'suggestions', 'photos');
      }, DEMO_RESET_MS).unref();
    }
    return true;
  });
}
