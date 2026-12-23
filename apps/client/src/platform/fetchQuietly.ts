/**
 * Fetches files nobody has asked for yet into the browser's own cache, a few
 * at a time and behind everything the page itself wants. Nothing is run or
 * unpacked: whoever needs one later finds it on the device.
 */

/** Files on their way together: small ones, so one at a time would be all waiting. */
const TOGETHER = 4;

/** Resolves once all have been tried. A file that fails is left for whoever needs it. */
export async function fetchQuietly(urls: readonly string[], signal: AbortSignal): Promise<void> {
  const left = [...urls];
  const carry = async (): Promise<void> => {
    for (let url = left.shift(); url !== undefined && !signal.aborted; url = left.shift()) {
      try {
        const answer = await fetch(url, { priority: 'low', signal });
        /* Read to its end: a file left half read is not kept. */
        await answer.arrayBuffer();
      } catch {
        /* Stopped, or not there: the game asks for itself. */
      }
    }
  };
  await Promise.all(Array.from({ length: TOGETHER }, carry));
}
