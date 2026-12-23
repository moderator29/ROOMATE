/**
 * An answer, or the end of waiting for one. A server that takes the call and
 * then says nothing left the player's search running for as long as he stayed.
 */

/**
 * The promise, or a rejection after `seconds` without it. An answer that
 * comes after that goes to `late`, so a room nobody waits for is left.
 */
export function inTime<T>(
  answer: Promise<T>,
  seconds: number,
  late: (value: T) => void = () => undefined,
): Promise<T> {
  return new Promise((resolve, reject) => {
    let over = false;
    const timer = setTimeout(() => {
      over = true;
      reject(new Error('no answer'));
    }, seconds * 1000);
    answer.then(
      (value) => {
        clearTimeout(timer);
        if (over) late(value);
        else resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      },
    );
  });
}
