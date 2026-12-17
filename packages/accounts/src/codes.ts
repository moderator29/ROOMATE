/**
 * The emailed codes: made from a crypto source, stored only as a keyed hash.
 *
 * A four-digit code has ten thousand values, so a plain hash of it is no
 * secret at all: anyone holding the table could try them all in a blink.
 * The hash is therefore an HMAC under a pepper that lives only in the
 * route's environment (`AUTH_CODE_PEPPER`), never in the database, with a
 * fresh random salt per code and the purpose and address mixed in, so a
 * code for one address or purpose never matches another. The guessing that
 * is left is the online kind, and that is what the five-try limit is for.
 *
 * Nothing here logs. A code exists in clear only in this process's memory
 * and in the email.
 */

import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { ACCOUNT_TUNING } from '@roomate/content';

export type CodePurpose = 'signup' | 'reset' | 'reset_grant';

/** A fresh code, zero-padded: "0042" is as likely as "9137". */
export function newCode(digits: number = ACCOUNT_TUNING.codeDigits): string {
  return String(randomInt(0, 10 ** digits)).padStart(digits, '0');
}

/** A fresh salt for one stored code. */
export function newSalt(): string {
  return randomBytes(16).toString('base64url');
}

/** A one-time grant to set a new password: 32 random bytes. */
export function newGrant(): string {
  return randomBytes(32).toString('base64url');
}

/** The stored form of a code. */
export function hashCode(
  pepper: string,
  salt: string,
  purpose: CodePurpose,
  email: string,
  code: string,
): string {
  return createHmac('sha256', pepper)
    .update(`${purpose}\u0000${email}\u0000${salt}\u0000${code}`)
    .digest('hex');
}

/** Compares two stored hashes in constant time. */
export function hashesMatch(a: string, b: string): boolean {
  const left = Buffer.from(a, 'utf8');
  const right = Buffer.from(b, 'utf8');
  return left.length === right.length && timingSafeEqual(left, right);
}

/**
 * A network address as it is kept for rate limits: hashed under the
 * pepper, so the table never holds anybody's address.
 */
export function hashAddress(pepper: string, address: string): string {
  return createHmac('sha256', pepper).update(`ip\u0000${address}`).digest('hex').slice(0, 32);
}
