/**
 * What the front door says about the player's life, read from the saves:
 * the line under Continue, the Flat 3B card and the nights-in-a-row card.
 *
 * Pure, so every line is tested. Nothing here is estimated: a player with no
 * saved day sees the honest empty states (`front.flat.new`,
 * `front.streak.none`), never a made-up number.
 */

import { ECONOMY, PHASE_LABEL, formatCoins, formatPercent, frontLine } from '@roomate/content';
import { clockPhase, daysUntilRent, type DailyStreak } from '@roomate/sim';
import type { FlatSave } from '../state/flatSave.ts';

export interface FrontGlance {
  /** The gold key: Continue for a player with a day saved, Start otherwise. */
  readonly primary: 'continue' | 'start';
  /** The line under the gold key. */
  readonly line: string;
  /** The Flat 3B card's lines, first is the strongest. */
  readonly flat: readonly string[];
  /** Whether rent wants attention: the card's accent turns warm. */
  readonly rentWarning: boolean;
  /** The nights card: the count line, then the best or what is next. */
  readonly nights: readonly string[];
}

export interface GlanceInput {
  readonly name: string;
  readonly created: boolean;
  readonly save: FlatSave | null;
  readonly streak: DailyStreak;
}

function rentLines(save: FlatSave): { readonly line: string; readonly warning: boolean } {
  const { clock, household } = save;
  const lastDue = Math.floor(clock.day / ECONOMY.rentEveryDays) * ECONOMY.rentEveryDays;
  if (lastDue > household.rentPaidThroughDay) {
    return {
      line: frontLine(lastDue === clock.day ? 'front.flat.rentDue' : 'front.flat.rentLate'),
      warning: true,
    };
  }
  if (household.rentPaidThroughDay > 0) {
    return {
      line: frontLine('front.flat.rentPaid', { day: household.rentPaidThroughDay }),
      warning: false,
    };
  }
  /* No rent day has come yet: say when the first one is. */
  return { line: nextUp(save), warning: false };
}

function nextUp(save: FlatSave): string {
  const days = daysUntilRent(save.clock);
  if (days <= 0) return frontLine('front.next.rentToday');
  if (days === 1) return frontLine('front.next.rentTomorrow');
  return frontLine('front.next.rentIn', { days });
}

export function frontGlance({ name, created, save, streak }: GlanceInput): FrontGlance {
  const nights =
    streak.current > 0
      ? [
          frontLine('front.streak.count', { days: streak.current }),
          frontLine('front.streak.best', { best: Math.max(streak.best, streak.current) }),
        ]
      : [frontLine('front.streak.none')];

  if (save === null) {
    return {
      primary: created ? 'continue' : 'start',
      line: created ? frontLine('front.continue.fresh', { name }) : frontLine('front.start.line'),
      flat: [frontLine('front.flat.new')],
      rentWarning: false,
      nights,
    };
  }

  const phase = PHASE_LABEL[clockPhase(save.clock)].toLowerCase();
  const rent = rentLines(save);
  return {
    primary: 'continue',
    line: frontLine('front.continue.line', { day: save.clock.day, phase, name }),
    flat: [
      rent.line,
      frontLine('front.flat.tidy', { percent: formatPercent(save.household.cleanliness) }),
      frontLine('front.flat.balance', { amount: formatCoins(save.household.balance) }),
    ],
    rentWarning: rent.warning,
    nights: streak.current > 0 ? nights : [nights[0] ?? '', nextUp(save)],
  };
}
