/**
 * The early-access route, written against plain `Request` and `Response` so
 * it runs as a Vercel function and under test without a server.
 *
 *   POST /api/waitlist   { email, source }  -> 202, always the same answer,
 *                        so the list never says who is already on it.
 *   GET  /api/waitlist?confirm=<token>      -> 303 back to the landing.
 *
 * The database holds only a hash of each token. The email is sent through
 * Resend with the key the environment holds; nothing here logs an address.
 */

import { createHash, randomBytes } from 'node:crypto';
import { ConfirmToken, WaitlistJoin } from './schema.js';

export interface WaitlistEnv {
  readonly supabaseUrl: string;
  readonly serviceKey: string;
  readonly resendKey: string;
  readonly from: string;
}

export interface WaitlistDeps {
  readonly env: () => WaitlistEnv | undefined;
  readonly fetch: typeof fetch;
}

const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8' };
/** Landing anchors the website reads to show the result of a confirmation. */
export const CONFIRMED_AT = '/#s-early-confirmed';
export const EXPIRED_AT = '/#s-early-expired';

function reply(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

async function rpc(
  deps: WaitlistDeps,
  env: WaitlistEnv,
  name: string,
  args: Record<string, string>,
): Promise<unknown> {
  const response = await deps.fetch(`${env.supabaseUrl}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: {
      ...JSON_HEADERS,
      apikey: env.serviceKey,
      authorization: `Bearer ${env.serviceKey}`,
    },
    body: JSON.stringify(args),
  });
  if (!response.ok) throw new Error(`rpc ${name} ${String(response.status)}`);
  return response.json();
}

function letter(link: string): { subject: string; html: string; text: string } {
  const line = 'One tap and you are on the list for ROOMATE.';
  return {
    subject: 'Confirm your early access to ROOMATE',
    text: `${line}\n\nConfirm: ${link}\n\nNot you? Ignore this and nothing happens.`,
    html: `<p>${line}</p><p><a href="${link}">Confirm my early access</a></p><p>Not you? Ignore this and nothing happens.</p>`,
  };
}

async function join(request: Request, deps: WaitlistDeps, env: WaitlistEnv): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return reply(400, { error: 'bad-request' });
  }
  const parsed = WaitlistJoin.safeParse(body);
  if (!parsed.success) return reply(400, { error: 'bad-email' });
  const token = randomBytes(32).toString('base64url');
  const send = await rpc(deps, env, 'waitlist_request', {
    p_email: parsed.data.email,
    p_token_hash: hashToken(token),
    p_source: parsed.data.source,
  });
  if (send === true) {
    const origin = new URL(request.url).origin;
    const link = `${origin}/api/waitlist?confirm=${token}`;
    const mail = await deps.fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { ...JSON_HEADERS, authorization: `Bearer ${env.resendKey}` },
      body: JSON.stringify({ from: env.from, to: [parsed.data.email], ...letter(link) }),
    });
    if (!mail.ok) return reply(502, { error: 'mail' });
  }
  return reply(202, { ok: true });
}

async function confirm(token: string, deps: WaitlistDeps, env: WaitlistEnv): Promise<Response> {
  const valid = ConfirmToken.safeParse(token);
  const done =
    valid.success &&
    (await rpc(deps, env, 'waitlist_confirm', { p_token_hash: hashToken(valid.data) })) === true;
  return new Response(null, {
    status: 303,
    headers: { location: done ? CONFIRMED_AT : EXPIRED_AT },
  });
}

export function createWaitlistRoute(deps: WaitlistDeps): (request: Request) => Promise<Response> {
  return async (request) => {
    const env = deps.env();
    if (env === undefined) return reply(503, { error: 'unavailable' });
    try {
      if (request.method === 'POST') return await join(request, deps, env);
      const token = new URL(request.url).searchParams.get('confirm');
      if (request.method === 'GET' && token !== null) return await confirm(token, deps, env);
      return reply(405, { error: 'method' });
    } catch {
      return reply(502, { error: 'upstream' });
    }
  };
}
