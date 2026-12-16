/**
 * The live "available / taken" answer under the username box.
 *
 * The rules are checked on every keystroke, here, with no round trip: too
 * short, a stray character, a dot in the wrong place. Only a name that
 * passes them is sent, once the player pauses (`usernameCheckDebounceMs`),
 * and an answer that arrives after the box has moved on is dropped.
 */

import { useEffect, useRef, useState } from 'react';
import { ACCOUNT_TUNING } from '@roomate/content';
import { usernameAnswer, type UsernameVerdict } from '@roomate/shared';
import { usernameKey, usernameProblem } from '@roomate/sim';
import { callAccounts } from './api.ts';
import { accessToken } from './session.ts';

export type UsernameCheck =
  | { readonly state: 'idle' }
  | { readonly state: 'checking' }
  | { readonly state: 'free'; readonly username: string }
  | {
      readonly state: 'refused';
      readonly problem: UsernameVerdict;
      readonly suggestions: readonly string[];
    }
  | { readonly state: 'failed'; readonly message: string };

export function useUsernameCheck(value: string): UsernameCheck {
  const [check, setCheck] = useState<UsernameCheck>({ state: 'idle' });
  const round = useRef(0);
  const trimmed = value.trim();

  useEffect(() => {
    round.current += 1;
    const mine = round.current;
    if (trimmed === '') {
      setCheck({ state: 'idle' });
      return;
    }
    const local = usernameProblem(trimmed);
    if (local !== null && local !== 'reserved' && local !== 'blocked') {
      setCheck({ state: 'refused', problem: local, suggestions: [] });
      return;
    }
    setCheck({ state: 'checking' });
    const timer = window.setTimeout(() => {
      void (async () => {
        const token = await accessToken();
        const result = await callAccounts(
          'username-check',
          { username: trimmed },
          usernameAnswer,
          token,
        );
        if (mine !== round.current) return;
        if (!result.ok) {
          setCheck({ state: 'failed', message: result.refusal.message });
          return;
        }
        const answer = result.data;
        if (usernameKey(answer.username) !== usernameKey(trimmed)) return;
        setCheck(
          answer.available
            ? { state: 'free', username: answer.username }
            : {
                state: 'refused',
                problem: answer.problem ?? 'taken',
                suggestions: answer.suggestions,
              },
        );
      })();
    }, ACCOUNT_TUNING.usernameCheckDebounceMs);
    return () => {
      window.clearTimeout(timer);
    };
  }, [trimmed]);

  return check;
}
