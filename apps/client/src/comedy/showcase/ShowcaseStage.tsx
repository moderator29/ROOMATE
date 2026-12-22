/**
 * A showcase scene in the real flat: the cast the desk chose, on the
 * scene's marks, with the director's camera (`kitchen3amPlay`,
 * `breakfastPlay`). Mounted inside `HouseScene` while a showcase is open.
 *
 * It keeps the scene clock itself (the stage is `driven`): the clock runs
 * to the question and holds there while the player chooses, then runs the
 * chosen ending to its last beat and hands over (`useShowcase`).
 */

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BREAKFAST_ASK_SECONDS,
  breakfastHomePlay,
  breakfastPlay,
  breakfastTable,
  KITCHEN_3AM_FREEZE,
  kitchen3amPlay,
  type DirectedScene,
  type InteriorDef,
  type PlanPoint,
} from '@roomate/content';
import { DirectedStage, sceneClock } from '../directed/DirectedStage.tsx';
import { stageCast } from '../directed/stager.ts';
import { placeComing, useWorldLoad } from '../../perf/worldLoad.ts';
import { simHeldNow } from '../../state/pause.ts';
import { useComedyView } from '../useComedyView.ts';
import { answerNothing } from './answerNothing.ts';
import { useShowcase, type ShowcaseEnding, type ShowcaseRun } from './useShowcase.ts';

declare global {
  interface Window {
    /** Dev only: the showcase's scene clock, for the end-to-end check. */
    __showcaseClock?: { time: number; ready: boolean };
  }
}

/** The longest step one frame may move the scene, so a hitch never skips a beat. */
const MAX_STEP_S = 0.25;

interface Played {
  readonly scene: DirectedScene;
  /** Seconds in at which the player is asked, and it holds. Null for a scene that asks nothing. */
  readonly asksAt: number | null;
  /** Where the player stands at the end of it. */
  readonly ends: PlanPoint;
}

function played(
  { play }: ShowcaseRun,
  ending: ShowcaseEnding | null,
  room: InteriorDef,
): Played | null {
  if (play.kind !== 'kitchen-3am') {
    const table = breakfastTable(room.objects);
    if (table === undefined) return null;
    if (play.kind === 'breakfast-home') {
      const { scene, youEnd } = breakfastHomePlay(play.cast, table);
      return { scene, asksAt: null, ends: youEnd };
    }
    const choice = ending?.choice === 'run' ? null : (ending?.choice ?? null);
    const scene = breakfastPlay(play.cast, table, ending === null ? null : { choice });
    return { scene: scene.scene, asksAt: scene.asksAt, ends: scene.youEnd };
  }
  const scene = kitchen3amPlay(
    play.cast,
    ending === null || ending.choice === null
      ? null
      : { choice: ending.choice, landed: ending.landed },
  );
  return { scene: scene.scene, asksAt: KITCHEN_3AM_FREEZE, ends: scene.thiefEnds };
}

/** Nothing plays behind the front door: it waits for the flat to be drawn, however long that is. */
function roomInSight(): boolean {
  const { stage, curtainUp, doorShut } = useWorldLoad.getState();
  return stage === 'ready' && !curtainUp && !doorShut;
}

export function ShowcaseStage({ room }: { readonly room: InteriorDef }): React.JSX.Element | null {
  const run = useShowcase((s) => s.run);
  const ending = useShowcase((s) => s.ending);
  /* The scene is written for this home, with whatever the player has moved about in it. */
  const show = useMemo(
    () => (run === null ? null : played(run, ending, room)),
    [run, ending, room],
  );
  const askedFor = useRef(0);

  useEffect(() => {
    sceneClock.time =
      run?.atQuestion === true && typeof show?.asksAt === 'number'
        ? Math.max(0, show.asksAt - 0.1)
        : 0;
    askedFor.current = 0;
    if (import.meta.env.DEV) window.__showcaseClock = sceneClock;
    /* Only a new run starts the clock again: an ending plays on from the question. */
  }, [run]);

  useFrame((_, delta) => {
    const now = useShowcase.getState();
    if (show === null || now.phase === 'handback') return;
    /* Nothing moves until every raccoon in it has loaded (`Ready`), nor while paused. */
    if (!sceneClock.ready || simHeldNow() || !roomInSight()) return;
    const step = Math.min(delta, MAX_STEP_S);
    if (now.phase === 'choosing') {
      if (now.run?.play.kind !== 'breakfast') return;
      askedFor.current += step;
      const left = Math.ceil(BREAKFAST_ASK_SECONDS - askedFor.current);
      if (left <= 0) answerNothing();
      else if (useComedyView.getState().answerIn !== left)
        useComedyView.getState().set({ answerIn: left });
      return;
    }
    const next = sceneClock.time + step;
    if (now.phase === 'intro' && show.asksAt !== null && next >= show.asksAt) {
      sceneClock.time = show.asksAt;
      now.setPhase('choosing');
      return;
    }
    const last = now.phase === 'ending' || show.asksAt === null;
    if (last && next >= show.scene.seconds) {
      sceneClock.time = show.scene.seconds;
      now.setPhase('handback');
      return;
    }
    sceneClock.time = next;
  });

  if (show === null) return null;
  return (
    /* Its own boundary: a raccoon still loading must not take the flat with it. */
    <>
      <CastComing />
      <Suspense fallback={null}>
        <DirectedStage scene={show.scene} room={room} driven />
      </Suspense>
    </>
  );
}

/** Keeps the door shut until the whole cast is in: a scene cannot open on three of four. */
function CastComing(): null {
  const here = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    here.current = placeComing();
    return () => {
      here.current?.();
    };
  }, []);
  useFrame(() => {
    if (sceneClock.ready) here.current?.();
  });
  return null;
}

/** Where the player stands at the end of the ending being played: where control comes back. */
export function handbackPoint(room: InteriorDef): PlanPoint | null {
  const { run, ending } = useShowcase.getState();
  const show = run === null ? null : played(run, ending, room);
  if (run === null || show === null) return null;
  const { play } = run;
  const player = play.kind === 'kitchen-3am' ? play.cast.thief : play.cast.you;
  return stageCast(show.scene, room).at(player, show.scene.seconds) ?? show.ends;
}
