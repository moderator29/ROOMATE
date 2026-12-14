/**
 * What the "who's on" line says, on a desk, a counter or a place panel.
 * Short and plain: it is read at a glance on a phone held sideways.
 */

import { clockLabel } from '../city/venues.js';

export const AT_WORK_COPY = {
  onNow: 'On now',
  /** "Until 19:00", for the end of somebody's shift. */
  until: (minuteOfDay: number): string => `until ${clockLabel(minuteOfDay)}`,
  onBreak: 'on a break',
  /** A shut counter: who opens it, and when. */
  backAt: (name: string, minuteOfDay: number): string =>
    `Shut. ${name} is back at ${clockLabel(minuteOfDay)}.`,
} as const;
