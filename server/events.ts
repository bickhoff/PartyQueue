import type { LiveEvent } from '@/lib/types';
import { singleton } from './singleton';

type Listener = (event: LiveEvent) => void;

const listeners = () => singleton('listeners', () => new Set<Listener>());

export function publish(...events: LiveEvent[]): void {
  for (const listener of listeners()) {
    for (const event of events) listener(event);
  }
}

export function subscribe(listener: Listener): () => void {
  listeners().add(listener);
  return () => void listeners().delete(listener);
}
