/**
 * Which ground something stands on: one it is told, or the game clock's.
 *
 * `clock` is for anything opened over play. Daylight while the city's lamps
 * are off, ink while they are on (`LAMPS`, by the light's hour, which runs
 * ahead of the clock on a winter afternoon: `lightHour`), so a sheet pulled up at night is not a white flash over a dark street.
 * It is settled at the moment of opening and holds until it is opened again:
 * a sheet never turns over in the player's hands.
 *
 * `clock-live` keeps following the clock while it is open and eases across.
 * It is for the rare thing whose own picture turns with the hour: the map.
 */

import { useState } from 'react';
import { LAMPS } from '@roomate/content';
import { useGameStore } from '../game/store.ts';
import { lightHour } from '../world/winter/light.ts';
import type { Ground } from './Surface.tsx';

const DAY_MINUTES = 1440;

export type GroundAsk = Ground | 'clock' | 'clock-live';

/** The ground at a time of day, in minutes since midnight. */
export function groundAt(minuteOfDay: number): Ground {
  const clock = ((minuteOfDay % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
  /* Compared in minutes, with a hair's give: an hour through a division lands just short of the boundary. */
  const minute = lightHour(clock / 60) * 60 + 1e-6;
  return minute >= LAMPS.onHour * 60 || minute < LAMPS.offHour * 60 ? 'ink' : 'day';
}

/** What to spread on the element that is the ground. */
export interface GroundProps {
  readonly 'data-rm': Ground;
  /** Present where a change of ground is eased (`styles/system.css`). */
  readonly 'data-rm-live'?: '';
}

/**
 * Spread the answer on any element and everything of the kit inside stands on
 * that ground: `<div {...useGround('clock-live')}>`. `Sheet` and `Surface`
 * take the same words in their `ground` prop and call this themselves.
 *
 * `open` is for a thing that stays mounted while it is shut: the ground is
 * settled each time it turns true, and kept through the way out.
 */
export function useGround(ask: GroundAsk, open = true): GroundProps {
  /* A ground, not a time: this only renders again when the lamps change. */
  const now = useGameStore((game) => groundAt(game.clock.minuteOfDay));
  const [settled, setSettled] = useState<{ readonly open: boolean; readonly ground: Ground }>({
    open,
    ground: now,
  });
  if (settled.open !== open) setSettled({ open, ground: open ? now : settled.ground });
  if (ask === 'clock-live') return { 'data-rm': now, 'data-rm-live': '' };
  if (ask !== 'clock') return { 'data-rm': ask };
  return { 'data-rm': open && !settled.open ? now : settled.ground };
}
