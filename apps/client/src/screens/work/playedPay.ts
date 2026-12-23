/**
 * What a played shift is for, and how many of its kind are left today, as
 * the start card says it. Asked as he clocks on and kept for that run: once
 * it is finished there is one fewer, and his slip is about the one he did.
 */

import {
  GAME_KIT_COPY,
  WORK,
  formatCoinsFull,
  formatNumber,
  type PlayedFor,
  type ShiftDef,
} from '@roomate/content';
import { wageAt } from '@roomate/sim';
import { useWork } from './workStore.ts';

export interface PlayedPay {
  readonly playedFor: PlayedFor;
  readonly left: { readonly paid: number; readonly practice: number };
}

/**
 * The one place that asks. Every shift that can be started today is paid, so
 * that is the answer; whoever pays will give it here instead.
 */
export function playedPayNow(today: number): PlayedPay {
  const { day, shiftsToday } = useWork.getState();
  const worked = day === today ? shiftsToday : 0;
  return {
    playedFor: 'paid',
    left: { paid: Math.max(0, WORK.shiftsPerDay - worked), practice: 0 },
  };
}

/** The line over the start button. Each is a way to play, none a telling-off. */
export function payLine({ playedFor, left }: PlayedPay, shift: ShiftDef, here: number): string {
  return GAME_KIT_COPY.playedFor[playedFor]
    .replace('{wage}', formatCoinsFull(wageAt(shift, here)))
    .replace('{left}', formatNumber(playedFor === 'practice' ? left.practice : left.paid));
}
