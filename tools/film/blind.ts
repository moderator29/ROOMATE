/**
 * A chunk from the middle of a set is reached by stepping the set from its
 * first frame, so walks and clips carry their phase over the join. Drawing
 * those frames in software GL took longer than the chunk itself and nobody
 * sees them. While `__filmBlind` is on, the page does everything but draw:
 * the draw calls of its GL contexts are dropped. The last `SIGHTED` frames
 * before the first one kept are drawn, for anything that reads the frame
 * before it.
 *
 * Serialised into the page with `toString()`: it may use nothing from
 * outside its own body.
 */
export function blindDraws(): void {
  const page = globalThis as unknown as {
    __filmBlind?: boolean;
    WebGL2RenderingContext: { prototype: Record<string, (...args: unknown[]) => unknown> };
  };
  const gl = page.WebGL2RenderingContext.prototype;
  for (const name of [
    'drawArrays',
    'drawElements',
    'drawArraysInstanced',
    'drawElementsInstanced',
    'drawRangeElements',
  ]) {
    const draw = gl[name];
    if (draw === undefined) continue;
    gl[name] = function (this: unknown, ...args: unknown[]): unknown {
      return page.__filmBlind === true ? undefined : draw.apply(this, args);
    };
  }
}

/** Frames drawn before the first one kept. */
export const SIGHTED = 12;

/** Whether a set's frame may go undrawn: past its opening, and well before the first one kept. */
export function mayGoBlind(frame: number, setStart: number, firstKept: number): boolean {
  return frame >= setStart + SIGHTED && frame < firstKept - SIGHTED;
}
