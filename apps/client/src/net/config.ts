/**
 * Where the game server is, and how a room code travels in a link.
 */

import { ROOM_CODE_LENGTH, isUsableRoomCode, normaliseRoomCode } from '@roomate/shared';

/** The query key a share link uses: roomate.app/?flat=BCDF */
export const ROOM_QUERY_KEY = 'flat';

/**
 * Where the server is, resolved in three steps, most specific first.
 *
 * 1. `/server.json`, fetched once when the page loads. This exists so that
 *    pointing the game at a newly deployed server is a one-line text edit
 *    next to index.html, with no rebuild and no toolchain. A build-time
 *    constant cannot do that: changing it means rebuilding and redeploying
 *    the whole client, which is the slowest and most fragile step in the
 *    chain and the one most likely to be blocked when it is needed.
 * 2. `VITE_SERVER_URL`, baked in at build time. Still honoured, because it
 *    is how the dev and preview environments are configured.
 * 3. A server on this host, port 2567, which is what `pnpm dev` runs.
 */

/** Only http(s) and ws(s) origins are accepted, from any of the sources. */
const ORIGIN = /^(https?|wss?):\/\//;

/** Set by `primeServerUrl`. Null means not primed, or nothing usable there. */
let runtimeOverride: string | null = null;

/** Vite replaces this at build time; it is a string or undefined. */
function configuredServerUrl(): string | undefined {
  const value: unknown = import.meta.env['VITE_SERVER_URL'];
  return typeof value === 'string' ? value : undefined;
}

/** Strip trailing slashes so joining a path never doubles one. */
function tidy(origin: string): string {
  return origin.replace(/\/+$/, '');
}

/**
 * Read `/server.json` once, before anything connects.
 *
 * Never throws and never blocks the game: a missing, unparseable or empty
 * file simply leaves the build-time value in charge. A player must be able
 * to reach the title screen even when this fetch fails.
 */
export async function primeServerUrl(): Promise<void> {
  try {
    const response = await fetch('/server.json', { cache: 'no-store' });
    if (!response.ok) return;
    const body: unknown = await response.json();
    if (typeof body !== 'object' || body === null || !('url' in body)) return;
    const url: unknown = body.url;
    if (typeof url === 'string' && ORIGIN.test(url)) runtimeOverride = tidy(url);
  } catch {
    // No server.json in development, and that is the normal case.
  }
}

export function serverUrl(): string {
  if (runtimeOverride !== null) return runtimeOverride;
  const configured = configuredServerUrl();
  if (configured !== undefined && ORIGIN.test(configured)) return tidy(configured);
  const { protocol, hostname } = window.location;
  return `${protocol === 'https:' ? 'https' : 'http'}://${hostname}:2567`;
}

/** The code in the page's address, if there is a usable one. */
export function roomCodeFromLocation(search: string = window.location.search): string | null {
  const raw = new URLSearchParams(search).get(ROOM_QUERY_KEY);
  if (raw === null) return null;
  const code = normaliseRoomCode(raw);
  return code.length === ROOM_CODE_LENGTH && isUsableRoomCode(code) ? code : null;
}

/** The link a player sends a friend. */
export function shareLink(code: string, origin: string = window.location.origin): string {
  const path = window.location.pathname === '/' ? '' : window.location.pathname;
  return `${origin}${path}?${ROOM_QUERY_KEY}=${code}`;
}

/** Put the code in the address bar without reloading, so a refresh rejoins. */
export function rememberRoomInUrl(code: string): void {
  const url = new URL(window.location.href);
  if (url.searchParams.get(ROOM_QUERY_KEY) === code) return;
  url.searchParams.set(ROOM_QUERY_KEY, code);
  window.history.replaceState(null, '', url.toString());
}

/**
 * Take the code out of the address bar.
 *
 * For a code that is no longer any good: the flat behind an invite has
 * closed, so a refresh must not walk the player back into the same dead
 * end (audit 2026-12-09, finding 5).
 */
export function forgetRoomInUrl(): void {
  const url = new URL(window.location.href);
  if (!url.searchParams.has(ROOM_QUERY_KEY)) return;
  url.searchParams.delete(ROOM_QUERY_KEY);
  window.history.replaceState(null, '', url.toString());
}

/**
 * Which raccoons are already in a flat, so a joining player's picker can
 * default to a free one.
 *
 * A default, never a rule: the player can still choose a raccoon somebody
 * else is wearing. If the lookup fails for any reason we return nothing and
 * the picker falls back to its own default, because a joining screen must
 * never be blocked by an optional nicety.
 */
export async function takenCharacters(code: string): Promise<readonly string[]> {
  try {
    const response = await fetch(`${serverUrl()}/rooms/${code}`);
    if (!response.ok) return [];
    const body: unknown = await response.json();
    if (typeof body !== 'object' || body === null || !('taken' in body)) return [];
    const taken: unknown = body.taken;
    return Array.isArray(taken) ? taken.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}
