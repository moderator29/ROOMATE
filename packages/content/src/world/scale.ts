/**
 * One scale table for the whole world, in metres.
 *
 * The founder, 14 December: characters look smaller, buildings and roofs
 * look tall. BUILD-FLOW ruling 3 answers it without squashing a single
 * approved model: the world is built at true scale for a real adult, and the
 * raccoons stand in it at their own heights, so a door is a full head and a
 * half above them and a street of 4 to 12 storeys towers over them. The
 * camera (`CAMERA_STREET` in `palette.ts`) does the rest.
 *
 * Lane 3 owns this table, agreed with Lane 10 (the building kit) and read by
 * Lane 7 (interiors). Anything that is a door, a ceiling, a counter, a seat,
 * a step or a storey takes its number from here rather than writing its own.
 * `docs/DECISIONS.md`, 14 December, "One scale table".
 */

import { CHARACTER_SIZE, PERSON_HEIGHT_M } from '../size.js';

export const SCALE = {
  /** Floor-to-floor height of one storey, by what the storey is for. */
  storey: { residential: 3.0, office: 3.5, shopGround: 4.5 },
  /**
   * Clear height inside, floor to ceiling. A storey less its slab and
   * services: what a room's walls stand to.
   */
  ceiling: { residential: 2.6, office: 2.9, shopGround: 3.8 },
  /** Doors: the leaf's clear opening. Shopfront and lobby doors are taller. */
  door: { height: 2.2, width: 0.9, doubleWidth: 1.8, entranceHeight: 2.4 },
  /** Windows: sill and head over the floor they light. */
  window: { sill: 0.9, head: 2.2 },
  /** Working heights. */
  counter: 0.92,
  table: 0.75,
  /** The top of a seat cushion: chairs, benches, a sofa's seat. */
  seat: 0.45,
  /** The top of a bar stool, and the bar it stands at. */
  stool: 0.75,
  bar: 1.05,
  /** The top of a mattress on a bed frame. */
  bed: 0.55,
  /** Stairs: one riser and one going. */
  step: { rise: 0.17, going: 0.28 },
  /** A kerb and the step up into a ground-floor shop. */
  kerb: 0.14,
  /** Handrails and balustrades. */
  handrail: 0.9,
  balustrade: 1.1,
  /** People, from `size.ts`, so this table is the one place to read them. */
  person: {
    /** A build-1 adult. */
    height: PERSON_HEIGHT_M,
    shortest: PERSON_HEIGHT_M * CHARACTER_SIZE.adult.min,
    tallest: PERSON_HEIGHT_M * CHARACTER_SIZE.adult.max,
    young: PERSON_HEIGHT_M * CHARACTER_SIZE.young.height,
  },
} as const;

/** Building heights, in storeys, by kind (BUILD-FLOW ruling 2). */
export const STOREYS = {
  house: { min: 2, max: 3 },
  block: { min: 4, max: 12 },
  tower: { min: 20, max: 60 },
} as const;

export type ScaleStoreyUse = keyof typeof SCALE.storey;

/** How tall a building is, ground to roof slab, with a shop on the ground floor or not. */
export function buildingHeight(
  storeys: number,
  upper: ScaleStoreyUse,
  shopGround: boolean,
): number {
  if (storeys <= 0) return 0;
  const ground = shopGround ? SCALE.storey.shopGround : SCALE.storey[upper];
  return ground + (storeys - 1) * SCALE.storey[upper];
}
