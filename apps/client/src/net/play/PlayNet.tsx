/**
 * Other people, in the game itself.
 *
 * Wraps the shipped game in the one connection: the room for the place the
 * player is standing in, chosen by `playTarget`. Walking from the flat to
 * the street leaves one room and joins the next; nothing under it remounts,
 * because the provider stays put and only its connection changes.
 *
 * Without a server — none deployed, none reachable, a phone in a tunnel —
 * the game is exactly the single-player game, with an offline chip and a
 * retry. Nothing waits on the network.
 */

import { useEffect, useRef } from 'react';
import { MULTIPLAYER } from '@roomate/content';
import { characterIdSchema } from '@roomate/shared';
import { NetProvider, requestRetry } from '../NetProvider.tsx';
import { useNetStore } from '../store.ts';
import { usePlace } from '../../world/place/placeStore.ts';
import { useProfile } from '../../state/profile.ts';
import { supabase } from '../../lib/supabase.ts';
import { usePlayNet } from './playStore.ts';
import { playTarget } from './target.ts';

/** The name a raccoon goes by when its player has not chosen one. */
const FALLBACK_NAME = 'Raccoon';

/** The player's own Supabase token, read fresh at each join, or null for a guest. */
async function accessToken(): Promise<string | null> {
  const client = supabase();
  if (client === null) return null;
  const { data } = await client.auth.getSession();
  return data.session?.access_token ?? null;
}

/**
 * Try again by itself after a failure, on the content's ladder of waits.
 * The chip's Retry does the same thing at once.
 */
function useAutoRetry(): void {
  const status = useNetStore((s) => s.status);
  const canRetry = useNetStore((s) => s.failure?.canRetry ?? false);
  const tries = useRef(0);
  useEffect(() => {
    if (status === 'connected') tries.current = 0;
    if (status !== 'failed' || !canRetry) return undefined;
    const ladder = MULTIPLAYER.retrySeconds;
    const wait = ladder[Math.min(tries.current, ladder.length - 1)] ?? 45;
    tries.current += 1;
    const timer = setTimeout(requestRetry, wait * 1000);
    return () => clearTimeout(timer);
  }, [status, canRetry]);
}

/** The raccoon others see: the player's own, or the first playable one if it is not on the wire. */
const wireCharacter = characterIdSchema.catch('boss');

export interface PlayNetProps {
  /** The player's raccoon, as the game knows it. */
  readonly characterId: string;
  /** Where the raccoon is standing, read once as it walks into a room. */
  readonly at: { readonly current: { x: number; z: number; facing: number } };
  readonly children: React.ReactNode;
}

export function PlayNet({ characterId, at, children }: PlayNetProps): React.JSX.Element {
  const place = usePlace((s) => s.place);
  const hosting = usePlayNet((s) => s.hosting);
  const flatCode = usePlayNet((s) => s.flatCode);
  const chosen = useProfile((s) => s.name);
  const name = chosen.trim() === '' ? FALLBACK_NAME : chosen;
  const target = playTarget({ place, flatCode, hosting });
  const roomCode = useNetStore((s) => s.code);
  useAutoRetry();

  // The flat's code, once the server has given one, is kept for the session.
  useEffect(() => {
    if (target.kind === 'flat' && roomCode !== '') usePlayNet.getState().setFlatCode(roomCode);
  }, [target.kind, roomCode]);

  const { x, z, facing } = at.current;
  return (
    <NetProvider
      name={name}
      characterId={wireCharacter.parse(characterId)}
      code={target.kind === 'flat' ? target.code : null}
      {...(target.kind === 'place' ? { area: target.area } : {})}
      pose={{ x, z, facing, speed: 0 }}
      token={accessToken}
      off={target.kind === 'none'}
    >
      {children}
    </NetProvider>
  );
}
