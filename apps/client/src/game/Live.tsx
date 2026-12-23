/**
 * The parts of the play screen that follow the running clock and needs.
 *
 * The game pushes both into the store eight times a second, as new objects.
 * `FlatGame` used to read them itself, so eight times a second React went
 * back over the whole world it holds: every wall, prop and raccoon, in the
 * middle of a walk. Now only what is written inside a `Live` renders again.
 */

import type { ReactNode } from 'react';
import type { GameState } from './store.ts';
import { useGameStore } from './store.ts';
import { useMinute, useSteadyNeeds } from './steady.ts';

export function Live({
  children,
}: {
  readonly children: (clock: GameState['clock'], needs: GameState['needs']) => ReactNode;
}): ReactNode {
  const clock = useMinute();
  const needs = useSteadyNeeds();
  return children(clock, needs);
}

/** Sim minutes between two hours a scene is told: the step the sky's own look moves in. */
const SCENE_STEP_MINUTES = 5;

/** The hour, 0 to 24, moving every five sim minutes, for whatever only lights a scene. */
export function useSceneHour(): number {
  return useGameStore((s) => sceneHour(s.clock.minuteOfDay));
}

export function sceneHour(minuteOfDay: number): number {
  return (Math.floor(minuteOfDay / SCENE_STEP_MINUTES) * SCENE_STEP_MINUTES) / 60;
}
