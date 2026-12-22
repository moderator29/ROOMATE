/**
 * The one Supabase client in the game.
 *
 * Two environment variables and nothing else: `VITE_SUPABASE_URL` and
 * `VITE_SUPABASE_PUBLISHABLE_KEY`. The publishable key is the only key the
 * browser may ever hold — every rule about who may read or write what lives
 * in row level security on the server. Money does not move through here at
 * all: the purse is the game server's (`state/onePurse.ts`).
 *
 * A build with the variables missing is a real case: a reviewer running the
 * client with no `.env`, or a preview deploy where they were not set. That
 * must not throw a stack trace at a player, so this answers `null` and the
 * account screens say, in the game's own words, that accounts are not set up
 * in this build. Everything else in ROOMATE keeps working: the flat is
 * local-first.
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types.ts';

export type RoomateClient = SupabaseClient<Database, 'public'>;

/** A `VITE_` variable as a trimmed string, or empty when it is not set. */
function envValue(name: 'VITE_SUPABASE_URL' | 'VITE_SUPABASE_PUBLISHABLE_KEY'): string {
  const raw: unknown = import.meta.env[name];
  return typeof raw === 'string' ? raw.trim() : '';
}

const URL_VALUE = envValue('VITE_SUPABASE_URL');
const KEY_VALUE = envValue('VITE_SUPABASE_PUBLISHABLE_KEY');

/**
 * Whether this build can talk to an account server at all.
 *
 * Checked before a screen offers to sign anybody in, so the answer is a
 * panel that explains itself rather than a button that fails.
 */
export const accountsConfigured: boolean = URL_VALUE !== '' && KEY_VALUE !== '';

let client: RoomateClient | null = null;

/**
 * The client, or null when this build has no account server.
 *
 * Made once, on the first call, and kept: a second client would keep a
 * second copy of the session and the two could disagree about who is
 * signed in.
 */
export function supabase(): RoomateClient | null {
  if (!accountsConfigured) return null;
  client ??= createClient<Database, 'public'>(URL_VALUE, KEY_VALUE, {
    auth: {
      /*
       * The session is kept in localStorage and read back on load, which is
       * what stops a refresh costing a player their game, and the token is
       * refreshed in the background so a long evening in the flat does not
       * end in a silent 401.
       */
      persistSession: true,
      autoRefreshToken: true,
      /*
       * The recovery link lands on the game's own URL with the tokens in the
       * hash. The client reads them, swaps them for a session and clears the
       * hash — which also keeps the game's hash router from trying to read a
       * token as a route.
       */
      detectSessionInUrl: true,
      flowType: 'pkce',
      storageKey: 'roomate.auth',
    },
    global: { headers: { 'x-roomate-client': 'web' } },
  });
  return client;
}
