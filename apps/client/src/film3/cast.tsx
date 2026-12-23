/**
 * The film's actors: real raccoons on the game's own rig (`CharacterRig`),
 * driven by plain functions of the film clock, so every frame is the same
 * every render. A set keeps a `Motion` per actor and, each frame, its
 * blocking writes where the actor is and what he is doing.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { ModelBoundary } from '../scene/ModelBoundary.tsx';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import {
  REST,
  TAKE_OFF_LINES,
  headRoom,
  takeOffSetAt,
  takeOffLineSeconds,
  type CharacterClip,
  type CharacterId,
  type Expression,
} from '@roomate/content';
import { keepApart, stepAside } from '@roomate/sim';
import { CharacterRig } from '../scene/CharacterRig.tsx';
import { CharacterSunburn } from '../scene/lighting/characterEnv.ts';
import { levelAt, voiceTakeLips, type VoiceEnvelope } from '../scene/face/lipFlap.ts';
import type { Motion } from '../scene/motion.ts';
import { atFilmSeconds, filmSeconds } from './clock.ts';
import { pendingStarted } from './loading.ts';

/* ---------------------------------------------------------------- voices */

let lips: ReadonlyMap<string, VoiceEnvelope> | null = null;

/** Loads the takes' mouth envelopes once; the render waits for them. */
function useLips(): void {
  useEffect(() => {
    if (lips !== null) return;
    const done = pendingStarted();
    let live = true;
    voiceTakeLips()
      .then((loaded) => {
        lips = loaded;
      })
      .catch(() => {
        /* No envelopes: the mouths stay shut, the film still plays. */
      })
      .finally(() => {
        if (live) done();
      });
    return () => {
      live = false;
      done();
    };
  }, []);
}

/**
 * How open a raccoon's mouth is at film second `t`: the loudness of his
 * recorded take, placed where the script places the line, so the mouth
 * moves with the voice in the mix (`tools/film3/sound.ts`).
 */
export function voiceLevel(who: CharacterId, t: number): number {
  const line = TAKE_OFF_LINES.find(
    (l) => l.who === who && t >= l.at && t < l.at + takeOffLineSeconds(l),
  );
  if (line === undefined) return 0;
  const envelope = lips?.get(line.id);
  return envelope === undefined ? 0 : levelAt(envelope, t - line.at);
}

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

/**
 * Seats an actor: his backside on a surface `surfaceY` high, facing `facing`,
 * its front edge `front` metres ahead of the spot.
 */
export function sit(
  m: Motion,
  x: number,
  surfaceY: number,
  z: number,
  facing: number,
  front: number = REST.seat.frontM,
): void {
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
    front,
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

/** What a set hands `<Actors>` to say who is on it and where they are. */
export interface Blocked<K extends string> {
  readonly cast: Cast<K>;
  readonly who: Readonly<Record<K, CharacterId>>;
  /** Runs each frame before the rigs read their motion. */
  readonly direct: () => void;
  /** Whether an actor is on stage at film second `t`; absent, always. */
  readonly present?: (k: K, t: number) => boolean;
  /** Whether there is floor to stand on at a spot; absent, everywhere. */
  readonly floor?: (x: number, z: number) => boolean;
}

/**
 * Puts a cast where its set has them at a film second, each a step out of
 * the others' way so nobody is inside anybody (`keepApart`). The set's own
 * blocking is run through once, off the clock, to know who steps aside.
 */
export function castPlacer<K extends string>(
  { cast, who, direct, present, floor }: Blocked<K>,
  from: number,
  to: number,
): (t: number) => void {
  const keys = Object.keys(cast) as K[];
  const plan = keepApart(
    from,
    to,
    (t) =>
      atFilmSeconds(t, () => {
        direct();
        return keys
          .filter((k) => present?.(k, t) !== false)
          .map((k) => {
            const { x, z, facing, clip, action, rest } = cast[k];
            const seat = rest ?? null;
            const head = headRoom(who[k], clip ?? action, seat !== null);
            if (seat === null) return { id: k, x, z, facing, head, held: false };
            const { origin, facing: faces } = seat;
            return { id: k, x: origin.x, z: origin.z, facing: faces, head, held: true };
          });
      }),
    floor,
  );
  const stepped = new Map<K, { readonly x: number; readonly z: number }>();
  return (t) => {
    /* Back on their marks first: a set may leave an actor where he was. */
    for (const [k, aside] of stepped) {
      cast[k].x -= aside.x;
      cast[k].z -= aside.z;
    }
    direct();
    for (const k of keys) {
      const aside = stepAside(plan, k, t);
      stepped.set(k, aside);
      cast[k].x += aside.x;
      cast[k].z += aside.z;
    }
  };
}

interface ActorsProps<K extends string> extends Blocked<K> {
  /** Leaves some actors out, by key. */
  readonly hidden?: readonly K[];
  /** How far above the set's floor an actor stands, metres (sand, a tram floor). */
  readonly lift?: (k: K, t: number) => number;
  /** How open an actor's mouth is at film second `t`, where it is not this film's own script. */
  readonly talk?: (k: K, t: number) => number;
  /** Each actor's sunburn, 0 to 1, at film second `t`. */
  readonly burn?: (k: K, t: number) => number;
}

/** The rigs of a set's cast, and the blocking that drives them each frame. */
export function Actors<K extends string>({
  cast,
  who,
  direct,
  hidden = [],
  present,
  floor,
  lift,
  talk,
  burn,
}: ActorsProps<K>): React.JSX.Element {
  const groups = useMemo(() => new Map<K, Group>(), []);
  useLips();
  /* A set's blocking is the same function of the film's clock at every render, so it is read once. */
  const blocked = useRef({
    cast,
    who,
    direct,
    ...(present === undefined ? {} : { present }),
    ...(floor === undefined ? {} : { floor }),
  });
  const place = useMemo(() => {
    const { from, to } = takeOffSetAt(filmSeconds());
    return castPlacer(blocked.current, from, to);
  }, []);
  useFrame(() => {
    const t = filmSeconds();
    place(t);
    for (const k of Object.keys(cast) as K[]) {
      cast[k].talk = talk?.(k, t) ?? voiceLevel(who[k], t);
      const g = groups.get(k);
      if (g !== undefined && present !== undefined) g.visible = present(k, t);
      if (g !== undefined && lift !== undefined) g.position.y = lift(k, t);
    }
  }, -2);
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
          <group
            key={k}
            ref={(g) => {
              if (g === null) groups.delete(k);
              else groups.set(k, g);
            }}
          >
            {burn === undefined ? (
              <CharacterRig characterId={who[k]} motion={refs[k]} framed />
            ) : (
              <Burnt actor={k} burn={burn}>
                <CharacterRig characterId={who[k]} motion={refs[k]} framed />
              </Burnt>
            )}
          </group>
        ))}
    </ModelBoundary>
  );
}

/**
 * An actor's sunburn, as the game draws it (`CharacterSunburn`): the rig
 * re-tints his own materials when it changes, so it is stepped in quarters.
 */
function Burnt<K extends string>({
  actor,
  burn,
  children,
}: {
  readonly actor: K;
  readonly burn: (k: K, t: number) => number;
  readonly children: React.ReactNode;
}): React.JSX.Element {
  const [value, setValue] = useState(() => Math.round(burn(actor, filmSeconds()) * 4) / 4);
  useFrame(() => {
    const next = Math.round(burn(actor, filmSeconds()) * 4) / 4;
    if (next !== value) setValue(next);
  }, -3);
  return <CharacterSunburn value={value}>{children}</CharacterSunburn>;
}
