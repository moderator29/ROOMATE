/**
 * Mounts the game loop for as long as the flat is on screen.
 *
 * Swapping the local simulation for the server is a change here and in
 * `localGame.ts`, and nowhere else: the HUD only sees `GameApi` and the
 * store.
 */

import { useEffect, useMemo } from 'react';
import { createLocalGame } from './localGame.ts';
import type { GameApi } from './types.ts';

export interface UseGameOptions {
  readonly seed?: string;
  readonly spawn: { readonly x: number; readonly z: number };
}

export function useGame(options: UseGameOptions): GameApi {
  const spawn = options.spawn;
  const seed = options.seed;
  // The flat is built once per mount: a new game object would restart the day.
  const game = useMemo(
    () => createLocalGame({ spawn, ...(seed === undefined ? {} : { seed }) }),
    [spawn, seed],
  );

  useEffect(() => {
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
  }, [game]);

  return game;
}
