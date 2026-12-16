/**
 * The film's actors: real raccoons on the game's own rig (`CharacterRig`),
 * driven by plain functions of the film clock, so every frame is the same
 * every render. A set keeps a `Motion` per actor and, each frame, its
 * blocking writes where the actor is and what he is doing.
 */

import { useMemo } from 'react';
import { ModelBoundary } from '../scene/ModelBoundary.tsx';
import { useFrame } from '@react-three/fiber';
import { REST, type CharacterClip, type CharacterId, type Expression } from '@roomate/content';
import { CharacterRig } from '../scene/CharacterRig.tsx';
import type { Motion } from '../scene/motion.ts';

export type Cast<K extends string> = Record<K, Motion>;

export function motionAt(x: number, z: number, facing = 0): Motion {
  return { x, z, facing, speed: 0, action: null, rest: null, clip: null, expression: null };
}

/** Stands an actor at a spot, still. */
export function stand(m: Motion, x: number, z: number, facing: number): void {
  m.x = x;
  m.z = z;
  m.facing = facing;
  m.speed = 0;
  m.action = null;
  m.rest = null;
}

/** Plays a clip and a face. */
export function act(m: Motion, clip: CharacterClip | null, expression: Expression | null): void {
  m.clip = clip;
  m.expression = expression;
}

/**
 * Walks an actor along a path of points between two moments, at an even
 * pace, facing the way he goes. Before `t0` he waits at the first point and
 * after `t1` he stands at the last, facing `endFacing` if given.
 */
export function walk(
  m: Motion,
  t: number,
  t0: number,
  t1: number,
  path: readonly (readonly [number, number])[],
  endFacing?: number,
): void {
  const lengths: number[] = [];
  let total = 0;
  for (let i = 0; i < path.length - 1; i += 1) {
    const a = path[i];
    const b = path[i + 1];
    const d = a !== undefined && b !== undefined ? Math.hypot(b[0] - a[0], b[1] - a[1]) : 0;
    lengths.push(d);
    total += d;
  }
  const u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
  let along = u * total;
  m.action = null;
  m.rest = null;
  for (let i = 0; i < lengths.length; i += 1) {
    const a = path[i];
    const b = path[i + 1];
    const d = lengths[i] ?? 0;
    if (a === undefined || b === undefined) continue;
    if (along <= d || i === lengths.length - 1) {
      const k = d > 0 ? Math.min(1, along / d) : 1;
      m.x = a[0] + (b[0] - a[0]) * k;
      m.z = a[1] + (b[1] - a[1]) * k;
      const moving = t > t0 && t < t1;
      m.facing =
        moving || endFacing === undefined ? Math.atan2(b[0] - a[0], b[1] - a[1]) : endFacing;
      m.speed = moving ? total / (t1 - t0) : 0;
      return;
    }
    along -= d;
  }
}

/** Seats an actor: his backside on a surface `surfaceY` high, facing `facing`. */
export function sit(m: Motion, x: number, surfaceY: number, z: number, facing: number): void {
  m.x = x;
  m.z = z;
  m.facing = facing;
  m.speed = 0;
  m.action = 'sit';
  m.rest = {
    origin: { x, y: Math.max(0, surfaceY - REST.sitSink), z },
    head: { x, z },
    facing,
    pose: 'sit',
  };
}

/** Lays an actor down with his head at a spot, his body along `facing`. */
export function lie(m: Motion, x: number, surfaceY: number, z: number, facing: number): void {
  const ahead = { x: Math.sin(facing), z: Math.cos(facing) };
  m.x = x + ahead.x * REST.lieLength;
  m.z = z + ahead.z * REST.lieLength;
  m.facing = facing;
  m.speed = 0;
  m.action = 'lie';
  m.rest = {
    origin: { x: m.x, y: surfaceY + REST.lieLift, z: m.z },
    head: { x, z },
    facing,
    pose: 'lie',
  };
}

/** Turns an actor to look at a spot. */
export function faceTo(m: Motion, x: number, z: number): void {
  m.facing = Math.atan2(x - m.x, z - m.z);
}

interface ActorsProps<K extends string> {
  readonly cast: Cast<K>;
  readonly who: Readonly<Record<K, CharacterId>>;
  /** Runs each frame before the rigs read their motion. */
  readonly direct: () => void;
  /** Leaves some actors out, by key. */
  readonly hidden?: readonly K[];
}

/** The rigs of a set's cast, and the blocking that drives them each frame. */
export function Actors<K extends string>({
  cast,
  who,
  direct,
  hidden = [],
}: ActorsProps<K>): React.JSX.Element {
  useFrame(() => direct(), -2);
  const keys = useMemo(() => Object.keys(cast) as K[], [cast]);
  const refs = useMemo(
    () =>
      Object.fromEntries(keys.map((k) => [k, { current: cast[k] }])) as Record<
        K,
        { current: Motion }
      >,
    [cast, keys],
  );
  return (
    <ModelBoundary name="film cast">
      {keys
        .filter((k) => !hidden.includes(k))
        .map((k) => (
          <CharacterRig key={k} characterId={who[k]} motion={refs[k]} />
        ))}
    </ModelBoundary>
  );
}
