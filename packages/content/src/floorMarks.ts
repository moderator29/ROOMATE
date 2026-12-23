/**
 * The mark on the floor under a raccoon who is busy.
 *
 * Lesson 9 of the experience references, from reference 18: from a raised
 * camera the floor is most of what you can see, so activity reads from the
 * floor and not from the silhouette — which at our distance is small and
 * half the time behind the sofa.
 *
 * This file is the **contract and the tuning**, not the drawing. It says
 * which mark belongs to which activity, how wide it is, what colour it
 * carries and how strongly it sits on the floor. The geometry — fifteen flat
 * radial patterns built out of `decal` in
 * `apps/client/src/scene/props/shapes.tsx` — belongs to the lane that owns
 * the scene, and the list below is the order `docs/prompts/batch-C-activity
 * -floor-marks.md` specifies, so the two cannot drift.
 *
 * Three constraints the numbers encode, all from the camera:
 *
 * - **Radially symmetric, or no obvious up.** `CAMERA.yaw` is fixed at 45
 *   degrees, so a mark with a top reads crooked and can never be turned to
 *   fix it. Every entry below is built from elements around a centre.
 * - **The centre stays clear.** A raccoon is standing on it. `clearCentre`
 *   is the share of the radius that must be left empty or faint.
 * - **One colour each, reused.** Instanced batching is keyed
 *   `surface|colour|opacity`, so a colour costs one draw call the first time
 *   and nothing after that. Fifteen marks that share seven colours cost
 *   seven. The palette below is drawn from `PALETTE` for exactly that
 *   reason — every one is already in `PALETTE` or `PROPS` — so no new
 *   colour is introduced by this feature at all.
 */

import { PALETTE, PROPS } from './palette.js';
import type { GoalId } from './roommates.js';
import type { InteractionVerb } from './interactions.js';

/**
 * The fifteen, in the order the art sheet lists them, so a cut-out sheet and
 * the geometry can be checked against one another by index.
 */
export type FloorMarkId =
  | 'dancing'
  | 'music'
  | 'cooking'
  | 'cleaning'
  | 'mess'
  | 'talking'
  | 'argument'
  | 'sleeping'
  | 'working'
  | 'eating'
  | 'gaming'
  | 'performing'
  | 'celebrating'
  | 'waiting'
  | 'sulking';

export interface FloorMarkDef {
  readonly id: FloorMarkId;
  /** Across, in metres. A raccoon is about 0.5m wide at the shoulder. */
  readonly widthMetres: number;
  /** A colour out of `PALETTE` or `PROPS`. Never a new one: see above. */
  readonly colour: string;
  /** How strongly it sits on the floor, 0 to 1. */
  readonly opacity: number;
  /** Share of the radius left clear in the middle, so the body is not hidden. */
  readonly clearCentre: number;
}

export const FLOOR_MARKS: readonly FloorMarkDef[] = [
  { id: 'dancing', widthMetres: 1.5, colour: PALETTE.accent, opacity: 0.5, clearCentre: 0.35 },
  { id: 'music', widthMetres: 1.6, colour: PROPS.linenBlue, opacity: 0.4, clearCentre: 0.4 },
  { id: 'cooking', widthMetres: 1.2, colour: PROPS.pot, opacity: 0.38, clearCentre: 0.4 },
  { id: 'cleaning', widthMetres: 1.3, colour: PROPS.water, opacity: 0.42, clearCentre: 0.3 },
  { id: 'mess', widthMetres: 1.1, colour: PALETTE.shadow, opacity: 0.3, clearCentre: 0.2 },
  { id: 'talking', widthMetres: 1.4, colour: PROPS.linen, opacity: 0.36, clearCentre: 0.35 },
  { id: 'argument', widthMetres: 1.4, colour: PALETTE.fabric, opacity: 0.44, clearCentre: 0.35 },
  { id: 'sleeping', widthMetres: 1.2, colour: PROPS.linenDeep, opacity: 0.32, clearCentre: 0.4 },
  { id: 'working', widthMetres: 1.3, colour: PROPS.cork, opacity: 0.4, clearCentre: 0.4 },
  { id: 'eating', widthMetres: 1.2, colour: PALETTE.accent, opacity: 0.4, clearCentre: 0.3 },
  { id: 'gaming', widthMetres: 1.3, colour: PROPS.linenBlue, opacity: 0.4, clearCentre: 0.35 },
  { id: 'performing', widthMetres: 1.9, colour: PALETTE.accent, opacity: 0.55, clearCentre: 0.25 },
  { id: 'celebrating', widthMetres: 1.7, colour: PALETTE.fabric, opacity: 0.45, clearCentre: 0.3 },
  { id: 'waiting', widthMetres: 1.1, colour: PALETTE.shadow, opacity: 0.26, clearCentre: 0.45 },
  { id: 'sulking', widthMetres: 1.1, colour: PROPS.linen, opacity: 0.3, clearCentre: 0.45 },
];

/**
 * Which mark a goal wears while it is being pursued.
 *
 * Seven goals, so seven of the fifteen are reachable from the household AI
 * today; the rest are for the staged moments — a performer and their ring,
 * a party, an argument — which is where the other eight earn their keep.
 * `null` would mean "this goal has nothing worth drawing", and none does.
 */
export const GOAL_FLOOR_MARK: Readonly<Record<GoalId, FloorMarkId>> = {
  sleep: 'sleeping',
  eat: 'eating',
  wash: 'cleaning',
  tidy: 'cleaning',
  work: 'working',
  fun: 'gaming',
  social: 'talking',
};

/** The mark a staged role wears, for the performer and the ring around them. */
export const STAGED_FLOOR_MARK = {
  performer: 'performing' as FloorMarkId,
  watcher: 'waiting' as FloorMarkId,
  pair: 'talking' as FloorMarkId,
  rowing: 'argument' as FloorMarkId,
  party: 'celebrating' as FloorMarkId,
} as const;

export function floorMark(id: FloorMarkId): FloorMarkDef {
  const found = FLOOR_MARKS.find((mark) => mark.id === id);
  if (!found) throw new Error(`Unknown floor mark: ${id}`);
  return found;
}

/** How many draw calls the whole set costs: one per distinct colour. */
export function floorMarkColours(): readonly string[] {
  return [...new Set(FLOOR_MARKS.map((mark) => mark.colour))];
}

/**
 * Which mark a verb wears while it runs.
 *
 * The goal table above answers for a roommate the household AI is steering.
 * This answers for anybody mid-action — the player included, who has no goal
 * and never did. Every verb is written out rather than defaulted, because a
 * verb with no mark should be a decision somebody made and not an omission:
 * `check` and `open` are one beat and get nothing, because a mark that
 * appears and goes in the same second is a flicker on the floor.
 */
export const VERB_FLOOR_MARK: Readonly<Record<InteractionVerb, FloorMarkId | null>> = {
  open: null,
  check: null,
  watch: 'gaming',
  play: 'gaming',
  read: 'gaming',
  sit: 'waiting',
  chill: 'waiting',
  lean: 'waiting',
  nap: 'sleeping',
  sleep: 'sleeping',
  cook: 'cooking',
  brew: 'cooking',
  prepare: 'cooking',
  eat: 'eating',
  raid: 'eating',
  drink: 'eating',
  wash: 'cleaning',
  tidy: 'cleaning',
  dry: 'cleaning',
  fold: 'cleaning',
  water: 'cleaning',
  sweep: 'cleaning',
  'switch-on': null,
  'switch-off': null,
  shower: 'cleaning',
  brush: 'cleaning',
  toilet: 'cleaning',
  change: 'mess',
  work: 'working',
};
