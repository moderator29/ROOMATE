/**
 * While somebody reads the landing, the game's code comes to the device.
 *
 * Only once the page itself is done: loaded, idle, and with the pictures on
 * the screen in. Behind everything the page still wants, never on a line that
 * has none to spare (`lineToSpare.ts`), and it stops the moment they leave or
 * press Play, which asks for the rest itself. For somebody who has a flat here
 * already, its bodies follow the code.
 */

import { fetchQuietly } from '../platform/fetchQuietly.ts';
import { lineToSpare } from '../platform/lineToSpare.ts';
import { whenIdle } from '../platform/loadChunk.ts';
import { useSiteAccount } from './account/siteAccount.ts';
import { useCurtain } from './curtain/curtainStore.ts';
import { GAME_CODE_LIST } from './gameCode.ts';

/** Between two looks at whether the page has its pictures, in milliseconds. */
const LOOK_AGAIN_MS = 500;
/** The longest the page is waited for to fall idle, once its pictures are in. */
const IDLE_MS = 10_000;

/** Whether everything on the screen has its picture. */
function picturesIn(): boolean {
  return [...document.images].every((image) => {
    const { top, bottom } = image.getBoundingClientRect();
    return image.complete || bottom <= 0 || top >= window.innerHeight;
  });
}

async function fetchGame(signal: AbortSignal): Promise<void> {
  const list = await fetch(GAME_CODE_LIST, { priority: 'low', signal });
  await fetchQuietly((await list.json()) as string[], signal);
  if (signal.aborted || !useSiteAccount.getState().returning) return;
  const { bodiesAhead } = await import('../app/askAhead.ts');
  await fetchQuietly(bodiesAhead(), signal);
}

/** Starts waiting for the page to be done. Returns the stop. */
export function bringGameAhead(): () => void {
  if (!lineToSpare() || useCurtain.getState().state !== 'open') return () => undefined;
  const leaving = new AbortController();
  const stop = (): void => leaving.abort();
  const { signal } = leaving;
  let timer = 0;
  let calm = (): void => undefined;
  const look = (): void => {
    if (document.readyState !== 'complete' || !picturesIn()) {
      timer = window.setTimeout(look, LOOK_AGAIN_MS);
      return;
    }
    calm = whenIdle(() => {
      /* Nobody is told of a failure: Play asks for everything again. */
      if (!signal.aborted) fetchGame(signal).catch(() => undefined);
    }, IDLE_MS);
  };
  timer = window.setTimeout(look, LOOK_AGAIN_MS);
  window.addEventListener('pagehide', stop, { signal });
  document.addEventListener('visibilitychange', () => document.hidden && stop(), { signal });
  const pressed = useCurtain.subscribe(({ state }) => {
    if (state !== 'open') stop();
  });
  signal.addEventListener('abort', () => {
    window.clearTimeout(timer);
    calm();
    pressed();
  });
  return stop;
}
