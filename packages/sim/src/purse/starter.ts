/**
 * The first purse rules: enough for the path from a button to a ledger line
 * to work end to end. The catalogue's price for an item, the wage for a
 * chore and the bonus for a clean day. The commerce rules replace and extend
 * these; the shape they keep is `rule.ts`.
 */

import { PURSE, buyable, isWorn } from '@roomate/content';
import type { PurseRule, PurseRules } from './rule.js';

/** An item from the catalogue, at the catalogue's price. */
const item: PurseRule = (ask, sight) => {
  const found = buyable(ask.id);
  if (found === undefined) return { ok: false, code: 'unknown' };
  if (!Number.isInteger(found.priceMinor) || found.priceMinor <= 0) {
    return { ok: false, code: 'invalid' };
  }
  // Something worn is owned once: a second of the same jacket is money gone.
  if (isWorn(ask.id)) {
    if (ask.count !== 1) return { ok: false, code: 'invalid' };
    if ((sight.owned[ask.id] ?? 0) > 0) return { ok: false, code: 'owned' };
  }
  return {
    ok: true,
    amountMinor: found.priceMinor * ask.count,
    label: found.name,
    grants: { [ask.id]: ask.count },
  };
};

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
  spend: { item },
  earn: { chore, 'day-bonus': dayBonus },
};
