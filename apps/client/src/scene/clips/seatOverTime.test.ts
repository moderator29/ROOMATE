/**
 * Sat down, for as long as the clip lasts.
 *
 * `seatSweep.test.ts` asks every seat and every body once, in the first
 * moment of two clips. The founder's faults were seen in films, where people
 * talk, sip and nod off for seconds: a head through a seat back (17
 * December), a face inside a neighbour. This plays every seated clip through
 * on every shape of seat, and measures his back, his head and his feet
 * against what is drawn, and him against whoever sits beside him.
 */

import { beforeAll, describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import {
  AUTHORED_CLIP_DEFS,
  CHARACTERS,
  INTERIORS,
  REST,
  type InteriorObjectDef,
} from '@roomate/content';
import { restAnchorsFor, restFrameFor, type RestFrame } from '@roomate/sim';
import { seatGeometry, type SeatGeometry } from '../props/seatGeometry.testkit.ts';
import { BodyRooms, overlap } from './bodyRoom.testkit.ts';
import { loadBody, type LoadedBody, type PosedBody } from './posedBody.testkit.ts';

/** What people do in a seat: the game's own seated clips, and the films'. */
const CLIPS = [
  'seated',
  'seated-talk',
  'seated-listen',
  'seated-argue',
  'seated-sip',
  'seated-phone',
  'seated-doze',
] as const;
/** Looks at each clip, spread over its length. */
const LOOKS = 6;
/**
 * How far fur may press into a back, metres. The deepest is the Landlord's
 * 0.12 m into the loose cushions of a deep sofa, at the small of his back;
 * a head or a shoulder through the back is twice that.
 */
const PRESSED_M = 0.125;
/** This near the middle of him is his back and his head, not an elbow on an arm rest. */
const MIDDLE_M = 0.13;
/** Over the cushion by this much it is his back: his backside sinks in, and may. */
const OVER_SEAT_M = 0.14;
/** Two cheeks may meet by this much: hair, and one who nods off onto the next. */
const BRUSH_M = 0.15;
/** Two rowing side by side lean in to do it, and want 0.8 m: nobody rows on a bench this tight. */
const WANTS_ROOM = 'seated-argue';
/** A tail is let off: it has its own test (`tailClear.test.ts`). */
const TAIL = 0.3;

interface Seat {
  readonly name: string;
  readonly object: InteriorObjectDef;
  readonly frame: RestFrame;
}

const CAST = CHARACTERS.flatMap((c) => (c.model === null ? [] : [{ id: c.id, model: c.model }]));

const objects = Object.entries(INTERIORS).flatMap(([place, { objects: things }]) =>
  things.map((object) => ({ name: `${place}/${object.id}`, object })),
);

/** One of each shape of seat. */
function everySeat(): readonly Seat[] {
  const seen = new Map<string, Seat>();
  for (const { name, object } of objects) {
    const frame = restFrameFor(object, 'sit', 0);
    if (frame === undefined) continue;
    const { kind, width, depth, height } = object;
    const key = [kind, width, depth, height, 'kit' in object ? object.kit : ''].join('/');
    if (!seen.has(key)) seen.set(key, { name, object, frame });
  }
  return [...seen.values()];
}

/** The deepest his back or head goes into what is drawn behind him, metres. */
function pressedIn(
  loaded: LoadedBody,
  body: PosedBody,
  { object, frame }: Seat,
  drawn: SeatGeometry,
): number {
  const [fx, fz] = [Math.sin(frame.facing), Math.cos(frame.facing)];
  const lift = object.elevation ?? 0;
  const over = frame.origin.y + REST.sitSink + OVER_SEAT_M;
  let deepest = 0;
  body.points.forEach((p, i) => {
    const aside = (p.x - body.hip.x) * fz - (p.z - body.hip.z) * fx;
    if (p.y < over || Math.abs(aside) > MIDDLE_M || (loaded.tail[i] ?? 0) > TAIL) return;
    let deep = 0;
    while (deep < 0.3 && (drawn.roofAt(p.x + fx * deep, p.z + fz * deep) ?? -1) + lift > p.y) {
      deep += 0.01;
    }
    deepest = Math.max(deepest, deep);
  });
  return deepest;
}

describe('sat down for the whole of a clip', () => {
  const cast = new Map<string, LoadedBody>();
  beforeAll(async () => {
    for (const { id, model } of CAST) cast.set(id, await loadBody(model));
  }, 200_000);

  const played = (visit: (clip: (typeof CLIPS)[number], t: number) => void): void => {
    for (const clip of CLIPS) {
      for (let k = 0; k < LOOKS; k += 1) {
        visit(clip, (AUTHORED_CLIP_DEFS[clip].seconds * k) / LOOKS);
      }
    }
  };

  it('keeps his back and his head out of the seat, and his feet out of the floor', async () => {
    const wrong = new Set<string>();
    for (const seat of everySeat()) {
      const drawn = await seatGeometry(seat.object);
      for (const [id, loaded] of cast) {
        played((clip, t) => {
          const body = loaded.sit(seat.frame, clip, t);
          const deep = pressedIn(loaded, body, seat, drawn);
          if (deep > PRESSED_M) wrong.add(`${seat.name} ${id} ${clip}: ${deep.toFixed(2)} in`);
          const low = Math.min(...body.points.map(({ y }) => y));
          if (low < -0.02) wrong.add(`${seat.name} ${id} ${clip}: ${low.toFixed(3)} under`);
        });
      }
    }
    expect([...wrong]).toEqual([]);
  }, 900_000);

  it('keeps his head out of the head beside him, whoever the two are', async () => {
    let tightest = { apart: Infinity, name: '', frame: null as RestFrame | null };
    for (const { name, object } of objects) {
      const seats = restAnchorsFor(object, 'sit').flatMap(
        (_, index) => restFrameFor(object, 'sit', index) ?? [],
      );
      seats.forEach((a, i) => {
        for (const b of seats.slice(i + 1)) {
          if (Math.cos(a.facing - b.facing) < 0.9) continue;
          const apart = Math.hypot(a.head.x - b.head.x, a.head.z - b.head.z);
          if (apart < tightest.apart) tightest = { apart, name, frame: a };
        }
      });
    }
    const { frame, apart } = tightest;
    if (frame === null) throw new Error('nowhere to sit side by side');
    const rooms = new BodyRooms();
    await rooms.load(CAST.map(({ id }) => id));
    const beside = new Vector3(Math.cos(frame.facing), 0, -Math.sin(frame.facing));
    const wrong = new Set<string>();
    played((clip, t) => {
      if (clip === WANTS_ROOM) return;
      const sat = CAST.flatMap(({ id }) => {
        const { x, z } = frame.head;
        const who = { id, x, z, facing: frame.facing, speed: 0, clip, rest: frame };
        return rooms.at(who, t) ?? [];
      });
      for (const left of sat) {
        for (const right of sat) {
          const moved = (v: Vector3): Vector3 => v.clone().addScaledVector(beside, apart);
          const { depth, what } = overlap(left, {
            ...right,
            head: { ...right.head, at: moved(right.head.at) },
            from: moved(right.from),
            to: moved(right.to),
          });
          if (depth > BRUSH_M)
            wrong.add(`${left.id} by ${right.id}, ${clip}: ${what} ${depth.toFixed(2)}`);
        }
      }
    });
    expect([...wrong], `${tightest.name}, ${apart.toFixed(2)} m apart`).toEqual([]);
  }, 300_000);
});
