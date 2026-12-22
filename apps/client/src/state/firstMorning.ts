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

/** Set on the device by the first morning's own spec, and heard only by a dev server. */
const TRIED = 'roomate.try.breakfast';

/**
 * Whether it is on: for everybody (`BREAKFAST_OPENS`), in a build made with it
 * on (`VITE_BREAKFAST=on`), or on a dev server for a page that asks. Nothing a
 * player can type or open turns it on.
 */
function breakfastOn(): boolean {
  if (BREAKFAST_OPENS || import.meta.env['VITE_BREAKFAST'] === 'on') return true;
  return (
    import.meta.env.DEV &&
    typeof localStorage !== 'undefined' &&
    localStorage.getItem(TRIED) === 'on'
  );
}

export function breakfastWaits(): boolean {
  if (!breakfastOn() || inCompany()) return false;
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
