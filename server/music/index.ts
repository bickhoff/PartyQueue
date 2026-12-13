import { isDemoMode } from '../config';
import { singleton } from '../singleton';
import { getStore } from '../store';
import { DemoPlayer } from './demo';
import { SpotifyProvider } from './spotify';
import type { MusicProvider } from './types';

export const getDemoPlayer = () => singleton('demo-player', () => new DemoPlayer());

export function getMusic(): MusicProvider {
  if (isDemoMode()) return getDemoPlayer();
  return singleton('spotify', () => new SpotifyProvider(getStore()));
}
