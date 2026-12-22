/**
 * Where the raccoon is, told to the story.
 *
 * "Go to the market hall" has to end however the player gets there, and a
 * place in ROOMATE is reached four ways: through a door into an interior,
 * up to a counter on the pavement, on foot along the street to a doorstep
 * or the square, and by a journey that puts the raccoon down outside. Each
 * of them is reported here as the same `arrived` event; the simulation
 * decides whether it was the one the objective was waiting for.
 *
 * One rule is the player's, not the system's: if the objective asks for the
 * place the raccoon is already standing in, it counts at once. A player who
 * walked to the market before the mission said so should not have to walk
 * away and back to prove it.
 */

import { useEffect, useRef } from 'react';
import {
  CHAPTERS,
  SEED_DISTRICT,
  STORY_ARRIVE_M,
  STORY_ARRIVE_POLL_MS,
  type VenueDef,
} from '@roomate/content';
import { currentObjective } from '@roomate/sim';
import { targetFor } from '../../map/travelWorld.ts';
import { useTravel } from '../../map/travelStore.ts';
import { useStorySave } from '../../state/storySave.ts';
import { tellStory } from './bus.ts';

export interface StoryWhereabouts {
  readonly place: string;
  /** The raccoon, read on each poll. */
  readonly at: { readonly current: { readonly x: number; readonly z: number } };
  /** The counter in reach, if any. */
  readonly counter: VenueDef | null;
  /** At the wheel, driving past a doorstep is not arriving at it. */
  readonly driving: boolean;
}

export function useStoryWhereabouts({ place, at, counter, driving }: StoryWhereabouts): void {
  const objective = useStorySave((s) => currentObjective(s.story, CHAPTERS));
  const opened = useStorySave((s) => s.story.active?.opened ?? false);
  const wanted = objective?.kind === 'arrive' && opened ? objective.place : null;
  const counterPlace = counter?.place ?? null;

  /* Through a door: the interior is the place. */
  useEffect(() => {
    tellStory({ type: 'arrived', place });
  }, [place, wanted]);

  /* Up to a counter on the pavement: the shop is the place. */
  useEffect(() => {
    if (counterPlace !== null) tellStory({ type: 'arrived', place: counterPlace });
  }, [counterPlace, wanted]);

  /*
   * By a journey: the place chosen, not the doorstep it put you on. Heard on
   * the store itself rather than through a render, because the Go sheet puts
   * the arrival away in the same moment it lands and a render can miss it.
   */
  useEffect(
    () =>
      useTravel.subscribe((now, before) => {
        const journey = now.journey;
        if (journey?.phase !== 'arrived' || before.journey?.phase === 'arrived') return;
        tellStory({ type: 'arrived', place: journey.plan.to });
      }),
    [],
  );

  /* On foot along the street, to a doorstep or the square. */
  const spot = useRef<{ x: number; z: number } | null>(null);
  useEffect(() => {
    spot.current = null;
    if (driving || wanted === null || place !== SEED_DISTRICT) return;
    const target = targetFor(wanted);
    if (target === null || target.place !== SEED_DISTRICT) return;
    spot.current = { x: target.landing.x, z: target.landing.z };
    const tick = (): void => {
      const there = spot.current;
      if (there === null) return;
      const here = at.current;
      if (Math.hypot(there.x - here.x, there.z - here.z) <= STORY_ARRIVE_M) {
        tellStory({ type: 'arrived', place: wanted });
      }
    };
    tick();
    const timer = window.setInterval(tick, STORY_ARRIVE_POLL_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [wanted, place, at, driving]);
}
