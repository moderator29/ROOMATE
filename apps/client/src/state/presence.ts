/**
 * Who is about, straight from the game server.
 *
 * The Friends screen used to be a single empty state with nothing behind it.
 * The server already answers `/health` with the number of open flats and the
 * number of raccoons in them, so the screen can tell the truth instead: it is
 * loading, it is a count, or it is a failure with a way to try again.
 */

import { useCallback, useEffect, useState } from 'react';
import { z } from 'zod';
import { serverUrl } from '../net/config.ts';

/** How long to wait before calling it a failure. */
const TIMEOUT_MS = 6000;

const healthSchema = z.object({
  ok: z.boolean(),
  rooms: z.number().int().nonnegative().catch(0),
  players: z.number().int().nonnegative().catch(0),
  maxPlayersPerRoom: z.number().int().positive().catch(4),
});

export interface Presence {
  readonly rooms: number;
  readonly players: number;
  readonly maxPlayersPerRoom: number;
}

export type PresenceState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly presence: Presence }
  | { readonly status: 'failed' };

export interface PresenceResult {
  readonly state: PresenceState;
  /** Asks again. Safe to call while a request is already out. */
  readonly retry: () => void;
}

/** One request. Never throws: a failure is an answer, not an exception. */
export async function fetchPresence(signal?: AbortSignal): Promise<Presence | null> {
  try {
    const response = await fetch(`${serverUrl()}/health`, {
      cache: 'no-store',
      ...(signal === undefined ? {} : { signal }),
    });
    if (!response.ok) return null;
    const body: unknown = await response.json();
    const parsed = healthSchema.safeParse(body);
    if (!parsed.success || !parsed.data.ok) return null;
    return {
      rooms: parsed.data.rooms,
      players: parsed.data.players,
      maxPlayersPerRoom: parsed.data.maxPlayersPerRoom,
    };
  } catch {
    return null;
  }
}

/** Asks the server who is about, once, with a retry the screen can offer. */
export function usePresenceCheck(): PresenceResult {
  const [state, setState] = useState<PresenceState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      controller.abort();
    }, TIMEOUT_MS);
    let live = true;
    setState({ status: 'loading' });

    void fetchPresence(controller.signal).then((presence) => {
      if (!live) return;
      setState(presence === null ? { status: 'failed' } : { status: 'ready', presence });
    });

    return () => {
      live = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [attempt]);

  const retry = useCallback((): void => {
    setAttempt((n) => n + 1);
  }, []);

  return { state, retry };
}
