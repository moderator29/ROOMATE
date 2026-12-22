/**
 * Says what a slow frame spent its time on, by timing the WebGL calls
 * themselves. Drawing is queued, so before a program is waited for the queue
 * is emptied with `finish`: what that takes is drawing, what the program
 * then takes is building. It changes nothing the page asks for.
 */

export interface GlTimes {
  /** Compiling and linking programs, and waiting for them, milliseconds. */
  build: number;
  /** Emptying the queue of drawing. */
  draw: number;
  /** Handing over textures and buffers. */
  upload: number;
  /** Programs waited for. */
  links: number;
}

declare global {
  var stillClock: { readonly times: GlTimes; readonly settle: () => void } | undefined;
}

/** Runs in the page before any of its own code. */
export function watchGl(): void {
  const proto = WebGL2RenderingContext.prototype;
  const times: GlTimes = { build: 0, draw: 0, upload: 0, links: 0 };
  const seen = new Set<WebGL2RenderingContext>();
  const drain = Reflect.get(proto, 'finish');
  const finish = (gl: WebGL2RenderingContext): void => {
    Reflect.apply(drain, gl, []);
  };
  /* Taken before the film clock stops the page's own. */
  const now = performance.now.bind(performance);
  const timed = (name: 'build' | 'draw' | 'upload', run: () => unknown): unknown => {
    const from = now();
    const answer = run();
    times[name] += now() - from;
    return answer;
  };
  const wrap = (method: string, name: 'build' | 'upload', waits = false): void => {
    const own = Reflect.get(proto, method) as (...args: unknown[]) => unknown;
    Reflect.set(proto, method, function (this: WebGL2RenderingContext, ...args: unknown[]) {
      seen.add(this);
      if (waits && args[1] !== proto.LINK_STATUS) return own.apply(this, args);
      if (waits) {
        times.links += 1;
        timed('draw', () => {
          finish(this);
        });
      }
      return timed(name, () => own.apply(this, args));
    });
  };
  for (const method of ['shaderSource', 'compileShader', 'linkProgram']) wrap(method, 'build');
  wrap('getProgramParameter', 'build', true);
  for (const method of [
    'texImage2D',
    'texSubImage2D',
    'texStorage2D',
    'compressedTexSubImage2D',
    'compressedTexImage2D',
    'generateMipmap',
    'bufferData',
    'bufferSubData',
  ])
    wrap(method, 'upload');
  globalThis.stillClock = {
    times,
    settle: () => {
      timed('draw', () => {
        for (const gl of seen) finish(gl);
      });
    },
  };
}
