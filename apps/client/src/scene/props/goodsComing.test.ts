import { createElement as h, lazy, type ComponentType, type ReactNode } from 'react';
import { act, createRoot } from '@react-three/fiber';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { WebGLRenderer } from 'three';
import { fillingOnItsWay, placeOnItsWay } from '../../perf/worldLoad.ts';
import { ModelBoundary } from '../ModelBoundary.tsx';
import { GoodsComing } from './GoodsComing.tsx';

vi.hoisted(() => {
  vi.stubGlobal('window', {
    matchMedia: () => ({ matches: false }),
    addEventListener: () => undefined,
    location: { search: '' },
    document: { createElement: () => ({}) },
  });
});
beforeAll(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('requestAnimationFrame', () => 0);
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
  vi.stubGlobal('reportError', () => undefined);
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterAll(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** A shop whose goods have been asked for and are not here yet. */
async function shop(): Promise<{
  readonly land: () => Promise<void>;
  readonly lose: () => Promise<void>;
  readonly leave: () => Promise<void>;
}> {
  let come: (goods: { default: ComponentType }) => void = () => undefined;
  let fail: (why: Error) => void = () => undefined;
  const Goods = lazy(
    () =>
      new Promise<{ default: ComponentType }>((resolve, reject) => {
        come = resolve;
        fail = reject;
      }),
  );
  const root = createRoot({ addEventListener: () => undefined } as unknown as HTMLCanvasElement);
  await root.configure({
    gl: {
      render: () => undefined,
      setPixelRatio: () => undefined,
      setSize: () => undefined,
      shadowMap: {},
      xr: { addEventListener: () => undefined, removeEventListener: () => undefined },
    } as unknown as WebGLRenderer,
    frameloop: 'never',
    size: { width: 100, height: 100, top: 0, left: 0 },
  });
  const draw = (what: ReactNode): Promise<void> =>
    act(async () => {
      root.render(what);
      await Promise.resolve();
    });
  const settle = (after: () => void): Promise<void> =>
    act(async () => {
      after();
      await new Promise((done) => setTimeout(done, 0));
    });
  await draw(
    h(ModelBoundary, {
      name: 'the goods',
      fallback: h(GoodsComing),
      fade: 'once open',
      children: h(Goods),
    }),
  );
  return {
    land: () => settle(() => come({ default: () => null })),
    lose: () => settle(() => fail(new Error('lost'))),
    leave: () => draw(null),
  };
}

describe("a shop's goods on their way", () => {
  it('fill the place: they are never the place itself, whose door would stay shut', async () => {
    const one = await shop();
    expect(fillingOnItsWay()).toBe(true);
    expect(placeOnItsWay()).toBe(false);
    await one.leave();
  });

  it('are waited for no longer once they land', async () => {
    const one = await shop();
    await one.land();
    expect(fillingOnItsWay()).toBe(false);
    await one.leave();
    expect(fillingOnItsWay()).toBe(false);
  });

  it('are waited for no longer once they are lost', async () => {
    const one = await shop();
    await one.lose();
    expect(fillingOnItsWay()).toBe(false);
    await one.leave();
  });

  it('are waited for no longer when he leaves before they land', async () => {
    const one = await shop();
    await one.leave();
    expect(fillingOnItsWay()).toBe(false);
    /* Landing after he has gone changes nothing. */
    await one.land();
    expect(fillingOnItsWay()).toBe(false);
  });
});
