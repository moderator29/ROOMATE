/**
 * Things a paw works with while a player leads it: a knife, a spoon, a pan
 * (`scene/handheld/ledPaws.ts`). No clip says where they are; whoever runs
 * the action does, a moment at a time.
 *
 * All are built one way, so one turn means the same for each: standing on
 * the butt of the handle at their own origin, **+y** up the handle to the
 * working end, **+z** the side that goes down on the food (a knife's edge,
 * a pan's underside).
 */

import { PAW, type HeldSolid, type InPaw, type PawVec } from './paw.js';

/** Anything a paw can be led with: a tool here, or a thing of somebody else's own. */
export interface HeldThing {
  /** Its own name: fingers are fitted to it once for each paw. */
  readonly id: string;
  /** How the right paw holds it; the left is the mirror. */
  readonly grip: InPaw;
  /** What his fingers close on. */
  readonly solid: HeldSolid;
  /** The point of it that is led, in its own frame: the middle of an edge, the bowl of a spoon. */
  readonly work: PawVec;
  /** The same all round (a spoon's handle): his paw takes it from whichever side his wrist likes. */
  readonly anySide?: true;
  /**
   * Degrees its handle rises from the working end when the thing itself
   * lies flat, as a pan's does: whoever leads it says how the pan is
   * turned, and his paw finds the handle up there.
   */
  readonly rise?: number;
}

/**
 * A handle lying slantwise under the palm, `heightM` up it in the middle:
 * the working end out between the thumb and the first finger, `slant`
 * degrees from the thumb's side towards the fingers, its down side away
 * from the palm. It is how a knife or a pan is held from above, with the
 * wrist straight.
 */
function under(heightM: number, slant: number): InPaw {
  const angle = (slant * Math.PI) / 180;
  const up: PawVec = [0, Math.sin(angle), Math.cos(angle)];
  return {
    at: [-PAW.palmM, PAW.alongM - heightM * up[1], PAW.acrossM - heightM * up[2]],
    up,
    front: [-1, 0, 0],
  };
}

/** A stick upright in the fist, its working end out past the little finger. */
function stirring(heightM: number): InPaw {
  return {
    at: [-PAW.palmM, PAW.alongM, PAW.acrossM + heightM],
    up: [0, 0, -1],
    front: [-1, 0, 0],
  };
}

/** Metres. His paw is 0.15 across, so a handle is long for its blade. */
export const TOOL_SIZES = {
  knife: { handleM: 0.13, radiusM: 0.013, bladeM: 0.15, deepM: 0.045, thickM: 0.0024 },
  spoon: { longM: 0.3, radiusM: 0.0085, bowlM: 0.05, bowlWideM: 0.042 },
  pan: { handleM: 0.16, radiusM: 0.0125, acrossM: 0.24, deepM: 0.042, wallM: 0.004, rise: 20 },
} as const;

const { knife, spoon, pan } = TOOL_SIZES;
/** How far up its side the handle joins, as a share of its depth. */
export const PAN_JOINS = 0.7;
const PAN_RISE = (pan.rise * Math.PI) / 180;

export const TOOL_IDS = ['chef-knife', 'wooden-spoon', 'fry-pan'] as const;
export type ToolId = (typeof TOOL_IDS)[number];

export const HELD_TOOLS: Readonly<Record<ToolId, HeldThing>> = {
  'chef-knife': {
    id: 'chef-knife',
    grip: under(0.066, 28),
    solid: {
      kind: 'round',
      profile: [
        [0, knife.radiusM],
        [knife.handleM, knife.radiusM],
      ],
    },
    /* Two fifths of the way along the edge: where a chop lands. */
    work: [0, knife.handleM + knife.bladeM * 0.4, knife.deepM - knife.radiusM],
  },
  'wooden-spoon': {
    id: 'wooden-spoon',
    grip: stirring(0.085),
    solid: {
      kind: 'round',
      profile: [
        [0, spoon.radiusM],
        [spoon.longM - spoon.bowlM, spoon.radiusM],
      ],
    },
    work: [0, spoon.longM, 0],
    anySide: true,
  },
  'fry-pan': {
    id: 'fry-pan',
    grip: under(0.075, 40),
    solid: {
      kind: 'round',
      profile: [
        [0, pan.radiusM],
        [pan.handleM, pan.radiusM],
      ],
    },
    /* The middle of its underside: what stands on the ring. */
    work: [
      0,
      pan.handleM +
        (pan.acrossM / 2) * Math.cos(PAN_RISE) +
        pan.deepM * PAN_JOINS * Math.sin(PAN_RISE),
      pan.deepM * PAN_JOINS * Math.cos(PAN_RISE) - (pan.acrossM / 2) * Math.sin(PAN_RISE),
    ],
    rise: pan.rise,
  },
};

/**
 * An empty paw laid on something to keep it still, as a cook feeds a carrot
 * to a knife: the knuckles bent and the fingertips tucked back under them.
 * Degrees, and how much the back of the paw slopes down to the fingers.
 */
export const STEADY = { knuckle: 36, finger: 64, slope: 14 } as const;

/**
 * How quickly a led paw gets to where it is led and lets go again, per
 * second; the step a round handle is tried round by, degrees; and what a
 * degree of twist down the arm costs against one of bend at the wrist.
 */
export const LED = {
  ease: 9,
  spinDegrees: 12,
  twistCost: 0.35,
  /**
   * Work past his arms and he leans to it from the hips: until his arm
   * wants no more than `stretch` of its length, `leanMost` degrees at most,
   * getting there `leanEase` of the way a second.
   */
  stretch: 0.97,
  leanMost: 16,
  leanEase: 5,
} as const;
