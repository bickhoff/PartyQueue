import { z } from 'zod';
import { AI_DJ_NAME } from '@/lib/types';

/** Names the app uses itself. */
const RESERVED_NAMES = [AI_DJ_NAME, 'dj', 'spotify'].map((name) => name.toLowerCase());

export const guestName = z
  .string()
  .trim()
  .min(1)
  .max(30)
  .refine((name) => !RESERVED_NAMES.includes(name.toLowerCase()), 'Dieser Name ist reserviert');

export const trackId = z.string().regex(/^[A-Za-z0-9-]{1,64}$/);

export const songRequest = z.object({ trackId, guestName });

export const searchQuery = z.object({
  q: z.string().trim().min(2).max(100),
  limit: z.coerce.number().int().min(1).max(10).default(8),
});

export const settingsPatch = z
  .object({
    eventName: z.string().trim().min(1).max(40),
    partyVibe: z.string().trim().max(200),
    baseBpm: z.number().int().min(60).max(200),
    aiEnabled: z.boolean(),
    autoSelectWinner: z.boolean(),
    smartQueue: z.boolean(),
    aiSuggestionCount: z.number().int().min(0).max(6),
    lastfmSuggestionCount: z.number().int().min(0).max(6),
  })
  .partial()
  .strict();

export const playerAction = z.object({ action: z.enum(['play', 'pause', 'skip']) });

export const suggestionAction = z.object({ action: z.enum(['generate', 'evaluate']) });

export const mustPlayEntry = z.object({ trackId });

export const login = z.object({
  password: z.string().max(200).optional(),
  kiosk: z.boolean().optional(),
});
