'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { showToast } from '@/components/Toast';
import { api, ApiError, errorMessage } from './api';
import type { LiveEvent, NowPlaying, PublicConfig, QueueEntry, Suggestion, Track } from './types';

type Listener = (event: LiveEvent) => void;

const listeners = new Set<Listener>();
let source: EventSource | null = null;

/** All components share one connection, which closes when nobody listens. */
function listen(listener: Listener): () => void {
  listeners.add(listener);
  if (!source) {
    source = new EventSource('/api/events');
    source.onmessage = (message) => listeners.forEach((l) => l(message.data as LiveEvent));
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      source?.close();
      source = null;
    }
  };
}

/**
 * Loads data and keeps it current: when the server announces a change, when the
 * tab becomes visible again and, as a fallback, every `intervalMs`.
 */
export function useLiveData<T>(url: string, event: LiveEvent, intervalMs = 10_000) {
  const [data, setData] = useState<T | null>(null);

  const refresh = useCallback(async () => {
    try {
      setData(await api<T>(url));
    } catch (error) {
      console.error(`Loading ${url} failed:`, error);
    }
  }, [url]);

  useEffect(() => {
    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    const first = setTimeout(refresh, 0);
    const interval = setInterval(refreshIfVisible, intervalMs);
    document.addEventListener('visibilitychange', refreshIfVisible);
    const unsubscribe = listen((changed) => {
      if (changed === event) void refresh();
    });
    return () => {
      clearTimeout(first);
      clearInterval(interval);
      document.removeEventListener('visibilitychange', refreshIfVisible);
      unsubscribe();
    };
  }, [refresh, event, intervalMs]);

  return { data, setData, refresh };
}

export function useQueue() {
  const { data, refresh } = useLiveData<{ currentSong: NowPlaying | null; queue: QueueEntry[] }>('/api/queue', 'queue');
  const current = data?.currentSong ?? null;

  // Refresh right after the current song ends, not only at the next poll.
  useEffect(() => {
    if (!current?.isPlaying) return;
    const remaining = current.durationMs - current.progressMs;
    if (remaining <= 0 || remaining > 10_000) return;
    const timer = setTimeout(refresh, remaining + 1000);
    return () => clearTimeout(timer);
  }, [current, refresh]);

  return { currentSong: current, queue: data?.queue ?? [], isLoading: data === null, refresh };
}

export function useSuggestions() {
  const { data, refresh } = useLiveData<{ suggestions: Suggestion[] }>('/api/suggestions', 'suggestions');

  const vote = useCallback(
    async (id: string) => {
      try {
        const { voted } = await api<{ voted: boolean }>(`/api/suggestions/${id}/vote`, { method: 'POST' });
        showToast(voted ? 'Stimme gezählt' : 'Stimme zurückgezogen', undefined, 'info');
      } catch (error) {
        showToast('Abstimmen nicht möglich', errorMessage(error), 'error');
      }
      await refresh();
    },
    [refresh],
  );

  return { suggestions: data?.suggestions ?? [], isLoading: data === null, vote };
}

/** Sends a song wish and tells the guest where it landed. */
export function useSongRequest(guestName: string) {
  return useCallback(
    async (song: { trackId: string; title: string }) => {
      try {
        const result = await api<{ position: number; positionReason: string }>('/api/songs', {
          body: { trackId: song.trackId, guestName },
        });
        showToast(`„${song.title}“ ist auf Position ${result.position}`, result.positionReason);
        return true;
      } catch (error) {
        if (error instanceof ApiError && error.status === 409) {
          showToast('Schon in der Warteschlange', `„${song.title}“ wurde bereits gewünscht.`, 'info');
        } else {
          showToast('Song konnte nicht hinzugefügt werden', errorMessage(error), 'error');
        }
        return false;
      }
    },
    [guestName],
  );
}

export async function removeWish(id: string): Promise<void> {
  if (!window.confirm('Diesen Song wirklich aus der Warteschlange entfernen?')) return;
  try {
    await api(`/api/songs/${id}`, { method: 'DELETE' });
    showToast('Song entfernt', undefined, 'info');
  } catch (error) {
    showToast('Entfernen nicht möglich', errorMessage(error), 'error');
  }
}

/** Searches while typing, after a short pause. */
export function useSongSearch(query: string) {
  const [found, setFound] = useState<{ query: string; results: Track[] }>({ query: '', results: [] });
  const term = query.trim();

  useEffect(() => {
    if (term.length < 2) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const { results } = await api<{ results: Track[] }>(`/api/songs/search?q=${encodeURIComponent(term)}`);
        if (!cancelled) setFound({ query: term, results });
      } catch (error) {
        if (!cancelled) {
          setFound({ query: term, results: [] });
          showToast('Suche fehlgeschlagen', errorMessage(error), 'error');
        }
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [term]);

  const isActive = term.length >= 2;
  return { results: isActive ? found.results : [], isSearching: isActive && found.query !== term };
}

let configRequest: Promise<PublicConfig> | null = null;

export function usePublicConfig(): PublicConfig {
  const [config, setConfig] = useState<PublicConfig>({ eventName: 'PartyQueue', aiEnabled: true, demoMode: false });
  useEffect(() => {
    configRequest ??= api<PublicConfig>('/api/config');
    configRequest.then(setConfig).catch(() => (configRequest = null));
  }, []);
  return config;
}

const NAME_KEY = 'partyqueue-guest-name';
const nameListeners = new Set<() => void>();
const subscribeName = (listener: () => void) => {
  nameListeners.add(listener);
  return () => void nameListeners.delete(listener);
};

/** The name a guest entered, kept in the browser. `undefined` until loaded. */
export function useGuestName() {
  const guestName = useSyncExternalStore<string | null | undefined>(
    subscribeName,
    () => localStorage.getItem(NAME_KEY),
    () => undefined,
  );
  const setGuestName = useCallback((name: string) => {
    localStorage.setItem(NAME_KEY, name);
    nameListeners.forEach((listener) => listener());
  }, []);
  return { guestName: guestName ?? null, setGuestName, isLoading: guestName === undefined };
}

/**
 * True after `timeoutMs` without input. Only `wake` ends it: if the first touch
 * did that on its own, the same tap would also hit whatever is underneath.
 */
export function useIdle(timeoutMs: number) {
  const [isIdle, setIsIdle] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const restart = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setIsIdle(true), timeoutMs);
  }, [timeoutMs]);

  useEffect(() => {
    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'wheel'];
    events.forEach((name) => window.addEventListener(name, restart));
    restart();
    return () => {
      events.forEach((name) => window.removeEventListener(name, restart));
      clearTimeout(timer.current);
    };
  }, [restart]);

  const wake = useCallback(() => {
    setIsIdle(false);
    restart();
  }, [restart]);

  return { isIdle, wake };
}
