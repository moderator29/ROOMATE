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
  BREAKFAST_HOLD_S,
  breakfastHomePlay,
  breakfastPlay,
  breakfastTable,
  KITCHEN_3AM_FREEZE,
  kitchen3amPlay,
  type DirectedScene,
  type InteriorDef,
  type PlanPoint,
} from '@roomate/content';
import { cutaway } from '../../scene/props/materials.ts';
import { wallFadeUniforms } from '../../scene/camera/wallFade.ts';
import { DirectedStage, sceneClock } from '../directed/DirectedStage.tsx';
import { stageCast } from '../directed/stager.ts';
import { markPlayerModelReady } from '../../perf/playerFirst.ts';
import { placeComing, roomInSight } from '../../perf/worldLoad.ts';
import { simHeldNow } from '../../state/pause.ts';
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
    /* 'run' is the night's fifth answer. Breakfast does not offer it. */
    const choice = ending === null || ending.choice === 'run' ? null : { choice: ending.choice };
    const scene = breakfastPlay(play.cast, table, choice);
    return { scene: scene.scene, asksAt: scene.asksAt, ends: scene.youEnd };
  }
  const scene = kitchen3amPlay(play.cast, ending);
  return { scene: scene.scene, asksAt: KITCHEN_3AM_FREEZE, ends: scene.thiefEnds };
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

  /* The play camera is gone, and so is what it was seeing through to the player: nothing would close it. */
  useLayoutEffect(() => {
    wallFadeUniforms.uFadeStrength.value = 0;
    cutaway.uCutRadius.value = 0;
  }, [run]);

  useFrame((_, delta) => {
    const now = useShowcase.getState();
    if (show === null || now.phase === 'handback') return;
    /* Nor behind the front door. Nothing moves until every raccoon in it has loaded (`Ready`), nor while paused. */
    if (!sceneClock.ready || simHeldNow() || !roomInSight()) return;
    const step = Math.min(delta, MAX_STEP_S);
    if (now.phase === 'choosing') {
      if (now.run?.play.kind !== 'breakfast') return;
      /* He has all the time he wants: the table goes on waiting, round and round. */
      askedFor.current += step;
      sceneClock.time = (show.asksAt ?? 0) + (askedFor.current % BREAKFAST_HOLD_S);
      return;
    }
    if (now.phase === 'ending' && askedFor.current > 0 && show.asksAt !== null) {
      askedFor.current = 0;
      sceneClock.time = show.asksAt;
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
    if (!sceneClock.ready) return;
    here.current?.();
    /* One of them is the player: he is in, and the home's dressing may be sent for. */
    markPlayerModelReady();
  });
  return null;
}

/** Where the player stands at the end of the ending being played: where control comes back. */
export function handbackPoint(room: InteriorDef): PlanPoint | null {
  const { run, ending } = useShowcase.getState();
  const show = run === null ? null : played(run, ending, room);
  if (run === null || show === null) return null;
  const { play } = run;
  if (play.kind !== 'kitchen-3am') return show.ends;
  return stageCast(show.scene, room).at(play.cast.thief, show.scene.seconds) ?? show.ends;
}
