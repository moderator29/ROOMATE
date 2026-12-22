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

/**
 * Whether the file never came, as each browser says it. A file that came and
 * then broke is a bug in the game: asking again cannot help, and calling it
 * the connection's fault would hide it.
 */
function neverArrived(error: unknown): boolean {
  return (
    error instanceof Error &&
    /dynamically imported module|importing a module script|unable to preload/i.test(error.message)
  );
}

export async function loadChunk<T>(load: () => Promise<T>): Promise<T> {
  for (const wait of [...CHUNK_RETRY_WAITS_MS, null]) {
    try {
      return await load();
    } catch (error) {
      if (!neverArrived(error)) throw error;
      if (wait === null) throw new ChunkLoadError(error);
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }
  throw new ChunkLoadError(undefined);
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
