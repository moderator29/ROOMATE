/**
 * Open or shut, on the sim clock.
 *
 * Hours are minutes since midnight. A venue that closes after midnight
 * (`closes` smaller than `opens`) is open across the turn of the day, which
 * is how a late bar keeps its hours. `null` hours mean the place never shuts.
 */

export interface NavHours {
  readonly opens: number;
  readonly closes: number;
}

export interface OpenState {
  readonly open: boolean;
  /** The minute of day it next opens or shuts; null when it never shuts. */
  readonly changesAt: number | null;
}

const DAY = 1440;

function wrap(minute: number): number {
  return ((minute % DAY) + DAY) % DAY;
}

export function isOpenAt(hours: NavHours | null, minuteOfDay: number): boolean {
  if (hours === null) return true;
  const now = wrap(minuteOfDay);
  if (hours.opens === hours.closes) return true;
  if (hours.opens < hours.closes) return now >= hours.opens && now < hours.closes;
  return now >= hours.opens || now < hours.closes;
}

export function openStateAt(hours: NavHours | null, minuteOfDay: number): OpenState {
  if (hours === null || hours.opens === hours.closes) return { open: true, changesAt: null };
  const open = isOpenAt(hours, minuteOfDay);
  return { open, changesAt: open ? hours.closes : hours.opens };
}
