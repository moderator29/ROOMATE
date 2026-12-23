/// <reference lib="dom" />
/**
 * Frames nobody sees (a place loading, a shot running up to the frame that is
 * kept) do everything but paint. While `__filmBlind` is on, draws into the
 * picture itself are dropped: the screen, and the post effects' own buffers,
 * which are the screen's size or a half, a quarter of it.
 *
 * Everything else is still drawn. The game paints some things once and keeps
 * them: the shadows of what stands still (`render/StillShadows.ts`), the
 * city in the glass, the far trees. Dropped, those would stay empty for the
 * whole shot, and a room with no shadows kept looks brighter, not broken.
 *
 * Serialised into the page with `toString()`: it may use nothing from
 * outside its own body.
 */
export function blindDraws(): void {
  type Call = (this: WebGL2RenderingContext, ...args: unknown[]) => unknown;
  const page = globalThis as unknown as {
    __filmBlind?: boolean;
    WebGL2RenderingContext: { prototype: Record<string, Call> };
  };
  const gl = page.WebGL2RenderingContext.prototype;
  /** Each context's own: whether it paints a buffer of its own, and the box it paints in. */
  const states = new WeakMap<object, { buffer: boolean; width: number; height: number }>();
  const stateOf = (
    context: WebGL2RenderingContext,
  ): { buffer: boolean; width: number; height: number } => {
    const known = states.get(context);
    if (known !== undefined) return known;
    const made = {
      buffer: false,
      width: context.drawingBufferWidth,
      height: context.drawingBufferHeight,
    };
    states.set(context, made);
    return made;
  };
  const wrap = (name: string, before: (c: WebGL2RenderingContext, args: unknown[]) => void) => {
    const real = gl[name];
    if (real === undefined) return;
    gl[name] = function (...args) {
      before(this, args);
      return real.apply(this, args);
    };
  };
  wrap('viewport', (context, [, , width, height]) => {
    Object.assign(stateOf(context), { width, height });
  });
  wrap('bindFramebuffer', (context, [target, buffer]) => {
    /* Reading from one does not change where the paint goes. */
    if (target !== 0x8ca8) stateOf(context).buffer = buffer !== null && buffer !== undefined;
  });
  const ofThePicture = (
    context: WebGL2RenderingContext,
    { buffer, width, height } = stateOf(context),
  ): boolean => {
    if (!buffer) return true;
    for (let part = 1; part <= 64; part *= 2)
      if (
        Math.abs(context.drawingBufferWidth / part - width) <= 1 &&
        Math.abs(context.drawingBufferHeight / part - height) <= 1
      )
        return true;
    return false;
  };
  for (const name of [
    'drawArrays',
    'drawElements',
    'drawArraysInstanced',
    'drawElementsInstanced',
    'drawRangeElements',
  ]) {
    const draw = gl[name];
    if (draw === undefined) continue;
    gl[name] = function (...args) {
      if (page.__filmBlind === true && ofThePicture(this)) return undefined;
      return draw.apply(this, args);
    };
  }
  const clear = gl['clear'];
  if (clear !== undefined)
    gl['clear'] = function (...args) {
      if (page.__filmBlind === true && ofThePicture(this)) return undefined;
      return clear.apply(this, args);
    };
  /* The smoothed picture is copied down once a frame; so are the kept shadows, and those stay. */
  const copy = gl['blitFramebuffer'];
  if (copy !== undefined)
    gl['blitFramebuffer'] = function (...args) {
      const [, , , , x0, y0, x1, y1] = args.map(Number);
      const box = {
        buffer: stateOf(this).buffer,
        width: Math.abs((x1 ?? 0) - (x0 ?? 0)),
        height: Math.abs((y1 ?? 0) - (y0 ?? 0)),
      };
      if (page.__filmBlind === true && ofThePicture(this, box)) return undefined;
      return copy.apply(this, args);
    };
}

/** Frames drawn before the first one kept, for film 1's own renderer. */
export const SIGHTED = 12;

/** Whether a set's frame may go undrawn: past its opening, and well before the first one kept. */
export function mayGoBlind(frame: number, setStart: number, firstKept: number): boolean {
  return frame >= setStart + SIGHTED && frame < firstKept - SIGHTED;
}
