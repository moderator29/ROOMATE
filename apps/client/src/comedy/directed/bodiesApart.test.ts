/**
 * No two raccoons in the same place, in anything we direct.
 *
 * `hasElbowRoom` keeps the household apart, but a directed scene puts its
 * raccoons on hand-typed marks and asks nobody. Three stages do it: the
 * flat's scenes (`stager.ts`), the scripted beats (`gate/blocking.ts`) and
 * film 3's sets (`film3/cast.tsx`). This plays every one of them through
 * and measures the bodies as they are drawn, in the clips they are playing.
 */

import type * as React from 'react';
import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { Line3, Vector3 } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  CHARACTERS,
  CULPRIT_CHOICES,
  FILM_1,
  FLAT_3B,
  FLAT_3C,
  GATE_SCENE,
  KITCHEN_3AM,
  MEET_FLAT,
  MEET_SLOT_TAKES,
  NUMBER_14_THIRD,
  PITCH2_SHOTS,
  STREET_SCENE,
  TAKE_OFF_FPS,
  TAKE_OFF_SETS,
  TERN_HOUSE_12A,
  TERN_LANDING_12,
  TERN_LOBBY,
  kitchen3amPlay,
  streetScenePassing,
  type CharacterId,
  type DirectedScene,
  type InteriorDef,
  type TakeInterior,
} from '@roomate/content';
import { layBeats, restFrameFor, scriptScene, stageFloor } from '@roomate/sim';
import { BodyRooms, overlap, type Placed, type Room } from '../../scene/clips/bodyRoom.testkit.ts';
import { castPlacer, type Blocked } from '../../film3/cast.tsx';
import { buildShots, lensAt, type Shot } from '../../film3/ShotCamera.tsx';
import { setFilmFrame } from '../../film3/clock.ts';
import { blockScene, poseAt } from '../gate/blocking.ts';
import { stageCast } from './stager.ts';

/* A film 3 set is asked for its cast and its blocking without being drawn. */
vi.mock('react', async (load) => ({
  ...(await load<typeof React>()),
  useMemo: (make: () => unknown) => make(),
  useRef: (first: unknown) => ({ current: first }),
  useCallback: (f: unknown) => f,
  useEffect: () => undefined,
}));

/** How often a scene is looked at, seconds. */
const EVERY = 0.2;
/** Fur may touch fur: this much of one body inside another is a brush, not a clash, metres. */
const BRUSH_M = 0.03;

const rooms = new BodyRooms();

beforeAll(async () => {
  await rooms.load(CHARACTERS.map((c) => c.id));
}, 120_000);

/** Half a trunk against a table's edge: nearer than this and he is in it, metres. */
const EDGE_M = 0.15;

type Floor = (x: number, z: number) => boolean;

/** Who is on his feet inside a piece of furniture or a wall, each told once, the first time. */
function inFurniture(here: readonly Placed[], t: number, floor: Floor): [string, string][] {
  return here
    .filter((who) => who.rest === null && (who.lift ?? 0) < 0.1)
    .filter(({ x, z }) => !floor(x, z))
    .map(({ id, x, z }) => [
      id,
      `${id} stands in the furniture at ${x.toFixed(2)}, ${z.toFixed(2)}, ${t.toFixed(1)} s`,
    ]);
}

/** Every clash in a run, each pair told once at its worst, and anybody stood in the furniture. */
function clashes(
  seconds: number,
  from: number,
  at: (t: number) => readonly Placed[],
  room: InteriorDef | null = null,
): string[] {
  const worst = new Map<string, { depth: number; said: string }>();
  const floor = room === null ? null : stageFloor(room, EDGE_M);
  const stuck = new Map<string, string>();
  for (let t = from; t <= seconds; t += EVERY) {
    if (floor !== null) {
      for (const [id, said] of inFurniture(at(t), t, floor)) {
        if (!stuck.has(id)) stuck.set(id, said);
      }
    }
    const here = at(t).map((who): Room | null => rooms.at(who, t));
    here.forEach((a, i) => {
      for (const b of here.slice(i + 1)) {
        if (a === null || b === null) continue;
        const { depth, what } = overlap(a, b);
        const pair = `${a.id} and ${b.id}`;
        if (depth <= BRUSH_M || depth <= (worst.get(pair)?.depth ?? 0)) continue;
        const cm = Math.round(depth * 100);
        worst.set(pair, {
          depth,
          said: `${pair}: ${what} by ${String(cm)} cm at ${t.toFixed(1)} s`,
        });
      }
    });
  }
  return [...[...worst.values()].map((w) => w.said), ...stuck.values()];
}

const INTERIORS: Readonly<Record<Exclude<TakeInterior, 'market-row'>, InteriorDef>> = {
  'flat-3b': FLAT_3B,
  'number-14-third': NUMBER_14_THIRD,
  'flat-3c': FLAT_3C,
  'tern-lobby': TERN_LOBBY,
  'tern-landing-12': TERN_LANDING_12,
  'tern-12a': TERN_HOUSE_12A,
};

function directed(scene: DirectedScene, interior: InteriorDef | null): string[] {
  const room =
    interior === null
      ? null
      : {
          ...interior,
          objects: [
            ...interior.objects.filter((o) => !scene.struck.includes(o.id)),
            ...scene.dressing,
          ],
        };
  const staged = stageCast(scene, room);
  return clashes(
    scene.seconds,
    0,
    (t) =>
      scene.cast.flatMap(({ id }): Placed[] => {
        const s = staged.state(id, t);
        if (s === undefined) return [];
        const seat = room?.objects.find((o) => o.id === s.rest);
        const rest = seat === undefined ? null : (restFrameFor(seat, s.restPose, s.seat) ?? null);
        return [
          { id, x: s.x, z: s.z, facing: s.facing, speed: s.speed, clip: s.clip ?? s.action, rest },
        ];
      }),
    room,
  );
}

const CASTS: readonly (readonly [CharacterId, CharacterId, CharacterId])[] = [
  ['boss', 'gymbro', 'billpayer'],
  ['freeloader', 'boss', 'nightowl'],
  ['nightowl', 'bosslady', 'boss'],
];

describe('the flat, directed', () => {
  const scenes: [string, DirectedScene, InteriorDef | null][] = [
    ['kitchen, 3am', KITCHEN_3AM, FLAT_3B],
  ];
  for (const reel of FILM_1.reels) {
    if ('scene' in reel) scenes.push([`film 1 ${reel.id}`, reel.scene, FLAT_3B]);
  }
  for (const [thief, owner, third] of CASTS) {
    for (const choice of CULPRIT_CHOICES) {
      for (const landed of [true, false]) {
        const { scene } = kitchen3amPlay({ thief, owner, third }, { choice, landed });
        scenes.push([
          `3am, ${thief} robs ${owner}, ${choice} ${landed ? 'lands' : 'fails'}`,
          scene,
          FLAT_3B,
        ]);
      }
    }
  }
  for (const [id, set] of Object.entries(MEET_FLAT))
    scenes.push([`meet ${id}`, set.scene, FLAT_3B]);
  for (const [id, take] of Object.entries(MEET_SLOT_TAKES)) {
    const inside = take.interior === 'market-row' ? null : INTERIORS[take.interior];
    scenes.push([`take ${id}`, take.scene, inside]);
  }
  it.each(scenes)(
    '%s',
    (_name, scene, interior) => {
      expect(directed(scene, interior)).toEqual([]);
    },
    60_000,
  );
});

const lastOf = <T>(all: readonly T[], is: (one: T) => boolean): T | undefined =>
  all.filter(is).at(-1);

describe('the scripted beats', () => {
  type Script =
    typeof GATE_SCENE | typeof STREET_SCENE | NonNullable<(typeof PITCH2_SHOTS)[number]['scene']>;
  const scripts: [string, Script, (typeof PITCH2_SHOTS)[number] | null][] = [
    ['gate', GATE_SCENE, null],
    ['street', STREET_SCENE, null],
    ['the street in the game', streetScenePassing('boss'), null],
    /* The player can be any of its five, and somebody else then takes that part. */
    ...(['techbro', 'student', 'banker', 'influencer', 'musician'] as const).map(
      (player): [string, Script, null] => [
        `the street in the game, played as the ${player}`,
        streetScenePassing(player),
        null,
      ],
    ),
  ];
  for (const shot of PITCH2_SHOTS) {
    if (shot.scene !== undefined) scripts.push([`film 2 ${shot.id}`, shot.scene, shot]);
  }
  it.each(scripts)('%s', (_name, script, shot) => {
    const laid =
      'beats' in script
        ? layBeats(script.beats, { cast: script.roles, level: 0 })
        : scriptScene(script);
    const flat = script === GATE_SCENE ? FLAT_3B : null;
    const slide = 'ice' in script ? script.ice.slideM : undefined;
    const blocking = blockScene(laid.directions, script, flat, laid.endMs, slide);
    const lead = shot?.scene?.fromS ?? 0;
    const seconds = shot?.seconds ?? laid.endMs / 1000;
    expect(
      clashes(
        seconds,
        0,
        (t) =>
          poseAt(blocking, Math.min(laid.endMs, Math.max(0, (t - lead) * 1000)))
            .actors.filter((a) => a.onStage)
            .flatMap((a): Placed[] => {
              const own = (shot?.acting ?? []).filter(
                (x) => x.who === a.character && t >= x.fromS && t < x.toS,
              );
              if (own.some((x) => x.hidden === true)) return [];
              const at = lastOf(own, (x) => x.at !== undefined)?.at;
              const clip = lastOf(own, (x) => x.clip !== undefined)?.clip ?? a.clip;
              return [
                {
                  id: a.character,
                  x: at?.x ?? a.x,
                  z: at?.z ?? a.z,
                  facing: at === undefined ? a.facing : (at.facingDeg * Math.PI) / 180,
                  speed: at === undefined ? a.speed : 0,
                  clip,
                  rest: null,
                  pitch: a.pitch,
                  lift: lastOf(own, (x) => x.lift !== undefined)?.lift ?? 0,
                },
              ];
            }),
        script === GATE_SCENE ? FLAT_3B : null,
      ),
    ).toEqual([]);
  });
});

/* ---------------------------------------------------------------- film 3 */

interface CastProps extends Blocked<string> {
  readonly lift?: (k: string, t: number) => number;
}

const isElement = (node: ReactNode): node is ReactElement<Record<string, unknown>> =>
  isValidElement(node);

/** The first thing a set would draw that `is` one, looked for from the outside in. */
function findIn(
  node: ReactNode,
  is: (one: ReactElement<Record<string, unknown>>) => boolean,
): Record<string, unknown> | null {
  if (Array.isArray(node)) {
    for (const one of node as ReactNode[]) {
      const found = findIn(one, is);
      if (found !== null) return found;
    }
    return null;
  }
  if (!isElement(node)) return null;
  return is(node) ? node.props : findIn(node.props['children'] as ReactNode, is);
}

/** The `<Actors>` of a set. */
const actorsIn = (node: ReactNode): CastProps | null =>
  findIn(
    node,
    ({ type }) => typeof type === 'function' && type.name === 'Actors',
  ) as CastProps | null;

interface Lens {
  readonly shots: readonly Shot[];
  /** The car a `rel` shot rides in, which is also what the cast sits in. */
  readonly anchor?: unknown;
}

const lensIn = (node: ReactNode): Lens | null =>
  findIn(node, ({ props }) => Array.isArray(props['shots'])) as Lens | null;

/** The lens is at least this far off anybody's skin, metres: nearer, the shot is his fur. */
const LENS_CLEAR_M = 0.1;

/** Everybody a set's camera is on top of, each told once, at the nearest. */
function lensInBodies(
  { shots, anchor }: Lens,
  from: number,
  to: number,
  at: (t: number) => readonly Placed[],
): string[] {
  const built = buildShots(shots);
  const [lens, look, near] = [new Vector3(), new Vector3(), new Vector3()];
  const worst = new Map<string, { gap: number; said: string }>();
  for (let t = from; t < to; t += EVERY) {
    const shot = lensAt(built, t, lens, look);
    /* A cast in a car is placed in the car: only a lens that rides with them can be measured. */
    if (shot === null || (anchor !== undefined && shot.rel !== true)) continue;
    for (const who of at(t)) {
      const room = rooms.at(who, t);
      if (room === null) continue;
      new Line3(room.from, room.to).closestPointToPoint(lens, true, near);
      const gap = Math.min(
        lens.distanceTo(room.head.at) - room.head.r,
        lens.distanceTo(near) - room.trunkR,
      );
      if (gap >= LENS_CLEAR_M || gap >= (worst.get(who.id)?.gap ?? Infinity)) continue;
      const cm = String(Math.round(gap * 100));
      worst.set(who.id, { gap, said: `the lens is ${cm} cm off ${who.id} at ${t.toFixed(1)} s` });
    }
  }
  return [...worst.values()].map((w) => w.said);
}

const SETS: Readonly<Record<string, () => Promise<() => ReactNode>>> = {
  motto: () => import('../../film3/sets/FlatSet.tsx').then((m) => m.FlatSet),
  flat: () => import('../../film3/sets/FlatSet.tsx').then((m) => m.FlatSet),
  kerb: () => import('../../film3/sets/KerbSet.tsx').then((m) => m.KerbSet),
  drive: () => import('../../film3/sets/DriveSet.tsx').then((m) => m.DriveSet),
  terminal: () => import('../../film3/sets/TerminalSet.tsx').then((m) => m.TerminalSet),
  cabin: () => import('../../film3/sets/CabinSet.tsx').then((m) => m.CabinSet),
  coast: () => import('../../film3/sets/CoastSet.tsx').then((m) => m.CoastSet),
  homeward: () => import('../../film3/sets/CabinSet.tsx').then((m) => m.HomewardSet),
  snow: () => import('../../film3/sets/SnowSet.tsx').then((m) => m.SnowSet),
};

describe('film 3, set by set', () => {
  it.each(Object.keys(SETS))(
    '%s',
    async (id) => {
      const span = TAKE_OFF_SETS.find((s) => s.id === id);
      const load = SETS[id];
      if (span === undefined || load === undefined) throw new Error(`no set ${id}`);
      const Set = await load();
      let drawn = Set();
      /* The cabin is one set, told which way it flies. */
      if (isElement(drawn) && typeof drawn.type === 'function' && actorsIn(drawn) === null) {
        drawn = (drawn.type as (props: unknown) => ReactNode)(drawn.props);
      }
      const props = actorsIn(drawn);
      if (props === null) throw new Error(`no actors in ${id}`);
      const { cast, who, present, lift } = props;
      const place = castPlacer(props, span.from, span.to);
      const at = (t: number): Placed[] => {
        setFilmFrame(Math.round(t * TAKE_OFF_FPS));
        place(t);
        return Object.entries(cast).flatMap(([k, m]): Placed[] => {
          const as = who[k];
          if (as === undefined || present?.(k, t) === false) return [];
          const { x, z, facing, speed } = m;
          const clip = m.clip ?? (m.rest === null ? m.action : null) ?? null;
          return [
            { id: as, x, z, facing, speed, clip, rest: m.rest ?? null, lift: lift?.(k, t) ?? 0 },
          ];
        });
      };
      const room = id === 'motto' || id === 'flat' ? FLAT_3B : null;
      expect(clashes(span.to - 0.05, span.from, at, room)).toEqual([]);
      const lens = lensIn(drawn);
      if (lens === null) throw new Error(`no camera on ${id}`);
      expect(lensInBodies(lens, span.from, span.to, at)).toEqual([]);
    },
    60_000,
  );
});
