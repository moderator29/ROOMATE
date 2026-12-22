/**
 * Time passing for a raccoon who is looking at something other than a room:
 * the map, for one. The clock, his needs and the flat's own running costs move
 * by the same rules the flat runs on (`stepNeeds`, `stepHousehold`), so a
 * minute watched is a minute lived.
 */

import { grimySanityDrain, stepHousehold, type HouseholdEvent } from '../economy/household.js';
import type { HouseholdState } from '../interact/interact.js';
import { stepNeeds, type Needs } from '../needs/needs.js';
import { advanceMinutes, type SimClock } from './clock.js';

/** The part of a day that runs whoever is watching. */
export interface PassingDay {
  readonly clock: SimClock;
  readonly needs: Needs;
  readonly household: HouseholdState;
}

export interface PassedTime {
  readonly day: PassingDay;
  /** What the flat had to say about it: the rent, the dirt. */
  readonly events: readonly HouseholdEvent[];
}

/** The day `minutes` later, with `occupants` raccoons living in the flat, the player included. */
export function passTime(day: PassingDay, minutes: number, occupants: number): PassedTime {
  if (!(minutes > 0)) return { day, events: [] };
  const hours = minutes / 60;
  const clock = advanceMinutes(day.clock, minutes);
  const needs = stepNeeds(day.needs, hours, {
    gainPerHour: { sanity: -grimySanityDrain(day.household) },
  });
  const house = stepHousehold(day.household, hours, occupants, clock, day.clock.day);
  return { day: { clock, needs, household: house.household }, events: house.events };
}
