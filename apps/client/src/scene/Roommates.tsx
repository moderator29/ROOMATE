/**
 * The three raccoons who live here, drawn.
 *
 * The household AI has always run: `packages/sim/src/ai` gives every roommate
 * a schedule, a goal, a route across the flat and a clip to play when it gets
 * there, and `localGame` publishes all of it to the store every tick. Nothing
 * read it but `PropAnimator`, which opened the fridge door for a raccoon who
 * was not there — so the flat simulated three lives and showed none of them.
 *
 * This draws them. The sim ticks far slower than the screen refreshes, so a
 * roommate is eased towards wherever the simulation has put him rather than
 * being moved there outright: the same rule the networked players follow.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { LATE_HOME, type CharacterId } from '@roomate/content';
import { CharacterRig, type Motion } from './CharacterRig.tsx';
import { followStep } from './drawnFollow.ts';
import { useGameStore } from '../game/store.ts';
import { FLAT_CAST } from './acting/castActing.ts';
import { nowSeconds } from './face/lipFlap.ts';
import { usePlayerFirst } from '../perf/playerFirst.ts';

/**
 * True once a late roommate may come home: the player's raccoon is in, the
 * page has had an idle moment, and `LATE_HOME.afterSeconds` have passed.
 * Until then nothing of hers is asked for, so her model is not first-load.
 */
function useHomeLate(late: boolean): boolean {
  const playerIn = usePlayerFirst();
  const [home, setHome] = useState(!late);
  useEffect(() => {
    if (home || !playerIn) return;
    let timer = 0;
    const wait = (): void => {
      timer = window.setTimeout(() => setHome(true), LATE_HOME.afterSeconds * 1000);
    };
    /* Safari has no idle callback: a zero timeout still waits for this frame to finish. */
    const idle = typeof window.requestIdleCallback === 'function';
    const ask = idle
      ? window.requestIdleCallback(wait, { timeout: 2000 })
      : window.setTimeout(wait, 0);
    return () => {
      if (idle) window.cancelIdleCallback(ask);
      else window.clearTimeout(ask);
      window.clearTimeout(timer);
    };
  }, [home, playerIn]);
  return home;
}

function Roommate({
  characterId,
}: {
  readonly characterId: CharacterId;
}): React.JSX.Element | null {
  const home = useHomeLate(LATE_HOME.ids.includes(characterId));
  // Seeded from the agent's first published position, so he is never born at
  // the origin and slid across the floor into the room on his first frame.
  const seed = useGameStore.getState().agents.find((agent) => agent.id === characterId);
  const motion = useRef<Motion>({
    x: seed?.x ?? 0,
    z: seed?.z ?? 0,
    facing: seed?.facing ?? 0,
    speed: 0,
    action: seed?.anim ?? null,
    rest: seed?.rest ?? null,
    gesture: null,
  });

  useFrame((_, delta) => {
    const agent = useGameStore.getState().agents.find((a) => a.id === characterId);
    if (!agent) return;
    const here = motion.current;
    /*
     * The rig picks its gait from speed, so it has to be the speed he is
     * being *drawn* at and not the one the sim wishes he had. `followStep`
     * eases him towards the published position and measures the move it just
     * made: a path that ends drops the sim's speed to zero on one tick while
     * the eased body is still a hand's breadth short, and reading the sim
     * there put an idle clip on a raccoon who was still sliding.
     */
    const drawn = followStep(here, agent, delta);
    here.x = drawn.x;
    here.z = drawn.z;
    here.facing = drawn.facing;
    here.speed = drawn.speed;
    // The chore they are actually doing. The sim has published this all
    // along; until the action clips existed there was nothing to play.
    here.action = agent.anim;
    // Where that chore puts him: the cushion rather than the carpet in
    // front of it. The rig eases him onto it; nothing here moves him there.
    here.rest = agent.rest;
    here.gesture = agent.gesture;
    /* Startled by what was just done to him, or caught by his own mess: the moment's face. */
    here.expression = agent.expression;
    /* He listens: looks at whoever talks, jumps at a shout, nods; his mouth moves with his voice. */
    FLAT_CAST.act(characterId, here, nowSeconds());
  });
  useEffect(() => () => FLAT_CAST.forget(characterId), [characterId]);

  if (!seed || !home) return null;
  return <CharacterRig characterId={characterId} motion={motion} />;
}

/**
 * Every roommate the simulation is running, drawn once each.
 *
 * The cast only changes when a game starts, so this subscribes to the ids
 * alone: the positions are read per frame off the store instead, and never
 * re-render React.
 */
export function Roommates(): React.JSX.Element {
  const ids = useGameStore((state) => state.agents.map((agent) => agent.id).join(','));
  const cast = useMemo(() => (ids === '' ? [] : (ids.split(',') as CharacterId[])), [ids]);
  return (
    <>
      {cast.map((id) => (
        <Roommate key={id} characterId={id} />
      ))}
    </>
  );
}
