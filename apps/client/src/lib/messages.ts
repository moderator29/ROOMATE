/**
 * Turning a server's answer into a sentence a player can act on.
 *
 * Two rules, and they pull in opposite directions, so they are written down
 * here rather than decided again on each screen.
 *
 * 1. **An authentication failure is never shown raw.** A sign-in error can
 *    carry a provider's wording, a URL or a hint about whether an address
 *    has an account. Every one of them is mapped to a line in the copy
 *    table, so a player reads ROOMATE and a stranger learns nothing.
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

/** The kinds of account failure the screens tell apart. */
type AuthFailure =
  | 'credentials'
  | 'exists'
  | 'confirm'
  | 'rate'
  | 'network'
  | 'email'
  | 'password'
  | 'generic';

const FAILURE_COPY = {
  credentials: 'account.error.credentials',
  exists: 'account.error.exists',
  confirm: 'account.error.confirm',
  rate: 'account.error.rate',
  network: 'account.error.network',
  email: 'account.error.email',
  password: 'account.error.password',
  generic: 'account.error.generic',
} as const;

const RETRYABLE: ReadonlySet<AuthFailure> = new Set<AuthFailure>(['rate', 'network', 'generic']);

/**
 * Which failure a Supabase auth error is.
 *
 * `code` is the stable field — the message is prose and changes between
 * releases — so the code is read first and the message only as a fallback
 * for the few errors that carry no code.
 */
function failureOf(code: string | undefined, message: string): AuthFailure {
  switch (code) {
    case 'invalid_credentials':
      return 'credentials';
    case 'user_already_exists':
    case 'email_exists':
      return 'exists';
    case 'email_not_confirmed':
      return 'confirm';
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'rate';
    case 'validation_failed':
    case 'email_address_invalid':
      return 'email';
    case 'weak_password':
      return 'password';
    default:
      break;
  }
  const lower = message.toLowerCase();
  if (lower.includes('failed to fetch') || lower.includes('network')) return 'network';
  if (lower.includes('rate limit')) return 'rate';
  if (lower.includes('already registered')) return 'exists';
  if (lower.includes('confirm')) return 'confirm';
  if (lower.includes('invalid login')) return 'credentials';
  return 'generic';
}

/** The one line a screen shows when an account call fails. */
export function authRefusal(error: { code?: string | undefined; message: string }): Refusal {
  const failure = failureOf(error.code, error.message);
  return { message: t(FAILURE_COPY[failure]), retryable: RETRYABLE.has(failure) };
}

/** The refusal shown when this build has no account server configured. */
export function unconfiguredRefusal(): Refusal {
  return { message: t('account.error.unconfigured'), retryable: false };
}
