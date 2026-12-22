/**
 * Nobody walks through anybody indoors: works out each frame who steps aside
 * for whom (`makeWay` in `packages/sim`) and tells each rig how far.
 *
 * Only where a raccoon is drawn moves. The mover, the server and the quests
 * go on seeing him where he is, so a body in a doorway can never shut
 * anybody in.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { STAGE_ROOM, headRoom, type InteriorDef } from '@roomate/content';
import {
  NO_WAY,
  buildObstacles,
  isWalkable,
  makeWay,
  type StagedBody,
  type WayState,
} from '@roomate/sim';
import { bodiesHere, type BodyHere } from './bodiesHere.ts';

/** A frame longer than this, seconds, is a hitch, not a stride. */
const LONGEST_FRAME_S = 1 / 15;

function staged(body: BodyHere): StagedBody {
  const { x, z, facing, clip } = body.told;
  return {
    id: body.id,
    x,
    z,
    facing,
    head: headRoom(body.who, clip, body.resting),
    held: body.resting || body.knocking || !body.makesWay,
  };
}

export function MakeWay({ interior }: { readonly interior: InteriorDef }): null {
  const obstacles = useMemo(() => buildObstacles(interior), [interior]);
  const way = useRef<WayState>(NO_WAY);
  /* Ahead of the rigs, so they draw this frame's steps. */
  useFrame((_, delta) => {
    const here = [...bodiesHere()];
    if (here.length < 2 || !here.some((body) => body.makesWay)) return;
    const dt = Math.min(delta, LONGEST_FRAME_S);
    way.current = makeWay(way.current, here.map(staged), dt, (x, z) =>
      isWalkable(x, z, STAGE_ROOM.squeezeM, obstacles),
    );
    for (const body of here) {
      const to = way.current.get(body.id)?.aside;
      if (to === undefined || !body.makesWay || dt <= 0) continue;
      body.aside.speed = Math.hypot(to.x - body.aside.x, to.z - body.aside.z) / dt;
      body.aside.x = to.x;
      body.aside.z = to.z;
    }
  }, -1);
  return null;
}
