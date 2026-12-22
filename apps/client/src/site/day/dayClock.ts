/**
 * The page is one day, and scroll is time.
 *
 * Each stop in `STOPS` is a section with an hour. This module measures
 * where the sections sit, once per layout change, and turns the scroll
 * position into a time of day and back. One passive listener feeds one
 * store; nothing here writes to the page.
 */

import { create } from 'zustand';
import { STOPS, type StopId } from '../copy/landing.ts';

const FIRST = STOPS[0].at;
const LAST = STOPS[STOPS.length - 1]?.at ?? FIRST;

export const DAY_START = FIRST;
export const DAY_END = LAST;

export interface DayState {
  /** Minutes after midnight, whole. */
  readonly minutes: number;
  readonly stop: StopId;
}

export const useDay = create<DayState>(() => ({ minutes: FIRST, stop: STOPS[0].id }));

export interface Mark {
  readonly id: StopId;
  readonly at: number;
  readonly top: number;
}

/** The time at a scroll position, given where each stop's section begins. */
export function timeAt(marks: readonly Mark[], y: number): { minutes: number; stop: StopId } {
  const first = marks[0];
  if (first === undefined) return { minutes: FIRST, stop: STOPS[0].id };
  let from = first;
  for (const mark of marks) {
    if (mark.top > y) {
      const span = mark.top - from.top;
      const t = span <= 0 ? 0 : Math.min(1, Math.max(0, (y - from.top) / span));
      return { minutes: Math.round(from.at + (mark.at - from.at) * t), stop: from.id };
    }
    from = mark;
  }
  return { minutes: from.at, stop: from.id };
}

/** The scroll position for a time of day: the inverse of `timeAt`. */
export function scrollAt(marks: readonly Mark[], minutes: number): number {
  const first = marks[0];
  if (first === undefined) return 0;
  let from = first;
  for (const mark of marks) {
    if (mark.at > minutes) {
      const t = Math.max(0, (minutes - from.at) / (mark.at - from.at));
      return from.top + (mark.top - from.top) * t;
    }
    from = mark;
  }
  return from.top;
}

export function clockText(minutes: number): string {
  const day = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(day / 60)).padStart(2, '0')}:${String(day % 60).padStart(2, '0')}`;
}

let marks: readonly Mark[] = [];

function measure(): void {
  const next: Mark[] = [];
  for (const stop of STOPS) {
    const node = document.getElementById(stop.id);
    if (node === null) continue;
    next.push({ id: stop.id, at: stop.at, top: node.getBoundingClientRect().top + window.scrollY });
  }
  marks = next;
}

function read(): void {
  const next = timeAt(marks, window.scrollY + 2);
  const now = useDay.getState();
  if (now.minutes !== next.minutes || now.stop !== next.stop) useDay.setState(next);
}

/** Moves the page to a time of day, straight away: it follows a finger. */
export function goToTime(minutes: number): void {
  window.scrollTo({ top: scrollAt(marks, minutes), behavior: 'instant' });
}

/** The stop before or after a scroll position, or null at either end of the day. */
export function stopFrom(marks: readonly Mark[], y: number, way: 1 | -1): Mark | null {
  const all = way === 1 ? marks : [...marks].reverse();
  return all.find((mark) => (way === 1 ? mark.top > y + 2 : mark.top < y - 2)) ?? null;
}

/** Moves the page one stop on or back, for the arrow keys. */
export function goToStop(way: 1 | -1): void {
  const next = stopFrom(marks, window.scrollY, way);
  if (next !== null) window.scrollTo({ top: Math.ceil(next.top), behavior: 'instant' });
}

export function startDay(): () => void {
  let frame = 0;
  const onScroll = (): void => {
    if (frame !== 0) return;
    frame = window.requestAnimationFrame(() => {
      frame = 0;
      read();
    });
  };
  const onLayout = new ResizeObserver(() => {
    measure();
    onScroll();
  });
  measure();
  read();
  onLayout.observe(document.body);
  window.addEventListener('scroll', onScroll, { passive: true });
  return () => {
    onLayout.disconnect();
    window.removeEventListener('scroll', onScroll);
    window.cancelAnimationFrame(frame);
  };
}
