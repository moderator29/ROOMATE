/**
 * No two people in one place, near the player.
 *
 * The street is walked by several rules that do not know each other: the
 * townsfolk, the passers-by, the queue at a counter, the terrace. Each kept
 * its own people apart, and where two of them met, or a pair was squeezed
 * against a wall, one body walked through another. This is the last word on
 * all of them: a walker sees who is coming and steps off the line in time,
 * whoever stands is walked round, and two who were put on one spot shuffle
 * apart. Nobody's day changes: only where they are drawn, by under a metre.
 */

import { ELBOW_ROOM as E } from '@roomate/content';
import { outOfBlocks, type CrowdGround, type CrowdPerson } from '@roomate/sim';

interface Spot {
  readonly x: number;
  readonly z: number;
}

interface Aside {
  /** How far off their own way they are now, metres. */
  x: number;
  z: number;
  here: boolean;
}

/** One body this frame, where it is drawn now. */
interface Body {
  readonly at: number;
  readonly aside: Aside | null;
  x: number;
  z: number;
  readonly vx: number;
  readonly vz: number;
  readonly room: number;
  /** Within the player's sight of it: past that he only goes back to his own line. */
  readonly near: boolean;
}

export interface ElbowRoom {
  /** Moves whoever needs it, in place in `people`; the people themselves are left as they were. */
  step(
    people: CrowdPerson[],
    player: Spot,
    /** The roommates playing a scene and anybody else who never gives way. */
    fixed: readonly Spot[],
    dt: number,
  ): void;
}

/** Served, seated or behind a counter: they hold their place, and the rest go round. */
function holds(person: CrowdPerson): boolean {
  return (
    person.activity === 'sitting' ||
    person.seatY !== null ||
    person.id.startsWith('queue:') ||
    person.id.startsWith('keeper-')
  );
}

/** What `a` gives way to `b`: walkers go round whoever stands, and two alike give half each. */
function share(a: Body, b: Body): number {
  if (a.aside === null) return 0;
  if (b.aside === null) return 1;
  const walking = (body: Body): boolean => body.vx !== 0 || body.vz !== 0;
  if (walking(a) === walking(b)) return 0.5;
  return walking(a) ? 1 : 0;
}

/** Moves both as far as it takes to pass each other with room. */
function part(a: Body, b: Body): void {
  const rx = a.x - b.x;
  const rz = a.z - b.z;
  const vx = a.vx - b.vx;
  const vz = a.vz - b.vz;
  const room = Math.max(a.room, b.room);
  const reach = room + Math.hypot(vx, vz) * E.foreseeS;
  if (Math.abs(rx) > reach || Math.abs(rz) > reach) return;
  const speed2 = vx * vx + vz * vz;
  /* When they are nearest, and how near that is. */
  const t = speed2 < 1e-6 ? 0 : Math.min(E.foreseeS, Math.max(0, -(rx * vx + rz * vz) / speed2));
  let cx = rx + vx * t;
  let cz = rz + vz * t;
  let near = Math.hypot(cx, cz);
  if (near >= room) return;
  const short = (room - near) * (1 - (0.5 * t) / E.foreseeS);
  if (near < 0.02) {
    /* Dead on: each keeps to their own right; side by side on one spot, along the world. */
    const speed = Math.sqrt(speed2);
    cx = speed < 1e-3 ? 1 : -vz / speed;
    cz = speed < 1e-3 ? 0 : vx / speed;
    near = 1;
  }
  const nx = cx / near;
  const nz = cz / near;
  const forA = short * share(a, b);
  const forB = short * share(b, a);
  a.x += nx * forA;
  a.z += nz * forA;
  b.x -= nx * forB;
  b.z -= nz * forB;
}

/** Passes over the pairs a frame: parting one pair can close up another. */
const ROUNDS = 3;

export function createElbowRoom(ground: Pick<CrowdGround, 'blocks'>): ElbowRoom {
  const asides = new Map<string, Aside>();
  const bodies: Body[] = [];
  const still = (spot: Spot, room: number): Body => ({
    at: -1,
    aside: null,
    x: spot.x,
    z: spot.z,
    vx: 0,
    vz: 0,
    room,
    near: true,
  });
  return {
    step(people, player, fixed, dt) {
      for (const aside of asides.values()) aside.here = false;
      const back = Math.exp(-dt / E.backS);
      bodies.length = 0;
      bodies.push(still(player, E.playerM));
      for (const spot of fixed) bodies.push(still(spot, E.apartM));
      people.forEach((person, at) => {
        const near = Math.hypot(person.x - player.x, person.z - player.z) <= E.withinM;
        if (holds(person)) {
          if (near) bodies.push(still(person, E.apartM));
          return;
        }
        /* Out past the edge nobody new is moved, but whoever is off his line walks back to it. */
        if (!near && !asides.has(person.id)) return;
        let aside = asides.get(person.id);
        if (aside === undefined) {
          aside = { x: 0, z: 0, here: true };
          asides.set(person.id, aside);
        }
        aside.here = true;
        bodies.push({
          at,
          aside,
          /* A little back towards their own way first, so whoever is not in it closes up again. */
          x: person.x + aside.x * back,
          z: person.z + aside.z * back,
          vx: Math.sin(person.facing) * person.speed,
          vz: Math.cos(person.facing) * person.speed,
          room: E.apartM,
          near,
        });
      });
      for (let round = 0; round < ROUNDS; round += 1)
        bodies.forEach((a, i) => {
          for (let j = i + 1; j < bodies.length; j += 1) {
            const b = bodies[j];
            if (b === undefined || !a.near || !b.near) continue;
            if (a.aside !== null || b.aside !== null) part(a, b);
          }
        });
      for (const body of bodies) {
        const { at, aside } = body;
        const person = people[at];
        if (aside === null || person === undefined) continue;
        const walking = person.speed > 0;
        const most = (walking ? E.stepMps : E.shuffleMps) * dt;
        const toX = body.x - person.x - aside.x;
        const toZ = body.z - person.z - aside.z;
        const far = Math.hypot(toX, toZ);
        const share = far > most ? most / far : 1;
        let x = aside.x + toX * share;
        let z = aside.z + toZ * share;
        const off = Math.hypot(x, z);
        if (off > E.mostM) {
          x *= E.mostM / off;
          z *= E.mostM / off;
        }
        if (off < E.homeM) {
          aside.x = aside.z = 0;
          if (!body.near) asides.delete(person.id);
          continue;
        }
        const out = outOfBlocks(ground.blocks, person.x + x, person.z + z);
        const went =
          dt > 0 ? Math.hypot(out.x - person.x - aside.x, out.z - person.z - aside.z) / dt : 0;
        aside.x = out.x - person.x;
        aside.z = out.z - person.z;
        people[at] = {
          ...person,
          x: out.x,
          z: out.z,
          speed: walking ? person.speed : went > E.stillMps ? went : 0,
        };
      }
      for (const [id, aside] of asides) if (!aside.here) asides.delete(id);
    },
  };
}
