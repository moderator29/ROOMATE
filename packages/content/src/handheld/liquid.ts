/** How drinks look and move in a vessel (`scene/handheld/liquid.ts`). */
export const LIQUID = {
  roughness: 0.06,
  sides: 28,
  /** Points spread through the vessel to find where a share of it comes up to. */
  layers: 18,
  perLayer: 14,
  goldenAngle: 2.399963,
  /** The surface as a spring: shoved by the vessel's own start and stop, pulled flat, slowed. */
  push: 9,
  pull: 190,
  slow: 7,
  /** The hardest shove counted, metres a second squared, and the furthest it leans (rise over run). */
  hardest: 9,
  steepest: 0.38,
  /** A clock that moves more than this has been set, not run. */
  longestStep: 0.12,
} as const;

export const WATER_LOOK = { colour: '#8fd0f0', surface: '#d9f3ff', opacity: 0.5 } as const;
/** How much of the bottle is filled when it is new: up to its shoulder. */
export const BOTTLE_FULL = 0.93;
/** And a mug: a finger short of the brim, or it is on the floor. */
export const MUG_FULL = 0.84;
/** A bottle's inside: the shop bottle's own outline, a wall's thickness in (`food/firstWeek.ts`). */
export const BOTTLE_INSIDE = [
  [0.007, 0.032],
  [0.012, 0.0375],
  [0.05, 0.0375],
  [0.055, 0.0345],
  [0.06, 0.0345],
  [0.066, 0.038],
  [0.122, 0.038],
  [0.128, 0.0345],
  [0.133, 0.0345],
  [0.14, 0.0375],
  [0.166, 0.0355],
  [0.204, 0.0135],
  [0.216, 0.012],
] as const satisfies readonly (readonly [number, number])[];
