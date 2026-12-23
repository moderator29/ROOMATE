/**
 * The people working Gull Point's front: two behind the bar's counter, the
 * lifeguard up on the tower, and the driver in the tram's cab. Each is the
 * game's own rig, so they have faces and hands, and each works through a
 * short loop of the authored clips on the scene's clock: serving, passing
 * a drink over, chatting, scanning the water, waving a swimmer in. The
 * driver rides whichever tram is on the visible track.
 */

import { Suspense, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { COAST_BEACH, COAST_LAYOUT, type CharacterClip, type CharacterId } from '@roomate/content';
import type { CoastTramPose } from '@roomate/sim';
import { CharacterRig } from '../../../scene/CharacterRig.tsx';
import type { Motion } from '../../../scene/motion.ts';
import { BAR_SECOND, BAR_SERVER } from './BeachBar.tsx';
import { TOWER_GROUND_Y } from './LifeguardTower.tsx';
import { ICE_CREAM } from './beachDetails.ts';
import { BAR_DECK_Y, sandY } from './beachLayout.ts';

const SEA = Math.PI;
const T = COAST_BEACH.lifeguard;

/** One step of a worker's loop: a clip (or the idle) held for some seconds. */
interface Beat {
  readonly clip: CharacterClip | null;
  readonly seconds: number;
  /** Radians to turn from their post's facing while it plays. */
  readonly turn?: number;
}

interface Post {
  readonly id: string;
  readonly character: CharacterId;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly facing: number;
  readonly loop: readonly Beat[];
  /** Seconds into the loop at the scene's start, so two loops never march together. */
  readonly offset: number;
}

const POSTS: readonly Post[] = [
  {
    id: 'bar-server',
    character: 'server',
    ...BAR_SERVER,
    y: BAR_DECK_Y,
    facing: SEA,
    offset: 0,
    loop: [
      { clip: 'listen', seconds: 3.2 },
      { clip: 'talk', seconds: 2.6 },
      { clip: 'carry', seconds: 2.2, turn: 2.6 },
      { clip: 'hand-over', seconds: 2.4 },
      { clip: null, seconds: 2.5 },
      { clip: 'laugh', seconds: 2.2 },
    ],
  },
  {
    id: 'bar-cook',
    character: 'cook',
    ...BAR_SECOND,
    y: BAR_DECK_Y,
    facing: SEA + 0.4,
    offset: 4.1,
    loop: [
      { clip: 'carry', seconds: 3.0, turn: 2.8 },
      { clip: null, seconds: 2.2 },
      { clip: 'hand-over', seconds: 2.4 },
      { clip: 'look-around', seconds: 3.4 },
      { clip: 'talk', seconds: 2.8, turn: -0.9 },
    ],
  },
  {
    id: 'ice-cream',
    character: 'shopkeeper',
    x: ICE_CREAM.x - 0.2,
    y: sandY(ICE_CREAM.x, ICE_CREAM.z + 0.75),
    z: ICE_CREAM.z + 0.75,
    facing: SEA,
    offset: 2.9,
    loop: [
      { clip: 'listen', seconds: 2.6 },
      { clip: 'hand-over', seconds: 2.4 },
      { clip: 'talk', seconds: 2.2 },
      { clip: null, seconds: 2.0, turn: 0.6 },
      { clip: 'wave', seconds: 2.0 },
    ],
  },
  {
    id: 'lifeguard',
    character: 'musician',
    x: T.x - 0.3,
    y: TOWER_GROUND_Y + T.platformY + 0.07,
    z: T.z - 0.75,
    facing: SEA,
    offset: 1.7,
    loop: [
      { clip: 'look-around', seconds: 4.2 },
      { clip: null, seconds: 3.0, turn: 0.5 },
      { clip: 'hands-hips', seconds: 3.2 },
      { clip: null, seconds: 2.4, turn: -0.6 },
      { clip: 'wave', seconds: 2.6 },
    ],
  },
];

/** Where the beat at `t` seconds is, in a loop. */
function beatAt(loop: readonly Beat[], t: number): Beat | undefined {
  const total = loop.reduce((s, b) => s + b.seconds, 0);
  let left = ((t % total) + total) % total;
  for (const beat of loop) {
    if (left < beat.seconds) return beat;
    left -= beat.seconds;
  }
  return loop[0];
}

function blank(x: number, z: number, facing: number): Motion {
  return { x, z, facing, speed: 0, action: null, rest: null, clip: null, expression: null };
}

function Worker({ post }: { readonly post: Post }): React.JSX.Element {
  const motion = useRef<Motion>(blank(post.x, post.z, post.facing));
  useFrame((state) => {
    const beat = beatAt(post.loop, state.clock.elapsedTime + post.offset);
    const m = motion.current;
    m.clip = beat?.clip ?? null;
    m.facing = post.facing + (beat?.turn ?? 0);
  }, -2);
  return (
    <group position-y={post.y}>
      <CharacterRig unseen characterId={post.character} motion={motion} />
    </group>
  );
}

/** The cab is at the nose: the driver stands a step back from it, facing the way the tram runs. */
const CAB_BACK = 1.25;
const FAR = 1e5;

function Driver({
  posesRef,
}: {
  readonly posesRef: { readonly current: readonly CoastTramPose[] };
}): React.JSX.Element {
  const motion = useRef<Motion>(blank(FAR, FAR, 0));
  const group = useRef<Group>(null);
  useFrame(() => {
    const pose = posesRef.current.find((p) => p.phase !== 'away');
    const m = motion.current;
    if (group.current !== null) group.current.visible = pose !== undefined;
    if (pose === undefined) {
      m.x = FAR;
      m.z = FAR;
      return;
    }
    m.x = pose.frontX - pose.heading * CAB_BACK;
    m.z = COAST_LAYOUT.trackZ;
    m.facing = (pose.heading * Math.PI) / 2;
    m.clip = pose.speed === 0 && pose.doors > 0 ? 'look-around' : null;
  }, -2);
  return (
    <group ref={group} position-y={COAST_LAYOUT.railTop + 1.0}>
      <CharacterRig unseen characterId="meterreader" motion={motion} />
    </group>
  );
}

export function BeachStaff({
  posesRef,
}: {
  readonly posesRef: { readonly current: readonly CoastTramPose[] };
}): React.JSX.Element {
  return (
    <Suspense fallback={null}>
      {POSTS.map((post) => (
        <Worker key={post.id} post={post} />
      ))}
      <Driver posesRef={posesRef} />
    </Suspense>
  );
}
