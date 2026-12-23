/**
 * The clock's ground: each side of both boundaries, settled for a sheet that
 * is open, live for the one caller that asks.
 */

import { createElement as h } from 'react';
import { act, createRoot, extend } from '@react-three/fiber';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Group, type WebGLRenderer } from 'three';
import { LAMPS, SEASON } from '@roomate/content';
import { useGameStore } from '../game/store.ts';
import { lightHour } from '../world/winter/light.ts';
import { groundAt, useGround, type GroundAsk, type GroundProps } from './useGround.ts';

const at = (hour: number): void => {
  useGameStore.setState({ clock: { day: 3, minuteOfDay: hour * 60 } });
};
const minute = 1 / 60;

describe('the ground at an hour', () => {
  it('turns with the city lamps, on the minute, both ways', () => {
    const on = Array.from({ length: 1440 }, (_, m) => m).find(
      (m) => m > 720 && lightHour(m / 60) >= LAMPS.onHour,
    );
    if (on === undefined) throw new Error('The lamps never come on.');
    expect(groundAt(on - 1)).toBe('day');
    expect(groundAt(on)).toBe('ink');
    expect(groundAt((LAMPS.offHour - minute) * 60)).toBe('ink');
    expect(groundAt(LAMPS.offHour * 60)).toBe('day');
  });

  it('is ink over a winter evening street, long before the lamps would come on in summer', () => {
    expect(SEASON).toBe('winter');
    expect(groundAt(17 * 60)).toBe('ink');
    expect(groundAt(16 * 60)).toBe('day');
  });

  it('is ink through midnight and daylight at noon', () => {
    expect(groundAt(0)).toBe('ink');
    expect(groundAt(1439)).toBe('ink');
    expect(groundAt(1440)).toBe('ink');
    expect(groundAt(720)).toBe('day');
  });
});

describe("something standing on the clock's ground", () => {
  beforeEach(() => {
    extend({ Group });
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** Mounts the hook in the reconciler the client already has, and reads what it last said. */
  async function stand(): Promise<{
    readonly show: (ask: GroundAsk, open?: boolean) => Promise<GroundProps>;
    readonly hour: (hour: number) => Promise<GroundProps>;
  }> {
    let said: GroundProps = { 'data-rm': 'day' };
    function Probe({ ask, open }: { readonly ask: GroundAsk; readonly open: boolean }): null {
      said = useGround(ask, open);
      return null;
    }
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
      size: { width: 10, height: 10, top: 0, left: 0 },
    });
    return {
      show: async (ask, open = true) => {
        await act(async () => {
          root.render(h(Probe, { ask, open }));
          await Promise.resolve();
        });
        return said;
      },
      hour: async (hour) => {
        await act(async () => {
          at(hour);
          await Promise.resolve();
        });
        return said;
      },
    };
  }

  it('settles as it opens and does not turn over while it is open', async () => {
    at(12);
    const sheet = await stand();
    expect(await sheet.show('clock')).toEqual({ 'data-rm': 'day' });
    expect(await sheet.hour(LAMPS.onHour + 1)).toEqual({ 'data-rm': 'day' });
  });

  it('settles afresh each time it is opened, and keeps its ground on the way out', async () => {
    at(12);
    const sheet = await stand();
    await sheet.show('clock', false);
    await sheet.hour(21);
    expect(await sheet.show('clock', true)).toEqual({ 'data-rm': 'ink' });
    await sheet.hour(9);
    expect(await sheet.show('clock', false)).toEqual({ 'data-rm': 'ink' });
    expect(await sheet.show('clock', true)).toEqual({ 'data-rm': 'day' });
  });

  it('follows the clock while open for the one that asks, and says so for the ease', async () => {
    at(12);
    const map = await stand();
    expect(await map.show('clock-live')).toEqual({ 'data-rm': 'day', 'data-rm-live': '' });
    expect(await map.hour(20)).toEqual({ 'data-rm': 'ink', 'data-rm-live': '' });
  });

  it('leaves a full screen on the ground it was given, at any hour', async () => {
    at(23);
    const screen = await stand();
    expect(await screen.show('day')).toEqual({ 'data-rm': 'day' });
    expect(await screen.show('ink')).toEqual({ 'data-rm': 'ink' });
  });
});
