/**
 * Where the game opens on him: where he was put down, unless the night
 * showcase has just handed him back somewhere else.
 *
 * Leaving the game for another screen keeps the spot he is standing on
 * (`holdSpot`), so coming back is stepping back into the same picture and
 * not starting again at the door.
 */

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { MoverState } from '@roomate/sim';
import { useShowcase } from '../comedy/showcase/useShowcase.ts';
import { useLeaving } from '../ui/leaving.ts';
import { usePlace } from '../world/place/placeStore.ts';

export interface WhereHeOpens {
  readonly start: MoverState;
  /** Which handback put him there, or null when none did: his body is a new one after each. */
  readonly handback: number | null;
}

export function useWhereHeOpens(): WhereHeOpens {
  const landing = usePlace((s) => s.landing);
  const arrivals = usePlace((s) => s.arrivals);
  const left = useLeaving();
  useLayoutEffect(() => {
    if (left) usePlace.getState().holdSpot();
  }, [left]);

  /*
   * Handed back from the night showcase, he is where the thief ended until
   * the next crossing puts him somewhere else. One from before the game was
   * opened is a spot he has walked away from since, and counts for nothing.
   */
  const resume = useShowcase((s) => s.resume);
  const known = useRef(resume?.count ?? 0);
  const [resumed, setResumed] = useState<{ count: number; arrivals: number } | null>(null);
  const arrivalsNow = useRef(arrivals);
  arrivalsNow.current = arrivals;
  useEffect(() => {
    if (resume === null || resume.count === known.current) return;
    known.current = resume.count;
    setResumed({ count: resume.count, arrivals: arrivalsNow.current });
  }, [resume]);

  if (resume !== null && resumed?.count === resume.count && resumed.arrivals === arrivals) {
    return {
      start: { x: resume.at[0], z: resume.at[1], facing: Math.PI, speed: 0 },
      handback: resume.count,
    };
  }
  return {
    start: { x: landing.x, z: landing.z, facing: landing.facing, speed: 0 },
    handback: null,
  };
}
