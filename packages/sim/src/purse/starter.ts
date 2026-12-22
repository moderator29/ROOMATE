/**
 * The first earning rules: the wage for a chore and the bonus for a clean
 * day. Enough for the path from a button to a ledger line to work end to
 * end; the shape they keep is `rule.ts`. Buying is not here: see
 * `items/till.ts`.
 */

import { PURSE } from '@roomate/content';
import type { PurseRule, PurseRules } from './rule.js';

/** The wage for one finished chore. */
const chore: PurseRule = (ask) => {
  if (ask.count !== 1) return { ok: false, code: 'invalid' };
  return { ok: true, amountMinor: PURSE.choreWage, label: ask.id };
};

/** The bonus for a sim day the flat stayed clean, paid once for that day. */
const dayBonus: PurseRule = (ask) => {
  if (ask.count !== 1 || !/^day-[1-9][0-9]{0,4}$/.test(ask.id)) {
    return { ok: false, code: 'invalid' };
  }
  return {
    ok: true,
    amountMinor: PURSE.dayBonus,
    label: ask.id,
    onceKey: `day-bonus:${ask.id}`,
  };
};

export const STARTER_PURSE_RULES: PurseRules = {
  spend: {},
  earn: { chore, 'day-bonus': dayBonus },
};
