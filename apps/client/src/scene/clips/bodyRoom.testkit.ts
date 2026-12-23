/**
 * How much room a posed body takes up, for tests that ask whether two of
 * them are in the same place: the head as a ball and the trunk as a rounded
 * post from the hips to the neck, both measured off the shipped model in
 * the clip it is really playing. Ears, paws, tails and the ends of the fur
 * are left out: a tail may brush a leg, a face may not be inside a face.
 */

import { Vector3 } from 'three';
import { CHARACTERS, clipChain, type CharacterId, type StageClip } from '@roomate/content';
import type { RestFrame } from '@roomate/sim';
import { loadBody, type LoadedBody, type PosedBody } from './posedBody.testkit.ts';

/** A raccoon at one moment, as any stage describes him. */
export interface Placed {
  readonly id: CharacterId;
  readonly x: number;
  readonly z: number;
  /** Radians, 0 is +z. */
  readonly facing: number;
  readonly speed: number;
  readonly clip: string | null;
  readonly rest: RestFrame | null;
  /** The body tipped back about his feet, radians. */
  readonly pitch?: number;
  /** How far his floor is above the set's, metres. */
  readonly lift?: number;
}

interface Ball {
  readonly at: Vector3;
  readonly r: number;
}

export interface Room {
  readonly id: CharacterId;
  readonly head: Ball;
  readonly from: Vector3;
  readonly to: Vector3;
  readonly trunkR: number;
}

/** Half his points are nearer than his skin, half are fur, ears and nose: this share is his face. */
const HEAD_SHARE = 0.6;
/** The same for the trunk, whose far points are his arms. */
const TRUNK_SHARE = 0.5;

function share(values: number[], k: number): number {
  values.sort((a, b) => a - b);
  return values[Math.floor((values.length - 1) * k)] ?? 0;
}

function measure(id: CharacterId, body: PosedBody): Room {
  const joint = (name: string): Vector3 => {
    const m = body.joint(`mixamorig${name}`);
    if (m === undefined) throw new Error(`${id} has no ${name}`);
    return new Vector3().setFromMatrixPosition(m);
  };
  const hips = body.hip.clone();
  const skull = joint('Head');
  const up = skull.clone().sub(hips).normalize();
  const reach = skull.distanceTo(hips);
  const head: Vector3[] = [];
  const trunk: number[] = [];
  const off = new Vector3();
  for (const p of body.points) {
    const along = off.subVectors(p, hips).dot(up);
    const beside = off.addScaledVector(up, -along).length();
    if (along > reach) head.push(p);
    else if (along > reach * 0.1 && along < reach * 0.8 && beside < 0.4) trunk.push(beside);
  }
  const mid = new Vector3(
    share(
      head.map((p) => p.x),
      0.5,
    ),
    share(
      head.map((p) => p.y),
      0.5,
    ),
    share(
      head.map((p) => p.z),
      0.5,
    ),
  );
  return {
    id,
    head: {
      at: mid,
      r: share(
        head.map((p) => p.distanceTo(mid)),
        HEAD_SHARE,
      ),
    },
    from: hips,
    to: skull,
    trunkR: share(trunk, TRUNK_SHARE),
  };
}

const UP = new Vector3(0, 1, 0);
const ASIDE = new Vector3(1, 0, 0);

/** The cast's rooms, posed on demand and remembered. */
export class BodyRooms {
  private readonly bodies = new Map<CharacterId, LoadedBody>();
  private readonly known = new Map<string, Room>();

  async load(ids: Iterable<CharacterId>): Promise<void> {
    for (const id of ids) {
      if (this.bodies.has(id)) continue;
      const model = CHARACTERS.find((c) => c.id === id)?.model ?? null;
      if (model !== null) this.bodies.set(id, await loadBody(model));
    }
  }

  /** His room at a moment, in the stage's own metres. `t` is where he is in his clip, seconds. */
  at(who: Placed, t: number): Room | null {
    const body = this.bodies.get(who.id);
    if (body === undefined) return null;
    const moving = who.speed > 0.15;
    const clip = moving ? 'walk' : (who.clip ?? 'idle');
    /* A clip moves slowly next to a body's width: every third of a second is enough. */
    const step = Math.round((t % 6) * 3) / 3;
    const sat = !moving && who.rest !== null && who.rest.pose === 'sit' ? who.rest : null;
    const key = `${who.id}/${clip}/${String(step)}/${sat === null ? '' : String(sat.front)}`;
    let own = this.known.get(key);
    if (own === undefined) {
      own = measure(who.id, this.pose(body, clip, step, sat));
      this.known.set(key, own);
    }
    const put = (v: Vector3): Vector3 => {
      const out = v.clone();
      if (sat === null && who.pitch !== undefined) out.applyAxisAngle(ASIDE, -who.pitch);
      out.applyAxisAngle(UP, sat === null ? who.facing : sat.facing);
      const base = sat === null ? { x: who.x, y: 0, z: who.z } : sat.origin;
      return out.add(new Vector3(base.x, base.y + (who.lift ?? 0), base.z));
    };
    if (who.rest !== null && who.rest.pose === 'lie') {
      /* Laid out from the pillow towards his feet. */
      const { head, origin, facing } = who.rest;
      const y = origin.y + own.head.r + (who.lift ?? 0);
      const down = new Vector3(Math.sin(facing), 0, Math.cos(facing));
      const at = new Vector3(head.x, y, head.z);
      const neck = at.clone().addScaledVector(down, own.head.r);
      const hips = neck.clone().addScaledVector(down, own.from.distanceTo(own.to));
      return { ...own, head: { at, r: own.head.r }, from: hips, to: neck };
    }
    return {
      ...own,
      head: { at: put(own.head.at), r: own.head.r },
      from: put(own.from),
      to: put(own.to),
    };
  }

  private pose(body: LoadedBody, clip: string, t: number, sat: RestFrame | null): PosedBody {
    const still =
      sat === null
        ? null
        : { ...sat, origin: { x: 0, y: 0, z: 0 }, head: { x: 0, z: 0 }, facing: 0 };
    const play = (name: string): PosedBody =>
      still === null ? body.pose(name, t) : body.sit(still, name, t);
    const rest = still === null ? 'idle' : 'seated';
    const has = (name: string): boolean => body.has.has(name);
    /* Sat down, the rig plays the authored seat, never the generated one. */
    if (clip === 'idle' || (clip === 'sit' && still !== null)) return play(rest);
    if (has(clip)) return play(clip);
    return play(clipChain(clip as StageClip).find(has) ?? rest);
  }
}

/** The nearest two segments come, metres. */
function between(a0: Vector3, a1: Vector3, b0: Vector3, b1: Vector3): number {
  let least = Infinity;
  const p = new Vector3();
  const q = new Vector3();
  for (let i = 0; i <= 6; i += 1) {
    p.lerpVectors(a0, a1, i / 6);
    for (let j = 0; j <= 6; j += 1)
      least = Math.min(least, p.distanceTo(q.lerpVectors(b0, b1, j / 6)));
  }
  return least;
}

/** How deep one body is inside another, metres, and which parts; 0 when they are apart. */
export function overlap(a: Room, b: Room): { readonly depth: number; readonly what: string } {
  const found = [
    { what: 'head in head', depth: a.head.r + b.head.r - a.head.at.distanceTo(b.head.at) },
    {
      what: 'head in body',
      depth: a.head.r + b.trunkR - between(a.head.at, a.head.at, b.from, b.to),
    },
    {
      what: 'body in head',
      depth: b.head.r + a.trunkR - between(b.head.at, b.head.at, a.from, a.to),
    },
    { what: 'body in body', depth: a.trunkR + b.trunkR - between(a.from, a.to, b.from, b.to) },
  ];
  return found.reduce((worst, one) => (one.depth > worst.depth ? one : worst), {
    what: '',
    depth: 0,
  });
}
