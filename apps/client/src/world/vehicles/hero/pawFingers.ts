/**
 * Four fingers and a thumb round the rim, for a lens a forearm's length away.
 *
 * A raccoon's own model closes its fingers in one piece, which is enough in
 * the street; from the seat the paw melted over the wheel. So each finger is
 * made here, bare and dark as a raccoon's is, from the back of the paw over
 * the rim and round it, with a short claw, and the thumb lies up the front.
 * They are part of the paw's own mesh and turn with it: no draw of their own.
 */

import { Vector3 } from 'three';
import { DRIVER_PAWS } from '@roomate/content';

/** What a corner of the arms is covered in, as `pawFur.ts` paints it. */
export const COVER = { fur: 0, cloth: 1, finger: 2, claw: 3 } as const;

export interface FingerMesh {
  /** Metres, in the paw's own frame. */
  readonly position: number[];
  readonly normal: number[];
  readonly cover: number[];
  readonly index: number[];
}

/** Corners round a finger, and rings along it and along its claw. */
const ROUND = 8;
const RINGS = 11;
const CLAW_RINGS = 3;

/** Lofts a digit down `path`, its thickness and what covers it at each share of the way. */
function loft(out: FingerMesh, path: (share: number, into: Vector3) => Vector3): void {
  const { thickM, clawM } = DRIVER_PAWS.digits;
  const at = new Vector3();
  const next = new Vector3();
  const along = new Vector3();
  const side = new Vector3();
  const up = new Vector3();
  const ring = (centre: Vector3, r: number, cover: number, lean: number): void => {
    for (let k = 0; k < ROUND; k += 1) {
      const a = (k / ROUND) * Math.PI * 2;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const n = side.clone().multiplyScalar(c).addScaledVector(up, s);
      out.position.push(centre.x + n.x * r, centre.y + n.y * r, centre.z + n.z * r);
      n.addScaledVector(along, lean).normalize();
      out.normal.push(n.x, n.y, n.z);
      out.cover.push(cover);
    }
  };
  const frame = (share: number): void => {
    path(share, at);
    path(share + 0.01, next);
    along.copy(next).sub(at).normalize();
    side.set(0, 1, 0).cross(along);
    if (side.lengthSq() < 0.05) side.set(1, 0, 0).cross(along);
    side.normalize();
    up.copy(along).cross(side);
  };
  const first = out.position.length / 3;
  for (let i = 0; i <= RINGS; i += 1) {
    const share = i / RINGS;
    frame(share);
    /* Fuller at the two joints, and a round tip. */
    const joints = 1 + 0.13 * Math.cos((share - 0.3) * Math.PI * 5.2);
    const tip = share < 0.86 ? 1 : Math.sqrt(Math.max(0, 1 - ((share - 0.86) / 0.17) ** 2));
    ring(at, thickM * (1.08 - 0.26 * share) * joints * tip, COVER.finger, tip < 1 ? 1 - tip : 0);
  }
  for (let i = 0; i <= CLAW_RINGS; i += 1) {
    const share = i / CLAW_RINGS;
    next.copy(at).addScaledVector(along, clawM * share - thickM * 0.25);
    ring(next, thickM * 0.42 * (1 - share), COVER.claw, 0.3);
  }
  const rings = RINGS + CLAW_RINGS + 1;
  for (let i = 0; i < rings; i += 1) {
    if (i === RINGS) continue;
    for (let k = 0; k < ROUND; k += 1) {
      const a = first + i * ROUND + k;
      const b = first + i * ROUND + ((k + 1) % ROUND);
      out.index.push(a, b, a + ROUND, b, b + ROUND, a + ROUND);
    }
  }
}

/** One paw's digits. `side` is 1 for the left, whose palm looks along +X. */
export function fingersRound(side: 1 | -1): FingerMesh {
  const { offPalmM, alongShare, longM, climb, digits } = DRIVER_PAWS;
  const out: FingerMesh = { position: [], normal: [], cover: [], index: [] };
  /* The rim, as the paw sees it: its middle, the way it runs, and square to that. */
  const rim = new Vector3(side * offPalmM, alongShare * longM, 0);
  const runs = new Vector3(0, Math.sin(climb), Math.cos(climb));
  const over = new Vector3(0, Math.cos(climb), -Math.sin(climb));
  const back = new Vector3(-side, 0, 0);
  const round = (angle: number, r: number, along: number, into: Vector3): Vector3 =>
    into
      .copy(rim)
      .addScaledVector(back, Math.cos(angle) * r)
      .addScaledVector(over, Math.sin(angle) * r)
      .addScaledVector(runs, along);
  digits.along.forEach((along, i) => {
    const to = digits.to[i] ?? 0;
    loft(out, (share, into) => {
      const angle = digits.from + (to - digits.from) * share;
      /* Out of the paw first, then close on the rim. */
      const r = digits.onRimM + digits.archM * (1 - Math.min(1, share * 2.4)) ** 2;
      return round(angle, r, along * (1 + 0.2 * (1 - share)), into);
    });
  });
  loft(out, (share, into) =>
    round(
      digits.thumb.from + (digits.thumb.to - digits.thumb.from) * share,
      digits.onRimM + digits.archM * 0.5 * (1 - share) ** 2,
      digits.thumb.alongFrom + (digits.thumb.alongTo - digits.thumb.alongFrom) * share,
      into,
    ),
  );
  return out;
}
