/**
 * The account routes as they run on Vercel (`api/auth/[action].ts`), wired
 * from the server environment.
 *
 * - `SUPABASE_URL`: the project address.
 * - `SUPABASE_SERVICE_ROLE_KEY`: the admin key, read here and handed to
 *   `supabase.ts`. Server only: never a `VITE_` variable, never logged.
 * - `SUPABASE_ANON_KEY`: the publishable key, for the password grant.
 * - `RESEND_API_KEY`: sends the code emails.
 * - `AUTH_CODE_PEPPER`: the secret codes and addresses are hashed under.
 *   Any long random string (`openssl rand -hex 32`); changing it voids
 *   every code in flight and nothing else.
 *
 * With any of them missing, every action answers 503 `unavailable` and the
 * account screens say accounts are not set up, rather than half working.
 *
 * Each request writes one JSON line: the action, its status and its time.
 */

import { randomInt } from 'node:crypto';
import { createAccountsRoute, type AccountsMetric } from './route.js';
import { resendMailer } from './resend.js';
import { supabaseAuthServer, supabaseCodeStore, supabaseDirectory } from './supabase.js';

function env(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value === undefined || value === '' ? undefined : value;
}

function writeMetric(metric: AccountsMetric): void {
  process.stdout.write(`${JSON.stringify({ event: 'accounts', ...metric })}\n`);
}

const UNAVAILABLE = JSON.stringify({ error: 'unavailable' });

function unavailable(): Promise<Response> {
  return Promise.resolve(
    new Response(UNAVAILABLE, {
      status: 503,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    }),
  );
}

function build(): (request: Request) => Promise<Response> {
  const url = env('SUPABASE_URL');
  const serviceKey = env('SUPABASE_SERVICE_ROLE_KEY');
  const publishableKey = env('SUPABASE_ANON_KEY');
  const resendKey = env('RESEND_API_KEY');
  const pepper = env('AUTH_CODE_PEPPER');
  if (
    url === undefined ||
    serviceKey === undefined ||
    publishableKey === undefined ||
    resendKey === undefined ||
    pepper === undefined
  ) {
    return unavailable;
  }
  const fetcher = (input: string, init: RequestInit): Promise<Response> => fetch(input, init);
  const target = { url: url.replace(/\/+$/, ''), serviceKey, publishableKey, fetch: fetcher };
  return createAccountsRoute({
    codes: supabaseCodeStore(target),
    directory: supabaseDirectory(target),
    auth: supabaseAuthServer(target),
    mailer: resendMailer(fetcher, resendKey),
    pepper,
    now: () => Date.now(),
    pick: (n) => randomInt(0, Math.max(1, n)),
    pause: (ms) =>
      new Promise((resolve) => {
        setTimeout(resolve, ms);
      }),
    metric: writeMetric,
  });
}

/** The handler `api/auth/[action].ts` exports. Built once per instance. */
export const accountsFetch = build();
