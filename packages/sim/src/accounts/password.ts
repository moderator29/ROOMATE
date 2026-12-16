/**
 * How strong a new password looks, for the hint under the box.
 *
 * A hint, not a rule: the only rule is the length (`ACCOUNT_TUNING`). The
 * score rewards length first and variety second, and marks down the
 * passwords everybody tries first.
 */

import { ACCOUNT_TUNING } from '@roomate/content';

export type PasswordStrength = 'short' | 'weak' | 'okay' | 'strong';

const COMMON = [
  'password',
  'qwerty',
  'letmein',
  'welcome',
  'iloveyou',
  'abc123',
  'monkey',
  'dragon',
  'football',
  'roomate',
  'raccoon',
];

/**
 * Too long for the stored hash, which reads 72 bytes and no more. Bytes, not
 * characters: an accented letter or a symbol can take two to four.
 */
export function passwordTooLong(password: string): boolean {
  return new TextEncoder().encode(password).length > ACCOUNT_TUNING.passwordMax;
}

function varieties(password: string): number {
  return [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((kind) => kind.test(password)).length;
}

function isRun(password: string): boolean {
  if (/^(.)\1+$/.test(password)) return true;
  return (
    '01234567890123456789'.includes(password) ||
    'abcdefghijklmnopqrstuvwxyz'.includes(password.toLowerCase())
  );
}

/** The hint for a password as it is being typed. */
export function passwordStrength(password: string): PasswordStrength {
  if (password.length < ACCOUNT_TUNING.passwordMin) return 'short';
  const lower = password.toLowerCase();
  if (isRun(password) || COMMON.some((word) => lower.includes(word))) return 'weak';
  const score = Math.min(password.length - ACCOUNT_TUNING.passwordMin, 6) + varieties(password) * 2;
  if (score >= 10) return 'strong';
  if (score >= 6) return 'okay';
  return 'weak';
}
