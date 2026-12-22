/**
 * Real days played, as the browser is allowed to touch them.
 *
 * The day is the database's (`keep_streak_day()` reads its own clock); the
 * browser sends only its time zone offset, which the database saves once and
 * lets change at most once a week. The answer is parsed here and is the only
 * count the game shows: nothing in the client works out a count, and a
 * milestone exists for the screen only once it comes back with its ledger id.
 */

import { z } from 'zod';
import type { DailyStreak } from '@roomate/sim';
import { supabase } from './supabase.ts';

const day = z.number().int();

const keptSchema = z.object({
  daysPlayed: z.number().int().nonnegative(),
  lastDay: day,
  kept: z.boolean(),
  paid: z.array(
    z.object({
      days: z.number().int().positive(),
      rewardMinor: z.number().int().positive(),
      ledgerId: z.number().int().positive(),
    }),
  ),
});

export type KeptDay = z.infer<typeof keptSchema>;

const rowSchema = z.object({
  days_played: z.number().int().nonnegative(),
  last_day: day,
});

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
export async function readStreak(): Promise<DailyStreak | null> {
  const client = supabase();
  if (client === null) return null;
  const { data, error } = await client
    .from('streaks')
    .select('days_played, last_day')
    .maybeSingle();
  if (error !== null || data === null) return null;
  const parsed = rowSchema.safeParse(data);
  if (!parsed.success) return null;
  return { days: parsed.data.days_played, lastDay: parsed.data.last_day };
}
