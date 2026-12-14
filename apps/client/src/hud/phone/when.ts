/**
 * When a message was sent, as a phone writes it: the time today, the word
 * for yesterday, the date before that. Messages are between real people on
 * real clocks, so this is the device's time, not the flat's game clock.
 * Within the hour it is said as an age ("now", "12 min"), so a stamp never
 * sits beside the status bar's game hour as a second, different clock.
 */

import { t } from '@roomate/content';

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** Hours and minutes, two digits each, 24-hour: the same everywhere in the world. */
function clock(at: Date): string {
  return `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`;
}

/** The short time of a message, against `now`. */
export function messageTime(at: number, now: number): string {
  const minutes = Math.floor(Math.max(0, now - at) / 60_000);
  if (minutes < 1) return t('phone.ago.now');
  if (minutes < 60) return t('phone.ago.minutes', { count: minutes });
  const when = new Date(at);
  const today = new Date(now);
  if (sameDay(when, today)) return clock(when);
  const yesterday = new Date(now);
  yesterday.setDate(today.getDate() - 1);
  if (sameDay(when, yesterday)) return t('phone.day.yesterday');
  /* The player's own way of writing a date: day and month order differ around the world. */
  return new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' }).format(when);
}
