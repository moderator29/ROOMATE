/**
 * Lends a renderer to work that finishes in idle moments.
 *
 * The sky's tables are built by a library a step at a time, whenever the
 * page has nothing better to do, and it has no way to be told to stop. On a
 * busy phone the idle moment may not come for a long while, and a player who
 * is back indoors by then was still paying for it: the unfinished work held
 * the street's whole renderer. So the library is handed a stand-in. Once it
 * is taken back, the renderer is out of its reach, everything it was drawing
 * into is freed, and its next step fails and ends the work.
 */

import type { WebGLRenderer } from 'three';

type Target = NonNullable<Parameters<WebGLRenderer['setRenderTarget']>[0]>;

interface Loan {
  /** Behaves as the renderer until it is taken back; throws after. */
  readonly renderer: WebGLRenderer;
  takeBack(): void;
}

export function lendRenderer(owner: WebGLRenderer): Loan {
  let lent: WebGLRenderer | null = owner;
  const drawnInto = new Set<Target>();
  const inHand = (): WebGLRenderer => {
    if (lent === null) throw new Error('The renderer was taken back.');
    return lent;
  };
  const renderer = new Proxy({} as WebGLRenderer, {
    get(_, name): unknown {
      const real = inHand();
      if (name === 'setRenderTarget') {
        return (...args: Parameters<WebGLRenderer['setRenderTarget']>): void => {
          if (args[0] !== null) drawnInto.add(args[0]);
          real.setRenderTarget(...args);
        };
      }
      const value: unknown = Reflect.get(real, name);
      return typeof value === 'function' ? (value.bind(real) as unknown) : value;
    },
    set(_, name, value): boolean {
      return Reflect.set(inHand(), name, value);
    },
  });
  return {
    renderer,
    takeBack() {
      lent = null;
      for (const target of drawnInto) target.dispose();
      drawnInto.clear();
    },
  };
}
