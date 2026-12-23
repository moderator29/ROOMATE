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
