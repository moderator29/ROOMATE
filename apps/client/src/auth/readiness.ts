/**
 * Whether sign-in works in this deploy, asked once per page load.
 *
 * Login comes first (founder, 16 December), but a deploy whose account route
 * has no keys yet, or whose database has not had the accounts migration,
 * cannot sign anybody in. Locking the door there would lock everybody out of
 * the game, so the gate asks first and only stands when the answer is yes.
 */

import { create } from 'zustand';
import { statusAnswer } from '@roomate/shared';
import { accountsConfigured } from '../lib/supabase.ts';
import { callAccounts } from './api.ts';

export type Readiness = 'asking' | 'ready' | 'off';

export const useReadiness = create<{ readonly readiness: Readiness }>(() => ({
  readiness: accountsConfigured ? 'asking' : 'off',
}));

let asked = false;

export function askReadiness(): void {
  if (asked || !accountsConfigured) return;
  asked = true;
  void callAccounts('status', {}, statusAnswer).then((result) => {
    useReadiness.setState({ readiness: result.ok && result.data.ready ? 'ready' : 'off' });
  });
}
