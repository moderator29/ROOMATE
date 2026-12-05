/**
 * Where the game server is, and how a room code travels in a link.
 */

import { ROOM_CODE_LENGTH, isUsableRoomCode, normaliseRoomCode } from '@roomate/shared';

/** The query key a share link uses: roomate.app/?flat=BCDF */
export const ROOM_QUERY_KEY = 'flat';

/**
 * The server origin. `VITE_SERVER_URL` is set per environment on Vercel; in
 * development the server runs beside the client on 2567, including when the
 * page is opened from a phone on the same network.
 */
/** Vite replaces this at build time; it is a string or undefined. */
function configuredServerUrl(): string | undefined {
  const value: unknown = import.meta.env['VITE_SERVER_URL'];
  return typeof value === 'string' ? value : undefined;
}

export function serverUrl(): string {
  const configured = configuredServerUrl();
  if (configured !== undefined && /^(https?|wss?):\/\//.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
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
