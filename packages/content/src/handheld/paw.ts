/**
 * Where a held thing sits in a paw, as numbers.
 *
 * The cast's hands are one welded mitten on one joint: no fingers to close.
 * So a grip is a place and a turn in the paw's own frame, chosen so the
 * mitten lies on the part of the thing a hand would cover, the thing sunk
 * a little into the fur so it reads as held and not as stuck on.
 *
 * The right paw's frame, metres from the wrist joint, read off the twenty
 * shipped bodies on 22 December (`scene/handheld/handheld.testkit.ts`):
 * **y** runs along the fingers (the mitten is about 0.15 long), **z** across
 * the knuckles towards the thumb (about 0.15 wide, its middle near 0.015),
 * and **x** through the paw, the palm on the **-x** side (its skin between
 * 0.03 and 0.05 out). The left paw is the mirror across x (`mirrored`).
 *
 * A thing is built standing on its base, its length up its own y, its
 * front towards its own +z (`scene/handheld/shapes.ts`). `InPaw` says where
 * its origin goes and which way its up and its front point, in the paw.
 */

export type PawVec = readonly [number, number, number];

export interface InPaw {
  /** Where the thing's own origin goes. */
  readonly at: PawVec;
  /** Where its own +y points, and its own +z: unit, square to each other. */
  readonly up: PawVec;
  readonly front: PawVec;
}

export const PAW = {
  /** The palm's skin from the joint, through the paw. Between the thinnest paw and the fattest. */
  palmM: 0.034,
  /** The middle of the palm along the fingers, and across the knuckles. */
  alongM: 0.07,
  acrossM: 0.015,
  /** How far along the fingers a pinched thing is held. */
  pinchM: 0.1,
  /**
   * How far the heel and the fingertips of an open paw stand proud of the
   * middle of its palm: a flat thing laid on it rests on those.
   */
  cuppedM: 0.018,
  /** The share of a round thing's radius that sinks into the mitten. */
  sink: 0.3,
} as const;

const cross = (a: PawVec, b: PawVec): PawVec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** A direction in the thing's frame, in the paw's. */
export function pawDirection(grip: InPaw, direction: PawVec): PawVec {
  const side = cross(grip.up, grip.front);
  const [x, y, z] = direction;
  return [
    side[0] * x + grip.up[0] * y + grip.front[0] * z,
    side[1] * x + grip.up[1] * y + grip.front[1] * z,
    side[2] * x + grip.up[2] * y + grip.front[2] * z,
  ];
}

/** A point on the thing, in the paw's frame. */
export function pawPoint(grip: InPaw, point: PawVec): PawVec {
  const [x, y, z] = pawDirection(grip, point);
  return [grip.at[0] + x, grip.at[1] + y, grip.at[2] + z];
}

/** The same grip in the other paw: turned over, not a mirror image of the thing. */
export function mirrored(grip: InPaw): InPaw {
  const flip = (v: PawVec): PawVec => [-v[0], v[1], v[2]];
  return { at: flip(grip.at), up: flip(grip.up), front: flip(grip.front) };
}

/** Puts the point `held` of the thing (its own frame) at the paw's point `at`. */
function holding(held: PawVec, at: PawVec, up: PawVec, front: PawVec): InPaw {
  const [x, y, z] = pawDirection({ at: [0, 0, 0], up, front }, held);
  return { at: [at[0] - x, at[1] - y, at[2] - z], up, front };
}

/**
 * A round thing wrapped: its side against the palm, its length across the
 * knuckles with its top past the thumb, its front turned outward. Held
 * `heightM` up from its base, where its radius is `radiusM`. A thin-walled
 * hollow thing sinks in less (`sink`), or the paw shows inside it.
 */
export function wrapped(radiusM: number, heightM: number, sink: number = PAW.sink): InPaw {
  return holding(
    [0, heightM, 0],
    [-(PAW.palmM + radiusM * (1 - sink)), PAW.alongM, PAW.acrossM],
    [0, 0, 1],
    [-1, 0, 0],
  );
}

/**
 * A flat thing pinched: its top face under the palm, lying along the
 * fingers and out past them (its own +z). Held `backM` along its own z,
 * and it is `thickM` thick.
 */
export function pinched(backM: number, thickM: number): InPaw {
  return holding(
    [0, thickM, backM],
    [-PAW.palmM + thickM * PAW.sink, PAW.pinchM, PAW.acrossM],
    [1, 0, 0],
    [0, 1, 0],
  );
}

/** A stick in the fist: across the knuckles like a wrapped thing, in the fold of the paw. */
export function fisted(heightM: number): InPaw {
  return holding([0, heightM, 0], [-PAW.palmM, PAW.alongM, PAW.acrossM], [0, 0, 1], [-1, 0, 0]);
}

/**
 * A thing carried on the open palm, palm up: a plate, a phone, a book. Its
 * own +z runs out along the fingers. `backM` is how far along its own z
 * the palm's middle is under it.
 */
export function onPalm(backM: number): InPaw {
  return holding(
    [0, 0, backM],
    [-PAW.palmM - PAW.cuppedM, PAW.alongM, PAW.acrossM],
    [-1, 0, 0],
    [0, 1, 0],
  );
}

/**
 * A handle under the palm: the thing beyond the fingertips, its handle
 * running back along the fingers towards the wrist (its own +z), the palm
 * on top of it. `backM` is where along its own z the palm's middle is, and
 * `topM` the height of the handle's top.
 */
export function byHandle(backM: number, topM: number): InPaw {
  return holding(
    [0, topM, backM],
    [-PAW.palmM + topM * PAW.sink, PAW.alongM, PAW.acrossM],
    [1, 0, 0],
    [0, -1, 0],
  );
}
