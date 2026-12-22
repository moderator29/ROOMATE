/**
 * Where the cook's two paws are asked to be, from what the game is doing:
 * the knife across the food, the spoon in the pan, a paw on the food to keep
 * it still, the pan's handle. Each is the working point of what he holds and
 * how that is turned (`LedPaw`), in the kitchen's own space. Pure, so a test
 * can ask it of every raccoon at every worktop.
 */

import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import type { CookState } from '@roomate/sim';
import { KITCHEN, boardPlace, panPlace } from './look.ts';

/** Where a thing's working point is, and how the thing is turned. */
export interface PawHold {
  readonly at: Vector3;
  readonly turn: Quaternion;
}

export const newHold = (): PawHold => ({ at: new Vector3(), turn: new Quaternion() });

const side = new Vector3();
const way = new Vector3();
const under = new Vector3();
const basis = new Matrix4();

/** Turned so its working end points along `x y z`, its underside as near straight down as that leaves it. */
export function pointing(out: Quaternion, x: number, y: number, z: number): Quaternion {
  way.set(x, y, z).normalize();
  under.set(0, -1, 0).addScaledVector(way, way.y).normalize();
  return out.setFromRotationMatrix(basis.makeBasis(side.crossVectors(way, under), way, under));
}

/** The top of the board, up from the worktop. */
const BOARD_TOP = KITCHEN.board.thick + 0.006;
const { ahead } = KITCHEN.knife;
const [bladeX, bladeZ] = [Math.cos(ahead), Math.sin(ahead)];

/** How far down the knife is, 0 waiting to 1 on the board, this long after a cut. */
export function knifeDown(sinceCut: number): number {
  if (sinceCut < 0.05) return sinceCut / 0.05;
  if (sinceCut < 0.1) return 1;
  return sinceCut < 0.26 ? 1 - (sinceCut - 0.1) / 0.16 : 0;
}

/** The knife: over the food with its point up, or down through it and flat on the board. */
export function knifeHold(
  out: PawHold,
  top: number,
  knifeZ: number,
  down: number,
  ready: boolean,
): void {
  const waits = (ready ? 0.115 : 0.085) * (1 - down);
  out.at.set(KITCHEN.knife.x, top + BOARD_TOP + waits, knifeZ);
  pointing(out.turn, bladeX, 0.02 + 0.22 * (1 - down), bladeZ);
}

const flat = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2);

/** The knife put down: on its side on the end of the board, handle to his right. */
export function knifeLaid(out: PawHold, top: number, knifeZ: number): void {
  const at = boardPlace(knifeZ, 0.03, 0);
  out.at.set(at.x, top + BOARD_TOP + 0.014, at.z);
  pointing(out.turn, bladeX, 0, bladeZ).multiply(flat);
}

/** An empty paw on his own side of the food, `high` over the board, clear of the knife to the eye; `off` takes it up and away. */
export function steadyHold(
  out: PawHold,
  top: number,
  knifeZ: number,
  high: number,
  off: number,
): void {
  const at = boardPlace(knifeZ, 0.068, 0.036 + off * 0.05);
  out.at.set(at.x, top + BOARD_TOP + high * 0.85 + off * 0.06, at.z);
  pointing(out.turn, -1, 0, 0.35);
}

/** Where the bowl of the spoon is. `lift` takes it up out of the pan, 0 to 1. */
export function spoonEnd(
  out: Vector3,
  top: number,
  spoon: CookState['spoon'],
  lift: number,
): Vector3 {
  const place = panPlace(spoon.x, spoon.y);
  return out.set(place.x, top + KITCHEN.pan.sits + 0.014 + lift * 0.1, place.z);
}

/**
 * The spoon, its bowl there. Its handle leans back over his own side, more
 * upright the further off the bowl is: found by trying, on all twenty, what
 * keeps a wrist straightest.
 */
export function spoonHold(
  out: PawHold,
  top: number,
  spoon: CookState['spoon'],
  lift: number,
): void {
  const { pan, near } = KITCHEN;
  spoonEnd(out.at, top, spoon, lift);
  const right = Math.max(0, (pan.x - out.at.x) / (pan.radius * 0.77));
  const off = (out.at.z - pan.z) / (pan.radius * 0.77);
  const [far, close] = [Math.max(0, off), Math.max(0, -off)];
  pointing(
    out.turn,
    out.at.x - (0.16 + 0.08 * close),
    out.at.y - (top + 0.21 + 0.13 * far + 0.08 * right),
    out.at.z - (near + 0.02 + 0.08 * far - 0.04 * close),
  );
}

/** The spoon left in the pan, its handle on the lip. */
export function spoonLaid(out: PawHold, top: number): void {
  const { pan } = KITCHEN;
  out.at.set(pan.x - 0.07, top + pan.sits + 0.016, pan.z + 0.03);
  pointing(out.turn, -0.86, -0.3, 0.42);
}

const tilt = new Quaternion();
const tipped = new Euler();

/** The pan's handle, wherever the pan is: `tip` is how far from where it sits (`panTip`). */
export function panHold(
  out: PawHold,
  top: number,
  tip: { readonly x: number; readonly y: number; readonly z: number; readonly turn: number },
): void {
  const { pan } = KITCHEN;
  out.at.set(pan.x + tip.x, top + pan.sits + tip.y, pan.z + tip.z);
  pointing(out.turn, -Math.sin(pan.handleTo), 0, Math.cos(pan.handleTo)).premultiply(
    tilt.setFromEuler(tipped.set(0, 0, tip.turn)),
  );
}

/** Part of the way from one hold to another. */
export function between(out: PawHold, from: PawHold, to: PawHold, share: number): void {
  out.at.lerpVectors(from.at, to.at, share);
  out.turn.slerpQuaternions(from.turn, to.turn, share);
}
