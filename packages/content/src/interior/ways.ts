import { AUTO_DOOR } from './autoDoor.js';
import { INTERIOR_KIT } from './kit.js';

/**
 * How much room a way through an interior leaves whoever walks it, in metres.
 *
 * A raccoon collides as a circle 0.6 m across and is drawn wider: a way that
 * lets the circle by can still put his arms in the wardrobe. The tool
 * (`tools/rooms/measure-ways.ts`) and the tests read these.
 */
export const WAYS = {
  /** The widest raccoon as he is drawn, both arms hanging. */
  widestBodyM: 0.85,
  /** A door, clear of its frame and of anything beside it. */
  doorWideM: 1,
  doorTallM: 2.1,
  /** From one door to another. */
  doorToDoorM: 1.3,
  /** Between two things that are both taller than `tallM`. */
  betweenTallM: 1.1,
  tallM: 1.3,
  /** Beside anything low. */
  besideLowM: 0.95,
} as const;

const JAMBS = INTERIOR_KIT.architrave.width * 2;
/** A front door's leaf is twice an inner one's and more. */
const FRONT_LEAF_THICK = 0.12;
/** The next whole centimetre up. */
const cm = (metres: number): number => Math.ceil(metres * 100 - 1e-6) / 100;

/**
 * The hole in the wall for a door, in metres: `doorWideM` clear, past both
 * jambs and past its own leaf standing open. Every door of every home is one
 * of these two.
 */
export const DOORWAY_M = {
  inner: cm(WAYS.doorWideM + JAMBS + AUTO_DOOR.thickness + AUTO_DOOR.gap),
  front: cm(WAYS.doorWideM + JAMBS + FRONT_LEAF_THICK),
  /** How wide a front door's own leaf is: jamb to jamb. */
  frontLeaf: cm(WAYS.doorWideM + FRONT_LEAF_THICK) - 0.01,
} as const;
