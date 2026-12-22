/**
 * Whether a new raccoon's day one begins with "Breakfast", and so at eight.
 *
 * It does when he is alone, and there is nothing yet: no day saved, no
 * comedy, no story begun, and the morning not already gone. Everybody else keeps the arrival they have always
 * had, in the afternoon (`CLOCK.startHour`), when all of the flat is up:
 * two people who start a flat together, and whoever has played before.
 *
 * One answer for everything that shows the hour before the flat has run,
 * so the map, the street and the flat never disagree about what time it is.
 */

import { BREAKFAST_HOUR, BREAKFAST_OPENS, CLOCK } from '@roomate/content';
import { createClock, type SimClock } from '@roomate/sim';
import { useGameStore } from '../game/store.ts';
import { inCompany } from './company.ts';
import { useComedy } from './comedy.ts';
import { readFlatSave } from './flatSave.ts';
import { useStorySave } from './storySave.ts';

export function breakfastWaits(): boolean {
  if (!BREAKFAST_OPENS || inCompany()) return false;
  const { story } = useStorySave.getState();
  const { day, minuteOfDay } = useGameStore.getState().clock;
  return (
    day === CLOCK.startDay &&
    minuteOfDay < CLOCK.phaseStart.afternoon * 60 &&
    story.active === null &&
    story.done.length === 0 &&
    useComedy.getState().soloFlat === null &&
    readFlatSave() === null
  );
}

/** The clock a day nobody has lived yet begins at. */
export function dayOneClock(): SimClock {
  return createClock(CLOCK.startDay, breakfastWaits() ? BREAKFAST_HOUR : CLOCK.startHour);
}
