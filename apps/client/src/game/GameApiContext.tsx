/**
 * Reaching the running flat from the shell's own overlays.
 *
 * The HUD gets the `GameApi` as a prop, because it is composed right beside
 * it. The pause sheet is not: it belongs to the screen that wraps the game,
 * and it still needs to send an intent — using the noodles in your pocket is
 * a thing the simulation must decide, not the menu. One context, provided by
 * `FlatGame` around whatever the screen puts over it, keeps that honest
 * without making every overlay a prop drill or a global.
 */

import { createContext, useContext } from 'react';
import type { GameApi } from './types.ts';

const GameApiContext = createContext<GameApi | null>(null);

export const GameApiProvider = GameApiContext.Provider;

/** The flat that is running, or null when nothing is mounted over one. */
export function useGameApi(): GameApi | null {
  return useContext(GameApiContext);
}
