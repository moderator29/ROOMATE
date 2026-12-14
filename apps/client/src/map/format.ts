/**
 * Distances, times and opening states, in the map's words.
 *
 * Every number is one the navigation package worked out; this only says it.
 * A straight-line distance is always "about", because it is not the way a
 * raccoon would walk (`docs/design/MAP.md` §4).
 */

import { CLOCK, clockLabel, formatNumber, t } from '@roomate/content';
import { openStateAt, type DestinationRecord, type DistanceBasis } from '@roomate/sim';

export function distanceLabel(metres: number, basis: DistanceBasis): string {
  const plain =
    metres < 1000
      ? t('nav.metres', { metres: formatNumber(Math.max(10, Math.round(metres / 10) * 10)) })
      : t('nav.km', { km: (Math.round(metres / 100) / 10).toFixed(1) });
  return basis === 'straight' ? t('nav.about', { distance: plain }) : plain;
}

export function minutesLabel(minutes: number): string {
  if (minutes < 1) return t('nav.min.under');
  const whole = Math.round(minutes);
  if (whole < 60) return t('nav.min', { minutes: formatNumber(whole) });
  return t('nav.hours', {
    hours: formatNumber(Math.floor(whole / 60)),
    minutes: formatNumber(whole % 60),
  });
}

export type OpenTone = 'open' | 'shut' | 'listed';

/** What the place's door says right now, and the tone it is drawn in. */
export function openingOf(
  record: DestinationRecord,
  minuteOfDay: number,
): { readonly tone: OpenTone; readonly text: string } {
  if (record.status === 'listed') return { tone: 'listed', text: t('map.listed') };
  if (record.status === 'closed') return { tone: 'shut', text: t('nav.private') };
  const state = openStateAt(record.hours, minuteOfDay);
  if (state.changesAt === null) return { tone: 'open', text: t('nav.open.always') };
  return state.open
    ? { tone: 'open', text: t('nav.open.until', { time: clockLabel(state.changesAt) }) }
    : { tone: 'shut', text: t('nav.shut.until', { time: clockLabel(state.changesAt) }) };
}

/**
 * The minute of day opening hours are read at.
 *
 * Before the sim clock has ever run it reads midnight on day one, which would
 * show every shop shut for no reason a player could see; until it starts, the
 * map reads the hour a day begins at, which is what the flat will say.
 */
export function mapMinute(clock: { readonly day: number; readonly minuteOfDay: number }): number {
  const started = clock.minuteOfDay > 0 || clock.day > CLOCK.startDay;
  return started ? clock.minuteOfDay : CLOCK.startHour * 60;
}
