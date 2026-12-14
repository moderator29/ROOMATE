/**
 * The real-day streak, as the browser is allowed to touch it.
 *
 * The day is the database's (`keep_streak_day()` reads its own clock); the
 * browser sends only its time zone offset, which the database saves once and
 * lets change at most once a week. The answer is parsed here and is the only
 * streak the game shows: nothing in the client works out a count, and a
 * milestone exists for the screen only once it comes back with its ledger id.
 */

import { z } from 'zod';
import { supabase } from './supabase.ts';

const day = z.number().int();

const keptSchema = z.object({
  current: z.number().int().nonnegative(),
  best: z.number().int().nonnegative(),
  lastDay: day,
  restWeek: day,
  today: day.nonnegative(),
  kept: z.boolean(),
  rested: z.boolean(),
  broke: z.boolean(),
  paid: z.array(
    z.object({
      days: z.number().int().positive(),
      rewardMinor: z.number().int().positive(),
      ledgerId: z.number().int().positive(),
    }),
  ),
  balanceMinor: z.number().int().nonnegative().nullable(),
});

export type KeptDay = z.infer<typeof keptSchema>;

const rowSchema = z.object({
  current: z.number().int().nonnegative(),
  best: z.number().int().nonnegative(),
  last_day: day,
  rest_week: day,
});

/** The streak as last stored, without keeping a day. */
export interface StoredStreak {
  readonly current: number;
  readonly best: number;
  readonly lastDay: number;
  readonly restWeek: number;
}

/** Minutes east of UTC, as the database counts them. */
export function zoneMinutes(offsetFromDate: number): number {
  return Math.max(-720, Math.min(840, -Math.round(offsetFromDate)));
}

/**
 * Keep today. Called when a game day in the flat is finished while signed in.
 * Null when there is no account server, no session or no sane answer: the
 * chip then says it is not synced and nothing is paid or announced.
 */
export async function keepStreakDay(): Promise<KeptDay | null> {
  const client = supabase();
  if (client === null) return null;
  const { data, error } = await client.rpc('keep_streak_day', {
    p_zone_minutes: zoneMinutes(new Date().getTimezoneOffset()),
  });
  if (error !== null) return null;
  const parsed = keptSchema.safeParse(data);
  return parsed.success ? parsed.data : null;
}

/** The player's own row, read through row level security; null for none or no answer. */
export async function readStreak(): Promise<StoredStreak | null> {
  const client = supabase();
  if (client === null) return null;
  const { data, error } = await client
    .from('streaks')
    .select('current, best, last_day, rest_week')
    .maybeSingle();
  if (error !== null || data === null) return null;
  const parsed = rowSchema.safeParse(data);
  if (!parsed.success) return null;
  return {
    current: parsed.data.current,
    best: parsed.data.best,
    lastDay: parsed.data.last_day,
    restWeek: parsed.data.rest_week,
  };
}
