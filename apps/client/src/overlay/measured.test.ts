/**
 * A label's size is never read off the page: each read after
 * a write is a layout of the whole page, and the labels over the world are
 * written every frame.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { applyAnchorFit as Apply, fitAnchor as Fit } from './anchorFit.ts';
import type { keepOffControls as Keep } from './holdInside.ts';
import type { sizeOf as Of } from './measured.ts';

let reads = 0;
let laidOut = 0;
type Told = (entries: readonly unknown[]) => void;
let told: Told = () => undefined;

class Element {
  readonly style: Record<string, unknown> & { visibility: string; transform: string } = {
    visibility: '',
    transform: '',
    setProperty: () => undefined,
  };
  readonly firstElementChild: Element | null;
  isConnected = true;
  constructor(
    private wide: number,
    child: Element | null = null,
  ) {
    this.firstElementChild = child;
  }
  grow(to: number): void {
    this.wide = to;
    told([{ target: this, borderBoxSize: [{ inlineSize: to, blockSize: 44 }] }]);
  }
  get offsetWidth(): number {
    reads += 1;
    return this.wide;
  }
  get offsetHeight(): number {
    reads += 1;
    return 44;
  }
}

let applyAnchorFit: typeof Apply;
let fitAnchor: typeof Fit;
let keepOffControls: typeof Keep;
let sizeOf: typeof Of;

beforeEach(async () => {
  reads = 0;
  laidOut = 0;
  vi.resetModules();
  vi.stubGlobal('HTMLElement', Element);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(tell: Told) {
        told = tell;
      }
      observe(): void {}
      unobserve(): void {}
    },
  );
  vi.stubGlobal('window', {
    get innerWidth() {
      laidOut += 1;
      return 390;
    },
    get innerHeight() {
      return 844;
    },
    addEventListener: () => undefined,
  });
  vi.stubGlobal('getComputedStyle', () => ({ paddingLeft: '0px', paddingRight: '0px' }));
  vi.stubGlobal('document', {
    body: { appendChild: () => undefined },
    createElement: () => ({ setAttribute: () => undefined, style: {} }),
    querySelectorAll: () => [],
  });
  ({ applyAnchorFit, fitAnchor } = await import('./anchorFit.ts'));
  ({ keepOffControls } = await import('./holdInside.ts'));
  ({ sizeOf } = await import('./measured.ts'));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const label = (element: Element): HTMLElement => element as unknown as HTMLElement;

describe('the labels over the world', () => {
  it('are placed for a minute of frames without asking the page once', () => {
    const pips = [40, 44, 60].map((wide) => new Element(wide, new Element(wide)));
    const plates = [90, 120].map((wide) => new Element(wide));
    for (let frame = 0; frame < 60; frame += 1) {
      for (const pip of pips) keepOffControls(label(pip), 100 + frame, 400);
      for (const plate of plates) {
        plate.style.transform = `translate3d(${String(100 + frame)}px, 300px, 0)`;
        fitAnchor(label(plate), 390, 844);
        applyAnchorFit(label(plate), 100 + frame, 300, 390, 844);
      }
    }
    /* It was 840 reads before, each after a write. */
    expect(reads).toBe(0);
    expect(laidOut).toBeLessThanOrEqual(1);
  });

  it('are known by their new size as soon as their words change', () => {
    const plate = new Element(90);
    sizeOf(label(plate));
    /* The browser's first word on it, before it is ever painted. */
    plate.grow(90);
    expect(sizeOf(label(plate)).width).toBe(90);
    plate.grow(140);
    expect(sizeOf(label(plate)).width).toBe(140);
    expect(reads).toBe(0);
  });
});
