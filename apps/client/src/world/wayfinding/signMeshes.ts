/**
 * Turns a place's placed signs into a few batches: every lit face in one
 * geometry, every painted floor face in another (both on one atlas), and the
 * bodies (frames, rods, posts, plinths) as box and rod pieces the caller
 * draws instanced. So a whole station's signs are four or five draw calls.
 */

import { BufferAttribute, BufferGeometry, Vector3 } from 'three';
import { SIGN_BODY, SIGN_TONES, signSize, type PlacedSign, type SignFace } from '@roomate/content';
import type { Piece } from '../rail/parts.tsx';
import { faceKey, type AtlasCell } from './signAtlas.ts';

export interface SignBatches {
  readonly lit: BufferGeometry;
  /** Faces with no ground: floor paint and lettering, drawn cut out. */
  readonly floor: BufferGeometry;
  readonly frames: Piece[];
  readonly rods: Piece[];
}

/** Every face a list of signs shows, with its size, for the atlas. */
export function facesOf(
  signs: readonly PlacedSign[],
): { readonly face: SignFace; readonly size: readonly [number, number] }[] {
  return signs.flatMap((sign) => {
    const size = signSize(sign);
    const out = [{ face: sign.face, size }];
    if (twoSided(sign)) out.push({ face: sign.back ?? sign.face, size });
    return out;
  });
}

function twoSided(sign: PlacedSign): boolean {
  return (
    sign.bare !== true &&
    (sign.kind === 'hanging' || sign.kind === 'blade' || sign.kind === 'totem')
  );
}

const FULL: AtlasCell = { u0: 0, v0: 0, u1: 1, v1: 1 };
const UP = new Vector3(0, 1, 0);

interface QuadBuffer {
  readonly position: number[];
  readonly normal: number[];
  readonly uv: number[];
  readonly index: number[];
}

function buffer(): QuadBuffer {
  return { position: [], normal: [], uv: [], index: [] };
}

/** A quad centred at `c`, spanning `u` (face right) and `v` (face up), half sizes already in them. */
function quad(
  out: QuadBuffer,
  c: Vector3,
  u: Vector3,
  v: Vector3,
  n: Vector3,
  cell: AtlasCell,
): void {
  const base = out.position.length / 3;
  const corners = [
    [-1, -1, cell.u0, cell.v0],
    [1, -1, cell.u1, cell.v0],
    [1, 1, cell.u1, cell.v1],
    [-1, 1, cell.u0, cell.v1],
  ] as const;
  for (const [su, sv, tu, tv] of corners) {
    out.position.push(
      c.x + u.x * su + v.x * sv,
      c.y + u.y * su + v.y * sv,
      c.z + u.z * su + v.z * sv,
    );
    out.normal.push(n.x, n.y, n.z);
    out.uv.push(tu, tv);
  }
  out.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function geometry(q: QuadBuffer): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(q.position), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(q.normal), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(q.uv), 2));
  g.setIndex(q.index);
  g.computeBoundingSphere();
  return g;
}

/** Lays out every sign: faces into the two geometries, bodies as pieces. */
export function signBatches(
  signs: readonly PlacedSign[],
  cells: ReadonlyMap<string, AtlasCell> | null,
  ceilingAt?: (x: number, z: number) => number,
): SignBatches {
  const lit = buffer();
  const floor = buffer();
  const frames: Piece[] = [];
  const rods: Piece[] = [];
  const cellOf = (face: SignFace, size: readonly [number, number]): AtlasCell =>
    cells?.get(faceKey(face, size)) ?? FULL;
  for (const sign of signs) {
    const [w, h] = signSize(sign);
    const turn = sign.turn ?? 0;
    const centre = new Vector3(...sign.at);
    if (sign.bare === true) {
      /* Only the face: on a vehicle's body or set into a wall. Unlit when it has no ground. */
      const target = SIGN_TONES[sign.face.tone].ground === null ? floor : lit;
      const normal = new Vector3(0, 0, 1).applyAxisAngle(UP, turn);
      const u = new Vector3(w / 2, 0, 0).applyAxisAngle(UP, turn);
      quad(target, centre, u, new Vector3(0, h / 2, 0), normal, cellOf(sign.face, [w, h]));
      continue;
    }
    if (sign.kind === 'floor') {
      /* Flat, text up pointing away from a reader who faces -z at turn 0. */
      const u = new Vector3(w / 2, 0, 0).applyAxisAngle(UP, turn);
      const v = new Vector3(0, 0, -h / 2).applyAxisAngle(UP, turn);
      quad(floor, centre.clone().setY(sign.at[1] + 0.006), u, v, UP, cellOf(sign.face, [w, h]));
      continue;
    }
    const lip = SIGN_BODY.lip;
    const depth =
      sign.kind === 'wall'
        ? 0.04
        : sign.kind === 'totem'
          ? 0.18
          : sign.kind === 'plate'
            ? 0.03
            : SIGN_BODY.depth;
    const normal = new Vector3(0, 0, 1).applyAxisAngle(UP, turn);
    const right = new Vector3(1, 0, 0).applyAxisAngle(UP, turn);
    /* A wall sign's face stands proud of the wall by its box; its centre is the face. */
    const boxCentre =
      sign.kind === 'wall' ? centre.clone().addScaledVector(normal, -depth / 2) : centre.clone();
    frames.push({
      at: [boxCentre.x, boxCentre.y, boxCentre.z],
      size: [w + lip * 2, h + lip * 2, depth],
      turn,
    });
    const front = boxCentre.clone().addScaledVector(normal, depth / 2 + 0.003);
    quad(
      lit,
      front,
      right.clone().multiplyScalar(w / 2),
      new Vector3(0, h / 2, 0),
      normal,
      cellOf(sign.face, [w, h]),
    );
    if (twoSided(sign)) {
      const back = boxCentre.clone().addScaledVector(normal, -(depth / 2 + 0.003));
      quad(
        lit,
        back,
        right.clone().multiplyScalar(-w / 2),
        new Vector3(0, h / 2, 0),
        normal.clone().negate(),
        cellOf(sign.back ?? sign.face, [w, h]),
      );
    }
    const top = centre.y + h / 2 + lip;
    if (sign.kind === 'hanging') {
      const to = sign.hangTo ?? ceilingAt?.(centre.x, centre.z) ?? top + 1;
      const length = Math.max(0.05, to - top);
      for (const side of [-1, 1]) {
        const p = centre.clone().addScaledVector(right, side * w * 0.36);
        rods.push({
          at: [p.x, top + length / 2, p.z],
          size: [SIGN_BODY.rod * 2, length, SIGN_BODY.rod * 2],
        });
      }
    } else if (sign.kind === 'blade') {
      /* The bracket: a bar over the sign, out past both ends to the wall or column. */
      frames.push({
        at: [centre.x, top + 0.03, centre.z],
        size: [w + SIGN_BODY.bracket * 2, 0.04, 0.05],
        turn,
      });
    } else if (sign.kind === 'totem') {
      const foot = centre.y - h / 2 - lip;
      if (foot > 0.01) {
        frames.push({
          at: [centre.x, foot / 2, centre.z],
          size: [w * 0.7, foot, depth * 0.8],
          turn,
        });
      }
    } else if (sign.kind === 'plate') {
      rods.push({
        at: [centre.x - normal.x * 0.05, (top + 0.1) / 2, centre.z - normal.z * 0.05],
        size: [SIGN_BODY.post, top + 0.1, SIGN_BODY.post],
      });
    }
  }
  return { lit: geometry(lit), floor: geometry(floor), frames, rods };
}
