/**
 * Where a held thing sits in a paw, as numbers.
 *
 * A grip is a place and a turn in the paw's own frame, chosen so the palm
 * lies on the part of the thing a hand would cover, the thing sunk a little
 * into the fur. The fingers then close until they meet the thing's own
 * shape (`HeldSolid`), each body's by as much as his own fingers need
 * (`scene/handheld/pawJoints.ts`, `pawFit.ts`).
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

/**
 * The joints a paw is given (`scene/handheld/pawJoints.ts`): the tool that
 * rigged the cast gave each whole paw one. Shares are of the paw's own
 * length, wrist to fingertip.
 */
export const PAW_JOINTS = {
  /** Where the fingers bend from the palm, and in their own middle. */
  knuckleAt: 0.46,
  fingerAt: 0.72,
  /** Half the crease each bend is spread over. */
  blend: 0.09,
  /** The thumb's joint: this far under the fork it makes with the first finger, and in from its side. */
  thumbUnderWeb: 0.1,
  thumbInM: 0.004,
  /** How far from the thumb the palm still goes with it. */
  thumbBlend: 0.16,
  /** Skin counts as the paw's when the hand carries this much of it. */
  ownShare: 0.3,
  leastPoints: 60,
  /** The thumb starts at least this far across the paw; skin closer than this is one piece. */
  thumbPast: 0.6,
  seamM: 0.001,
  longM: 0.15,
  /** A paw with nothing in it, at its ease, degrees: knuckles and fingers. */
  easy: [14, 12] as readonly [number, number],
  /** The furthest each closes, degrees, and the step it is tried by. */
  mostKnuckle: 84,
  mostFinger: 88,
  stepDegrees: 4,
  /** How deep a fingertip presses into what it holds. */
  pressM: 0.006,
  /** And how much further the pads at the root of the fingers are squashed. */
  rootGiveM: 0.008,
  /** Pressing past that is allowed, by this much at most, at this price against a gap of the same. */
  mostPressM: 0.006,
  pressCost: 4,
  /** The thumb: how far it folds over the thing, and swings towards the wrist or the fingers. */
  thumbFold: [0, 84] as readonly [number, number],
  thumbSwing: [-56, 40] as readonly [number, number],
  /** What a degree of turning it costs, in metres of gap: it does not wander for nothing. */
  thumbEffort: 2e-5,
  /** Seconds the paw closes in before it takes a thing, and opens in after. */
  closeSeconds: 0.26,
} as const;

/**
 * What a thing is to a paw closing on it, in the thing's own frame, metres:
 * something turned about its own upright (each step its height, and its
 * radius there), or a block standing on its base (across, tall, deep).
 */
export type HeldSolid =
  | { readonly kind: 'round'; readonly profile: readonly (readonly [number, number])[] }
  | { readonly kind: 'block'; readonly size: PawVec; readonly at?: PawVec };

/** How far outside a thing's surface a point is, metres: negative inside it. */
export function clearOf(solid: HeldSolid, [x, y, z]: PawVec): number {
  if (solid.kind === 'block') {
    const [ax, ay, az] = solid.at ?? [0, 0, 0];
    const [w, t, d] = solid.size;
    const over = [
      Math.abs(x - ax) - w / 2,
      Math.abs(y - ay - t / 2) - t / 2,
      Math.abs(z - az) - d / 2,
    ];
    const out = Math.hypot(...over.map((v) => Math.max(0, v)));
    return out > 0 ? out : Math.max(...over);
  }
  const { profile } = solid;
  const first = profile[0] ?? [0, 0];
  const last = profile[profile.length - 1] ?? first;
  let radius = y <= first[0] ? first[1] : last[1];
  for (let i = 1; i < profile.length; i += 1) {
    const a = profile[i - 1] ?? first;
    const b = profile[i] ?? last;
    if (y >= a[0] && y <= b[0])
      radius = a[1] + ((b[1] - a[1]) * (y - a[0])) / Math.max(1e-6, b[0] - a[0]);
  }
  const side = Math.hypot(x, z) - radius;
  const end = Math.max(first[0] - y, y - last[0]);
  return side > 0 && end > 0 ? Math.hypot(side, end) : Math.max(side, end);
}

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
