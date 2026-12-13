import { isDemoMode } from '../config';
import { createDemoData } from '../demo/seed';
import { singleton } from '../singleton';
import { createMemoryStore, type MemoryData } from './memory';
import { createSupabaseStore } from './supabase';
import type { Store } from './types';

const demoData = () => singleton<MemoryData>('demo-data', createDemoData);

export function getStore(): Store {
  return singleton<Store>('store', () => (isDemoMode() ? createMemoryStore(demoData()) : createSupabaseStore()));
}

export function resetDemoData(): void {
  // Mutated in place because the store holds a reference to this object.
  Object.assign(demoData(), createDemoData());
}
