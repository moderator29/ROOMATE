/**
 * Distances, times and opening states, in the map's words.
 *
 * Every number is one the navigation package worked out; this only says it.
 * A straight-line distance is always "about", because it is not the way a
 * raccoon would walk (`docs/design/MAP.md` §4).
 */

import { CLOCK, clockLabel, formatNumber, t } from '@roomate/content';
import { openStateAt, type DestinationRecord, type DistanceBasis } from '@roomate/sim';
import { debugHour } from '../perf/stats.ts';
import { closedWords, districtOpen } from './closed.ts';
import type { DestinationStage } from '@roomate/content';

/** `tight` is for a chip, where "about" is one sign. */
export function distanceLabel(metres: number, basis: DistanceBasis, tight = false): string {
  const plain =
    metres < 1000
      ? t('nav.metres', { metres: formatNumber(Math.max(10, Math.round(metres / 10) * 10)) })
      : t('nav.km', { km: (Math.round(metres / 100) / 10).toFixed(1) });
  if (basis !== 'straight') return plain;
  return t(tight ? 'nav.about.tight' : 'nav.about', { distance: plain });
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

/** What a place not open to the player says about itself. */
export function stageWord(stage: DestinationStage): string {
  if (stage === 'planned') return t('map.listed');
  if (stage === 'locked') return t('nav.locked');
  if (stage === 'built') return t('nav.built');
  return t('nav.word.open');
}

export type OpenTone = 'open' | 'shut' | 'listed';

/** What the place's door says right now, and the tone it is drawn in. */
export function openingOf(
  record: DestinationRecord,
  minuteOfDay: number,
): { readonly tone: OpenTone; readonly text: string } {
  const closed = record.kind === 'district' ? closedWords(record.place) : null;
  if (closed !== null) return { tone: 'listed', text: closed.word };
  /* No street of its own yet, but homes to visit: that is not shut. */
  if (record.kind === 'district' && record.stage !== 'open' && districtOpen(record.place))
    return { tone: 'open', text: t('nav.doors.open') };
  if (record.stage === 'planned' || record.stage === 'built')
    return { tone: 'listed', text: stageWord(record.stage) };
  if (record.stage === 'locked') return { tone: 'shut', text: stageWord(record.stage) };
  const state = openStateAt(record.hours, minuteOfDay);
  if (state.changesAt === null) return { tone: 'open', text: t('nav.open.always') };
  return state.open
    ? { tone: 'open', text: t('nav.open.until', { time: clockLabel(state.changesAt) }) }
    : { tone: 'shut', text: t('nav.shut.until', { time: clockLabel(state.changesAt) }) };
}

/** The same, in one word for a list row: the panel carries the hours. */
export function openingWord(
  record: DestinationRecord,
  minuteOfDay: number,
): { readonly tone: OpenTone; readonly text: string } {
  const full = openingOf(record, minuteOfDay);
  if (record.stage !== 'open') return full;
  return { tone: full.tone, text: full.tone === 'open' ? t('nav.word.open') : t('nav.word.shut') };
}

/**
 * The minute of day opening hours are read at.
 *
 * Before the sim clock has ever run it reads midnight on day one, which would
 * show every shop shut for no reason a player could see; until it starts, the
 * map reads the hour a day begins at, which is what the flat will say, or the
 * hour a developer's address asks for (`?debug=1&hour=23`).
 */
export function mapMinute(
  clock: { readonly day: number; readonly minuteOfDay: number },
  asked: number | null = typeof window === 'undefined' ? null : debugHour(),
): number {
  const started = clock.minuteOfDay > 0 || clock.day > CLOCK.startDay;
  if (started) return clock.minuteOfDay;
  return Math.round((asked ?? CLOCK.startHour) * 60);
}

/** Every minute of the day at which some door opens or shuts, in order. */
export function openingEdges(records: readonly DestinationRecord[]): readonly number[] {
  const edges = records.flatMap(({ hours }) =>
    hours === null || hours.opens === hours.closes ? [] : [hours.opens, hours.closes],
  );
  return [...new Set(edges.map((edge) => edge % CLOCK.minutesPerDay))].sort((a, b) => a - b);
}

/**
 * The last minute at which a door changed: everything the map says about
 * opening hours is the same from there until the next one, so nothing that
 * reads this has to be drawn again in between.
 */
export function hoursStep(edges: readonly number[], minuteOfDay: number): number {
  return edges.filter((edge) => edge <= minuteOfDay).at(-1) ?? edges.at(-1) ?? 0;
}
