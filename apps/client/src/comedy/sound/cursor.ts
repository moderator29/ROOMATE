/**
 * Which of a scene's sound moments are due, frame by frame, as its clock
 * runs: each moment once, when the clock passes it. A clock that jumps back
 * (the story looping, a scene restarting) or leaps forward (a seek, a tab
 * coming back from the background) is followed without firing anything in
 * between, so a burst of stale cues never plays at once.
 *
 * Pure, so it is tested without a speaker or a frame loop.
 */

import type { SoundMoment } from './timeline.ts';

/** The furthest the clock may move in one frame and still be heard as running: a slow phone's hitch is, a seek is not. */
export const CURSOR_LEAP_SECONDS = 2;

export class SoundCursor {
  readonly #moments: readonly SoundMoment[];
  #last: number | null = null;
  #next = 0;

  /** `moments` in time order, as the timeline builds them. */
  constructor(moments: readonly SoundMoment[]) {
    this.#moments = moments;
  }

  /** The moments the clock passed since the last call, now at `time` seconds. */
  advance(time: number): readonly SoundMoment[] {
    const last = this.#last;
    this.#last = time;
    if (last === null || time < last || time - last > CURSOR_LEAP_SECONDS) {
      this.#seek(time);
      return [];
    }
    const due: SoundMoment[] = [];
    while (this.#next < this.#moments.length) {
      const moment = this.#moments[this.#next];
      if (moment === undefined || moment.at > time) break;
      due.push(moment);
      this.#next += 1;
    }
    return due;
  }

  #seek(time: number): void {
    let i = 0;
    while (i < this.#moments.length && (this.#moments[i]?.at ?? Infinity) < time) i += 1;
    this.#next = i;
  }
}
