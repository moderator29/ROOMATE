/**
 * Turning a server's answer into a sentence a player can act on.
 *
 * Two rules, and they pull in opposite directions, so they are written down
 * here rather than decided again on each screen.
 *
 * 1. **An authentication failure is never shown raw.** A sign-in error can
 *    carry a provider's wording, a URL or a hint about whether an address
 *    has an account. The account routes answer with a code only, and each
 *    code is one line of copy (`auth/api.ts`), so a player reads ROOMATE
 *    and a stranger learns nothing.
 * 2. **A money refusal is shown exactly as the database wrote it.** The
 *    three audited functions refuse in words a player can act on — how much
 *    was needed and how much was held — and softening those would be the
 *    one place humour or vagueness must never go. Anything that is not a
 *    known refusal falls back on the plain generic line.
 */

import { t } from '@roomate/content';

/** What a failed call hands a screen: one line, already translated. */
export interface Refusal {
  readonly message: string;
  /** True when going again might work: the button offers a retry. */
  readonly retryable: boolean;
}

/** The shapes the money functions refuse in. Anything else is not shown. */
const MONEY_REFUSALS: readonly RegExp[] = [
  /^not enough Coin: \d+ needed, \d+ held$/,
  /^cannot send Coin to yourself$/,
  /^amount must be positive$/,
  /^you do not own .+$/,
  /^no such item for sale: .+$/,
  /^no such item: .+$/,
  /^no such roommate$/,
  /^not signed in$/,
];

/** True when the database's own sentence is fit for a player to read. */
export function isMoneyRefusal(message: string): boolean {
  return MONEY_REFUSALS.some((shape) => shape.test(message.trim()));
}

/**
 * A refusal from `buy_item`, `sell_item` or `send_coin`.
 *
 * The function's own sentence when it is one of the eight refusals those
 * functions are tested against; the plain generic line otherwise, because an
 * internal message is not a receipt.
 */
export function moneyRefusal(message: string | undefined): Refusal {
  if (message !== undefined && isMoneyRefusal(message)) {
    return { message: message.trim(), retryable: false };
  }
  return { message: t('account.error.generic'), retryable: true };
}

/** The refusal shown when this build has no account server configured. */
export function unconfiguredRefusal(): Refusal {
  return { message: t('account.error.unconfigured'), retryable: false };
}
