/**
 * The browser's side of `/api/auth/*`: one call per action, every answer
 * parsed before it is trusted, every failure turned into one line of copy.
 *
 * Same origin as the game, so no keys travel and nothing here needs one.
 * The only token sent is the player's own access token, and only to the two
 * username actions.
 */

import { t } from '@roomate/content';
import { accountErrorAnswer, type AccountAction, type AccountErrorAnswer } from '@roomate/shared';
import type { z } from 'zod';
import type { Refusal } from '../lib/messages.ts';

export type ApiResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly error: AccountErrorAnswer; readonly refusal: Refusal };

/** The line a player reads for a route's refusal. */
export function refusalFor(error: AccountErrorAnswer): Refusal {
  switch (error.error) {
    case 'code':
      return {
        message:
          error.triesLeft !== undefined && error.triesLeft <= 3
            ? t('account.error.codeTries', { n: error.triesLeft })
            : t('account.error.code'),
        retryable: false,
      };
    case 'expired':
      return { message: t('account.error.expired'), retryable: false };
    case 'credentials':
      return { message: t('account.error.credentials'), retryable: false };
    case 'weakPassword':
      return { message: t('account.error.weakPassword'), retryable: false };
    case 'rate':
      return {
        message:
          error.retryAfterS !== undefined && error.retryAfterS <= 120
            ? t('account.error.rateFor', { s: error.retryAfterS })
            : t('account.error.rate'),
        retryable: true,
      };
    case 'signedOut':
      return { message: t('account.error.signedOut'), retryable: false };
    case 'unavailable':
      return { message: t('account.error.unconfigured'), retryable: false };
    case 'taken':
      return { message: t('account.username.takenBare'), retryable: false };
    case 'invalid':
    case 'server':
      return { message: t('account.error.generic'), retryable: true };
  }
}

const NETWORK: AccountErrorAnswer = { error: 'server' };

/** Posts one action and parses the answer with `schema`. Never throws. */
export async function callAccounts<S extends z.ZodType>(
  action: AccountAction,
  body: object,
  schema: S,
  token?: string,
): Promise<ApiResult<z.infer<S>>> {
  let response: Response;
  try {
    response = await fetch(`/api/auth/${action}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(token === undefined ? {} : { authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify(body),
      credentials: 'same-origin',
    });
  } catch {
    return {
      ok: false,
      error: NETWORK,
      refusal: { message: t('account.error.network'), retryable: true },
    };
  }
  let raw: unknown = null;
  try {
    raw = await response.json();
  } catch {
    raw = null;
  }
  if (response.ok) {
    const parsed = schema.safeParse(raw);
    if (parsed.success) return { ok: true, data: parsed.data };
    return { ok: false, error: NETWORK, refusal: refusalFor(NETWORK) };
  }
  const refused = accountErrorAnswer.safeParse(raw);
  /*
   * Only a bare 404 is a build without the route (a static preview, plain
   * Vite). A bare 5xx is a blip on the way, and worth another go.
   */
  const error: AccountErrorAnswer = refused.success
    ? refused.data
    : response.status === 404
      ? { error: 'unavailable' }
      : NETWORK;
  return { ok: false, error, refusal: refusalFor(error) };
}
