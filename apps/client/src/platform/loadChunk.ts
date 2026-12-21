/**
 * Fetching a piece of the game's code, with a second and a third try.
 *
 * `React.lazy` keeps the first answer for ever, so one dropped packet on a
 * phone used to be a screen that never opened. A chunk is asked for up to
 * three times before anybody hears about it. What still fails is thrown as
 * a `ChunkLoadError`, so the boundary above can say "the connection
 * dropped" and offer the reload that fixes it: a browser may remember a
 * failed module, and a page left open across a deploy asks for files that
 * have been replaced, and only a fresh page clears either.
 */

/** Waits before the second and the third try, in milliseconds. */
export const CHUNK_RETRY_WAITS_MS = [500, 1_800] as const;

export class ChunkLoadError extends Error {
  public constructor(cause: unknown) {
    super('A piece of the game did not arrive.', { cause });
    this.name = 'ChunkLoadError';
  }
}

export async function loadChunk<T>(load: () => Promise<T>): Promise<T> {
  for (const wait of CHUNK_RETRY_WAITS_MS) {
    try {
      return await load();
    } catch {
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }
  try {
    return await load();
  } catch (error) {
    throw new ChunkLoadError(error);
  }
}

/**
 * Runs `work` when the page has gone quiet, so warming the next screen up
 * never competes with the one on screen. Returns the cancel.
 */
export function whenIdle(work: () => void, timeoutMs: number): () => void {
  /* Safari has no idle callback: a timer stands in for it. */
  if (typeof window.requestIdleCallback === 'function') {
    const asked = window.requestIdleCallback(work, { timeout: timeoutMs });
    return () => {
      window.cancelIdleCallback(asked);
    };
  }
  const timer = window.setTimeout(work, Math.min(timeoutMs, 1_500));
  return () => {
    window.clearTimeout(timer);
  };
}
