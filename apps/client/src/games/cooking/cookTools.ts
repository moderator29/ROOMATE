/**
 * What the kitchen's paws hold, as `scene/handheld/ledPaws.ts` wants it: how
 * a paw takes each thing and which point of it does the work. Their shapes
 * are in `kitchenShapes.ts`, built to the same measurements.
 */

import { MathUtils } from 'three';
import { HELD_TOOLS, PAN_JOINS, TOOL_SIZES, type HeldThing } from '@roomate/content';
import { KITCHEN } from './look.ts';

/** A big one: it has to be seen across a phone. The handle is the one his paw is fitted to. */
export const KNIFE = { ...TOOL_SIZES.knife, bladeM: 0.19, deepM: 0.056 } as const;

/** Long enough that the far side of the pan is reached with the paw still near him. */
export const SPOON_LONG = 0.45;
export const PUSHER_LONG = 0.52;

const long = (id: string, metres: number): HeldThing => {
  const { radiusM, bowlM } = TOOL_SIZES.spoon;
  return {
    ...HELD_TOOLS['wooden-spoon'],
    id,
    work: [0, metres, 0],
    solid: {
      kind: 'round',
      profile: [
        [0, radiusM],
        [metres - bowlM, radiusM],
      ],
    },
  };
};

const { handleM, rise } = TOOL_SIZES.pan;
const up = MathUtils.degToRad(rise);
const lip = KITCHEN.pan.radius * 1.05;
const joins = KITCHEN.pan.height * PAN_JOINS;

export const COOK_TOOLS = {
  knife: {
    ...HELD_TOOLS['chef-knife'],
    id: 'big-knife',
    /* Two fifths of the way along the edge, as the small one's. */
    work: [0, KNIFE.handleM + KNIFE.bladeM * 0.4, KNIFE.deepM - KNIFE.radiusM],
  } satisfies HeldThing,
  spoon: long('pan-spoon', SPOON_LONG),
  pusher: long('pusher', PUSHER_LONG),
  /** The big pan by its handle; its working point is the middle of its underside. */
  pan: {
    ...HELD_TOOLS['fry-pan'],
    id: 'big-pan',
    work: [
      0,
      handleM + lip * Math.cos(up) + joins * Math.sin(up),
      joins * Math.cos(up) - lip * Math.sin(up),
    ],
  } satisfies HeldThing,
} as const;
