/**
 * The one queue of things a raccoon notices.
 *
 * With nobody talking he used to look about at random while a roommate
 * walked past his nose. Now somebody coming close, or starting something
 * nearby, goes in this queue; one at a time, he looks, and leaves it be.
 * A voice still comes first (`castActing.ts`).
 *
 * Plain code over where everybody is, with the clock handed in.
 */

import { NOTICE } from '@roomate/content';

/** One of the cast as the others see him. */
export interface Seen {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  /** The clip or action he is in the middle of, or null. */
  readonly doing: string | null;
}

interface Notice {
  readonly who: string;
  readonly from: number;
  readonly until: number;
}

interface Known {
  near: boolean;
  doing: string | null;
  /** When he was last worth a look. */
  looked: number;
}

/** Lying down (`ANIM_HINTS`' `lie`) or asleep he notices nobody. */
const ASLEEP = /^lie$|sleep|nap/;

export class Notices {
  private readonly known = new Map<string, Known>();
  private queue: Notice[] = [];
  /** Everything noticed so far, seen or only heard. */
  pricks = 0;

  /** One frame: whom he is looking at because of something just noticed, or null. */
  step(id: string, self: Seen, everybody: ReadonlyMap<string, Seen>, now: number): string | null {
    const asleep = self.doing !== null && ASLEEP.test(self.doing);
    for (const [who, spot] of everybody) {
      if (who === id) continue;
      const far = Math.hypot(spot.x - self.x, spot.z - self.z);
      const known = this.known.get(who);
      if (known === undefined) {
        /* Already there when he looked round first: nothing has happened. */
        this.known.set(who, {
          near: far < NOTICE.comesWithinMetres,
          doing: spot.doing,
          looked: -Infinity,
        });
        continue;
      }
      const came = !known.near && far < NOTICE.comesWithinMetres;
      const started =
        spot.doing !== null && spot.doing !== known.doing && far < NOTICE.startsWithinMetres;
      if (known.near ? far > NOTICE.goesBeyondMetres : came) known.near = !known.near;
      known.doing = spot.doing;
      if (asleep || (!came && !started) || now - known.looked < NOTICE.againSeconds) continue;
      known.looked = now;
      this.pricks += 1;
      const round = Math.atan2(spot.x - self.x, spot.z - self.z) - self.facing;
      if (Math.abs(Math.atan2(Math.sin(round), Math.cos(round))) > NOTICE.behind) continue;
      /* After whatever he is looking at already: one thing at a time. */
      const from = Math.max(now, this.queue.at(-1)?.until ?? now) + NOTICE.afterSeconds;
      const long = started ? NOTICE.startSeconds : NOTICE.passerSeconds;
      this.queue.push({ who, from, until: from + long });
    }
    if (this.queue.length === 0) return null;
    this.queue = asleep ? [] : this.queue.filter((one) => one.until > now);
    const first = this.queue[0];
    return first !== undefined && now >= first.from ? first.who : null;
  }
}
