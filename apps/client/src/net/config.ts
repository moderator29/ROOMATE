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
export function serverUrl(): string {
  const configured = import.meta.env['VITE_SERVER_URL'];
  if (typeof configured === 'string' && /^(https?|wss?):\/\//.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  const { protocol, hostname } = window.location;
  return `${protocol === 'https:' ? 'https' : 'http'}://${hostname}:2567`;
}

/** True when no server has been configured for a built client. */
export function serverUrlIsPlaceholder(): boolean {
  const configured = import.meta.env['VITE_SERVER_URL'];
  return (
    typeof configured === 'string' &&
    configured.length > 0 &&
    !/^(https?|wss?):\/\//.test(configured)
  );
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
