/**
 * Whether sign-in works in this deploy, asked once per page load.
 *
 * Login comes first (founder, 16 December), but a deploy whose account route
 * has no keys yet, or whose database has not had the accounts migration,
 * cannot sign anybody in. Locking the door there would lock everybody out of
 * the game, so the gate asks first.
 *
 * Only a definite answer opens the door without signing in: the route says
 * it is not set up, or the build has no route at all. A blip (no network, a
 * busy server) is asked again a few times, and then the gate stands anyway:
 * a player who can reach the game can reach the sign-in, and its own
 * messages say when to try again.
 */

import { create } from 'zustand';
import { statusAnswer } from '@roomate/shared';
import { accountsConfigured } from '../lib/supabase.ts';
import { callAccounts } from './api.ts';

export type Readiness = 'asking' | 'ready' | 'off';

export const useReadiness = create<{ readonly readiness: Readiness }>(() => ({
  readiness: accountsConfigured ? 'asking' : 'off',
}));

/** Waits between asks after a blip, in milliseconds. */
const RETRY_WAITS_MS = [800, 2_000, 4_000] as const;

let asked = false;

async function ask(attempt: number): Promise<void> {
  const result = await callAccounts('status', {}, statusAnswer);
  if (result.ok) {
    useReadiness.setState({ readiness: result.data.ready ? 'ready' : 'off' });
    return;
  }
  if (result.error.error === 'unavailable') {
    useReadiness.setState({ readiness: 'off' });
    return;
  }
  const wait = RETRY_WAITS_MS[attempt];
  if (wait === undefined) {
    useReadiness.setState({ readiness: 'ready' });
    return;
  }
  await new Promise((resolve) => setTimeout(resolve, wait));
  await ask(attempt + 1);
}

export function askReadiness(): void {
  if (asked || !accountsConfigured) return;
  asked = true;
  void ask(0);
}
