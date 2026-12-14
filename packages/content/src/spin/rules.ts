/**
 * The spin's rules that the server enforces (`supabase/migrations/
 * 20261215020000_roomate_character_spin.sql`). Written here so the screens
 * can say them in plain words; `packages/sim/src/spin/server.test.ts` fails
 * if the two ever disagree.
 */
export const SPIN_RULES = {
  /** Days between a reveal and the next spin. A re-spin is free, never instant. */
  respinWaitDays: 7,
  /** The player's own seed, in hex characters: 64 to 256 bits. */
  seedHexMin: 16,
  seedHexMax: 64,
} as const;
