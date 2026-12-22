/**
 * Every rule the server prices by: the wage for a chore, the bonus for a
 * clean day, and work (`work.ts`). The shape they keep is `rule.ts`. Buying
 * is not here: see `items/till.ts`.
 */

import { PURSE } from '@roomate/content';
import type { PurseRule, PurseRules } from './rule.js';
import { oddJobRule, rosterRule, shiftRule } from './work.js';

/** The wage for one finished chore. */
const chore: PurseRule = (ask) => {
  if (ask.count !== 1) return { ok: false, code: 'invalid' };
  return { ok: true, amountMinor: PURSE.choreWage, label: ask.id };
};

/**
 * The bonus for a sim day the flat stayed clean, paid once for that day of
 * that life, and once in a day of the purse's own: starting over brings day 1
 * round again and must not bring its bonus with it.
 *
 * The first life's keys carry no life, as they did before lives were counted.
 */
const dayBonus: PurseRule = (ask, sight) => {
  if (ask.count !== 1 || !/^day-[1-9][0-9]{0,4}$/.test(ask.id)) {
    return { ok: false, code: 'invalid' };
  }
  const inLife = sight.life === 1 ? '' : `life-${String(sight.life)}:`;
  return {
    ok: true,
    amountMinor: PURSE.dayBonus,
    label: ask.id,
    onceKey: `day-bonus:${inLife}${ask.id}`,
    oncePerDay: true,
  };
};

export const STARTER_PURSE_RULES: PurseRules = {
  spend: {},
  earn: {
    chore,
    'day-bonus': dayBonus,
    shift: shiftRule,
    'odd-job': oddJobRule,
    roster: rosterRule,
  },
};
