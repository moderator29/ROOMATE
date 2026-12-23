/**
 * The 3am kitchen thief in the real flat: the cast the desk chose, on the
 * film's marks, with the director's camera and Tuesday watching from the
 * worktop (`kitchen3amPlay`). Mounted inside `HouseScene` while the night
 * showcase is open.
 *
 * It keeps the scene clock itself (the stage is `driven`): the clock runs
 * to the catch and holds there while the player chooses, then runs the
 * chosen ending to its last beat and hands over (`useShowcase`).
 */

import { Suspense, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  FLAT_3B,
  KITCHEN_3AM_FREEZE,
  kitchen3amPlay,
  type InteriorObjectDef,
} from '@roomate/content';
import { DirectedStage, sceneClock } from '../directed/DirectedStage.tsx';
import { stageCast } from '../directed/stager.ts';
import { useShowcase } from './useShowcase.ts';
import { simHeldNow } from '../../state/pause.ts';

declare global {
  interface Window {
    /** Dev only: the showcase's scene clock, for the end-to-end check. */
    __showcaseClock?: { time: number; ready: boolean };
  }
}

/** The longest step one frame may move the scene, so a hitch never skips a beat. */
const MAX_STEP_S = 0.25;

export function Kitchen3amStage({
  objects,
}: {
  readonly objects: readonly InteriorObjectDef[];
}): React.JSX.Element | null {
  const run = useShowcase((s) => s.run);
  const ending = useShowcase((s) => s.ending);
  const play = useMemo(
    () => (run === null ? null : kitchen3amPlay(run.cast, ending)),
    [run, ending],
  );

  /* The scene is written for this flat, with whatever the player has moved about in it. */
  const room = useMemo(() => ({ ...FLAT_3B, objects }), [objects]);

  useEffect(() => {
    sceneClock.time = 0;
    if (import.meta.env.DEV) window.__showcaseClock = sceneClock;
  }, [run]);

  useFrame((_, delta) => {
    const show = useShowcase.getState();
    if (play === null || show.phase === 'choosing' || show.phase === 'handback') return;
    /* Nothing moves until every raccoon in it has loaded (`Ready`), nor while paused. */
    if (!sceneClock.ready || simHeldNow()) return;
    const next = sceneClock.time + Math.min(delta, MAX_STEP_S);
    if (show.phase === 'intro' && next >= KITCHEN_3AM_FREEZE) {
      sceneClock.time = KITCHEN_3AM_FREEZE;
      show.setPhase('choosing');
      return;
    }
    if (show.phase === 'ending' && next >= play.scene.seconds) {
      sceneClock.time = play.scene.seconds;
      show.setPhase('handback');
      return;
    }
    sceneClock.time = next;
  });

  if (play === null) return null;
  return (
    /* Its own boundary: a raccoon still loading must not take the flat with it. */
    <Suspense fallback={null}>
      <DirectedStage scene={play.scene} room={room} driven />
    </Suspense>
  );
}

/** Where the thief stands at the end of the ending being played: where control comes back. */
export function handbackPoint(): readonly [number, number] | null {
  const { run, ending } = useShowcase.getState();
  if (run === null) return null;
  const { scene, thiefEnds } = kitchen3amPlay(run.cast, ending);
  return stageCast(scene, FLAT_3B).at(run.cast.thief, scene.seconds) ?? thiefEnds;
}
