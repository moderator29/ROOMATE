/**
 * The flat's two showcase bits: the ones a player is guaranteed to see,
 * rather than left to the desk's dice (`packages/sim` `comedy/showcase.ts`).
 *
 * - **The opening.** A new raccoon moves in at 14:00 (`CLOCK.startHour`),
 *   or has been there since "Breakfast" at eight.
 *   The strongest daytime bit the flat can cast fires within the first three
 *   real minutes, so the first thing a new player learns is that these
 *   raccoons are funny.
 * - **The night.** The founder's showcase, the 3am kitchen thief
 *   (`KITCHEN_3AM`), comes round on a fixed night rhythm, at a minute drawn
 *   from the flat's own seed, so it is never a fixed clock time and every
 *   machine agrees which minute it is.
 *
 * Both are bits from the library (`wave1.ts`) and land their ripple through
 * the desk like any other: bonds, grudges and the larder.
 */

export interface ShowcaseNight {
  /** The bit the night stages. */
  readonly bitId: string;
  /** The directed scene the game stages it with (`DirectedScene.id`). */
  readonly sceneId: string;
  /** The hour it may start from. */
  readonly hour: number;
  /** Minutes after `hour` its minute is drawn from, by seed and day. */
  readonly spreadMinutes: number;
  /**
   * The hour it stops waiting for that night. Until then it is owed: if the
   * player is out, or the flat busy, it plays the moment he is home. A night
   * missed stays owed for the next one. Inside the bit's own hours (1 to 5).
   */
  readonly untilHour: number;
  /** The first day it can come round on. Day 1's 3am is before a new player arrives. */
  readonly firstDay: number;
  /** Nights between one showing and the next being owed. */
  readonly everyDays: number;
}

export interface ShowcaseOpening {
  /** Tried in order; the first the flat can cast is played. */
  readonly bitIds: readonly string[];
  /** The day it belongs to: a new raccoon's first. */
  readonly day: number;
  /**
   * Sim minutes after the player's arrival it fires. 75 is just under two
   * real minutes at 90 seconds a sim hour (`CLOCK.secondsPerSimHour`).
   */
  readonly afterMinutes: number;
  /** Past this many minutes after arrival, a day-one flat lets it go. */
  readonly lateMinutes: number;
}

export const FLAT_SHOWCASE: { readonly night: ShowcaseNight; readonly opening: ShowcaseOpening } = {
  night: {
    bitId: 'midnight-thief',
    sceneId: 'kitchen-3am',
    hour: 3,
    spreadMinutes: 20,
    untilHour: 5,
    firstDay: 2,
    everyDays: 3,
  },
  opening: {
    /* The Boss Lady's stain inquiry first; then the fake chore; then the invisible cleaner. */
    bitIds: ['inspection', 'fake-chore', 'invisible-cleaner'],
    day: 1,
    afterMinutes: 75,
    /* Up to just before midnight: it waits for the coach's first two steps. */
    lateMinutes: 590,
  },
};
