/**
 * A journey, filmed: the walk shot while it plays, the arrive shot when it
 * lands, and the raccoon walking itself when the landing is on this street.
 *
 * Reads the travel store and writes the director; it changes nothing about
 * the journey. The fare, the minutes and the landing are `travelStore`'s,
 * and a skip still settles all three at once.
 *
 * Indoors there is no shot. The flat's walls are cut for one bearing, so a
 * low camera behind the raccoon would stand outside the building.
 */

import { useEffect } from 'react';
import { STORY_ARRIVE_HOLD_MS } from '@roomate/content';
import { targetFor } from '../../map/travelWorld.ts';
import { useTravel } from '../../map/travelStore.ts';
import { useStoryDirector, type StoryPoint } from './director.ts';
import { walkable } from './steer.ts';

export function useStoryTravel(
  place: string,
  outdoors: boolean,
  at: { readonly current: StoryPoint },
): void {
  /* Behind the far door already, there is no walk to film. */
  const travelling = useTravel((s) => s.journey?.phase === 'travelling' && !s.ahead);
  const to = useTravel((s) => s.journey?.plan.to ?? null);
  const arrival = useTravel((s) => s.arrival);

  useEffect(() => {
    const director = useStoryDirector.getState();
    if (!travelling || to === null || !outdoors) {
      if (director.shot === 'walk') director.clear();
      return;
    }
    const target = targetFor(to);
    const goal: StoryPoint | null =
      target !== null && target.place === place
        ? { x: target.landing.x, z: target.landing.z }
        : null;
    const walk = goal !== null && walkable(at.current, goal) ? goal : null;
    director.cue('walk', goal, walk);
  }, [travelling, to, place, outdoors, at]);

  useEffect(() => {
    if (arrival === null || !outdoors) return undefined;
    useStoryDirector.getState().cue('arrive');
    const timer = window.setTimeout(() => {
      if (useStoryDirector.getState().shot === 'arrive') useStoryDirector.getState().clear();
    }, STORY_ARRIVE_HOLD_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [arrival, outdoors]);

  useEffect(
    () => () => {
      useStoryDirector.getState().clear();
    },
    [],
  );
}
