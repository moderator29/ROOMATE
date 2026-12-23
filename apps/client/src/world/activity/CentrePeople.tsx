/**
 * The people in the sports centre: gym-goers working round the stations,
 * swimmers in the lanes, the desk attendant, the lifeguard on the high
 * chair, somebody drying off on a poolside bench, and an instructor walking
 * the gym floor.
 *
 * Every one is the cast on the cast's own rig. A gym-goer is a `GoerState`
 * stepped each frame through the sim's station machine; its pose is drawn
 * through the rig's motion, onto the same rest frames a chair in the flat
 * uses. Until Lane 3's gym clips land, the loop plays the rig's stand-in
 * named in `STATIONS` (a run held in place on a treadmill, a seated hold on
 * a bike, lying on the bench).
 */

import { useEffect, useMemo, useRef } from 'react';
import { ModelBoundary } from '../../scene/ModelBoundary.tsx';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import {
  type ActivityDef,
  type CharacterId,
  type StandInAnchor,
  type StandInLayout,
} from '@roomate/content';
import { aisleRoute, alongRoute, restFrame, routeLength } from '@roomate/sim';
import { watchSitter } from '../../scene/camera/sitters.ts';
import { CharacterRig, type Motion } from '../../scene/CharacterRig.tsx';
import { createGoer, goerPose, stepGoer, type GoerState, type GoerWorld } from './gymGoer.ts';

/** One gym-goer: who, and how far into their round they start. */
export interface GoerCast {
  readonly characterId: CharacterId;
  readonly offsetSeconds: number;
}

/**
 * Where each goer first stands: spread along the aisles a few metres apart,
 * so nobody arrives in a clump and somebody waiting for a station waits in
 * their own space.
 */
function startSpot(layout: StandInLayout, index: number): { x: number; z: number } {
  const aisle = layout.aisles[index % layout.aisles.length] ?? 0;
  return { x: -16 + Math.floor(index / layout.aisles.length) * 4.5, z: aisle };
}

function GymGoer({
  world,
  cast,
  index,
}: {
  readonly world: GoerWorld;
  readonly cast: GoerCast;
  readonly index: number;
}): React.JSX.Element {
  const holder = useRef<Group>(null);
  const state = useRef<GoerState>(
    createGoer(world, startSpot(world.layout, index), cast.offsetSeconds),
  );
  const motion = useRef<Motion>({ x: 0, z: 0, facing: 0, speed: 0, action: null, rest: null });

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    state.current = stepGoer(world, state.current, dt);
    const pose = goerPose(world, state.current);
    const m = motion.current;
    m.x = pose.x;
    m.z = pose.z;
    m.facing = pose.facing;
    m.speed = pose.speed;
    m.action = pose.action;
    m.rest = pose.rest === null ? null : restFrame(pose.rest);
    if (holder.current !== null) holder.current.position.y = pose.y;
  });
  useEffect(() => watchSitter(motion), []);

  return (
    <group ref={holder}>
      <CharacterRig characterId={cast.characterId} motion={motion} />
    </group>
  );
}

/** Somebody settled on an anchor's seat for good: the lifeguard, a bather on a bench. */
function Seated({
  anchor,
  characterId,
}: {
  readonly anchor: StandInAnchor;
  readonly characterId: CharacterId;
}): React.JSX.Element | null {
  const motion = useMemo<{ current: Motion } | null>(() => {
    if (anchor.rest === null) return null;
    const frame = restFrame({
      ...anchor.rest,
      x: anchor.use.x,
      z: anchor.use.z,
      facing: anchor.use.facing,
    });
    return {
      current: {
        x: anchor.use.x,
        z: anchor.use.z,
        facing: frame.facing,
        speed: 0,
        action: anchor.rest.pose,
        rest: frame,
      },
    };
  }, [anchor]);
  useEffect(() => (motion === null ? undefined : watchSitter(motion)), [motion]);
  if (motion === null) return null;
  return <CharacterRig characterId={characterId} motion={motion} />;
}

/** Somebody at a standing post, using it: the desk attendant at the till. */
function AtPost({
  anchor,
  characterId,
}: {
  readonly anchor: StandInAnchor;
  readonly characterId: CharacterId;
}): React.JSX.Element {
  const motion = useRef<Motion>({
    x: anchor.use.x,
    z: anchor.use.z,
    facing: (anchor.use.facing * Math.PI) / 180,
    speed: 0,
    action: 'stand-use',
  });
  return <CharacterRig characterId={characterId} motion={motion} />;
}

/** How far below the waterline a wading swimmer's feet are, metres: water to the shoulders. */
const SWIM_DEPTH = 0.78;

/**
 * Somebody doing lengths of the lane, in the water to the shoulders.
 *
 * The swim clips (`front-crawl`, `push-off-wall`, `tread-water`) are on Lane
 * 3's list. Until they land, and because the rig's lying pose still stands
 * up (Lane 3's sleep fix), the stand-in is the honest one: wading the lane
 * with the walk clip under the water, turning at each wall, so only head and
 * shoulders show, the way a pool reads from the deck.
 */
function Swimmer({
  layout,
  anchor,
  characterId,
  offset,
}: {
  readonly layout: StandInLayout;
  readonly anchor: StandInAnchor;
  readonly characterId: CharacterId;
  readonly offset: number;
}): React.JSX.Element {
  const clock = useRef(offset);
  const { pool } = layout;
  const from = pool.minX + 0.8;
  const length = pool.maxX - pool.minX - 1.6;
  const pace = 0.55;
  const motion = useRef<Motion>({
    x: from,
    z: anchor.use.z,
    facing: Math.PI / 2,
    speed: pace,
    action: null,
  });
  useFrame((_, delta) => {
    clock.current += Math.min(delta, 0.1);
    const lap = (clock.current * pace) % (length * 2);
    const out = lap < length;
    const m = motion.current;
    m.x = from + (out ? lap : length * 2 - lap);
    m.z = anchor.use.z;
    m.facing = out ? Math.PI / 2 : -Math.PI / 2;
    m.speed = pace;
  });
  /* Shoulder-deep: the body's origin sits this far under the water. */
  const depth = pool.waterline - SWIM_DEPTH;
  return (
    <group position={[0, depth, 0]}>
      <CharacterRig characterId={characterId} motion={motion} />
    </group>
  );
}

/** An instructor walking a loop of the gym floor's aisles. */
function Instructor({
  layout,
  characterId,
}: {
  readonly layout: StandInLayout;
  readonly characterId: CharacterId;
}): React.JSX.Element {
  const loop = useMemo(() => {
    const [front, back] = [layout.aisles[0] ?? 0, layout.aisles[1] ?? 0];
    const outward = aisleRoute(
      layout.aisles,
      layout.spineX,
      { x: -16.5, z: front },
      { x: -16.5, z: back },
    );
    const home = aisleRoute(
      layout.aisles,
      layout.spineX,
      { x: -16.5, z: back },
      { x: -16.5, z: front },
    );
    return [...outward, ...home.slice(1)];
  }, [layout]);
  const total = useMemo(() => routeLength(loop), [loop]);
  const clock = useRef(0);
  const motion = useRef<Motion>({ x: -16.5, z: 0, facing: 0, speed: 0.9, action: null });
  useFrame((_, delta) => {
    clock.current += Math.min(delta, 0.1);
    const at = alongRoute(loop, (clock.current * 0.9) % total);
    const m = motion.current;
    m.x = at.x;
    m.z = at.z;
    m.facing = at.facing;
    m.speed = 0.9;
  });
  return <CharacterRig characterId={characterId} motion={motion} />;
}

export interface CentrePeopleProps {
  readonly layout: StandInLayout;
  readonly gym: ActivityDef;
  readonly goers: readonly GoerCast[];
  readonly beatSeconds: number;
}

/** Who stands where is fixed for the stand-in; Lane 22's routines replace the staff. */
const STAFF = {
  desk: 'shopkeeper',
  lifeguard: 'caretaker',
  instructor: 'boss',
} as const satisfies Readonly<Record<string, CharacterId>>;

const SWIMMERS: readonly {
  readonly lane: string;
  readonly who: CharacterId;
  readonly offset: number;
}[] = [
  { lane: 'pool-lane-2', who: 'musician', offset: 0 },
  { lane: 'pool-lane-4', who: 'cook', offset: 9 },
  { lane: 'pool-lane-5', who: 'server', offset: 4 },
];

export function CentrePeople({
  layout,
  gym,
  goers,
  beatSeconds,
}: CentrePeopleProps): React.JSX.Element {
  const world = useMemo<GoerWorld>(
    () => ({ activity: gym, layout, taken: new Set<string>(), beatSeconds }),
    [gym, layout, beatSeconds],
  );
  const find = (id: string): StandInAnchor | undefined => layout.anchors.find((a) => a.id === id);
  const desk = find('reception-desk-1');
  const chair = find('lifeguard-chair-1');
  const bench = find('poolside-bench-1');
  return (
    <ModelBoundary name="centre people">
      {goers.map((cast, index) => (
        <GymGoer key={cast.characterId} world={world} cast={cast} index={index} />
      ))}
      {desk !== undefined ? <AtPost anchor={desk} characterId={STAFF.desk} /> : null}
      {chair !== undefined ? <Seated anchor={chair} characterId={STAFF.lifeguard} /> : null}
      {bench !== undefined ? <Seated anchor={bench} characterId="banker" /> : null}
      <Instructor layout={layout} characterId={STAFF.instructor} />
      {SWIMMERS.map((s) => {
        const lane = find(s.lane);
        return lane === undefined ? null : (
          <Swimmer
            key={s.lane}
            layout={layout}
            anchor={lane}
            characterId={s.who}
            offset={s.offset}
          />
        );
      })}
    </ModelBoundary>
  );
}
