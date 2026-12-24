/**
 * Mounts the game loop for as long as the flat is on screen.
 *
 * Swapping the local simulation for the server is a change here and in
 * `localGame.ts`, and nowhere else: the HUD only sees `GameApi` and the
 * store.
 */

import { useEffect, useMemo, useRef } from 'react';
import type { CharacterId, InteriorDef } from '@roomate/content';
import { useLeaving } from '../ui/leaving.ts';
import { createLocalGame } from './localGame.ts';
import type { GameApi } from './types.ts';

export interface UseGameOptions {
  readonly seed?: string;
  readonly spawn: { readonly x: number; readonly z: number };
  /** The roommate the player drives, so the AI does not drive him too. */
  readonly playerId?: CharacterId;
  /** The place being played; left out, Flat 3B. */
  readonly interior?: InteriorDef;
}

export function useGame(options: UseGameOptions): GameApi {
  const spawn = options.spawn;
  const seed = options.seed;
  const playerId = options.playerId;
  const interior = options.interior;
  // The flat is built once per mount: a new game object would restart the day.
  const game = useMemo(
    () =>
      createLocalGame({
        spawn,
        getsOn: true,
        ...(seed === undefined ? {} : { seed }),
        ...(playerId === undefined ? {} : { playerId }),
        ...(interior === undefined ? {} : { interior }),
      }),
    [spawn, seed, playerId, interior],
  );

  /* Under another screen it stands still, and that screen may live the minutes itself. */
  const left = useLeaving();
  const wasLeft = useRef(false);
  /* The game of the place he was in last. The one after it was made before that one had written its last minutes down. */
  const last = useRef<GameApi | null>(null);
  useEffect(() => {
    if (left) {
      wasLeft.current = true;
      return;
    }
    if (wasLeft.current || (last.current !== null && last.current !== game)) game.catchUp();
    wasLeft.current = false;
    last.current = game;
    game.start();
    const onVisibility = (): void => {
      if (document.hidden) game.stop();
      else game.start();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      game.stop();
    };
  }, [game, left]);

  return game;
}
