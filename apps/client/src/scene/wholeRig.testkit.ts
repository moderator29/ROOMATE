/**
 * The whole rig without a screen: mounted as the game mounts it, on a shipped
 * model, with its clock turned by hand.
 *
 * The test that uses it hands it the rig, imported after its own mocks: the
 * files come off the disk, so `useGLTF` and the far levels are the test's.
 */

import { createElement, type ComponentType } from 'react';
import { vi } from 'vitest';
import { act, advance, createRoot, extend, type RootState } from '@react-three/fiber';
import * as THREE from 'three';
import type { CharacterId } from '@roomate/content';
import type { Motion } from './motion.ts';

export const FRAME_S = 1 / 30;

/** A canvas nobody sees: whatever is drawn on it is swallowed. */
function blankCanvas(): object {
  const pen: object = new Proxy(
    {},
    {
      get: (_, name) =>
        name === 'getImageData' || name === 'createImageData'
          ? (...of: number[]) => ({
              data: new Uint8ClampedArray((of.at(-2) ?? 1) * (of.at(-1) ?? 1) * 4),
            })
          : () => pen,
      set: () => true,
    },
  );
  return { width: 1, height: 1, style: {}, getContext: () => pen };
}

/** What the renderer is asked by a frame, answered by nobody. */
function noScreen(): { canvas: HTMLCanvasElement; gl: () => never } {
  const canvas = {
    width: 320,
    height: 240,
    style: {},
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  } as unknown as HTMLCanvasElement;
  const nothing = (): undefined => undefined;
  const known: Record<string, unknown> = {
    coordinateSystem: THREE.WebGLCoordinateSystem,
    domElement: canvas,
    shadowMap: {},
    xr: { addEventListener: nothing, removeEventListener: nothing },
    capabilities: { getMaxAnisotropy: () => 1 },
    setPixelRatio: nothing,
    setSize: nothing,
    render: nothing,
    getPixelRatio: () => 1,
    getSize: (v: { set: (x: number, y: number) => unknown }) => v.set(320, 240),
  };
  const gl = new Proxy(known, {
    /* Not a promise, whatever is asked of it. */
    get: (all, name: string) => (name in all || name === 'then' ? all[name] : () => null),
  });
  return { canvas, gl: () => gl as never };
}

/** What a page has that Node has not, as far as the rig asks. */
export function standIn(): void {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('document', {
    createElement: blankCanvas,
    createElementNS: blankCanvas,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    documentElement: { dataset: {} },
    hidden: false,
  });
  vi.stubGlobal('window', {
    location: { search: '', hash: '' },
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    devicePixelRatio: 1,
    innerWidth: 320,
    innerHeight: 240,
  });
  extend(THREE as unknown as Parameters<typeof extend>[0]);
}

export type Rig = ComponentType<{
  readonly characterId: CharacterId;
  readonly motion: { current: Motion };
}>;

/**
 * Mounts him and turns the clock; `each` is asked after every frame.
 *
 * On a `slow` page React comes round to his effects in its own time, as it
 * does in a browser: a test that draws frames as he lands in the scene gets
 * them in before those. `step` is how long each frame takes, seconds.
 */
export async function played(
  Rig: Rig,
  who: CharacterId,
  motion: Motion,
  seconds: number,
  each: (state: RootState, t: number) => void = () => undefined,
  slow = false,
  step = FRAME_S,
): Promise<RootState> {
  const { canvas, gl } = noScreen();
  const root = createRoot(canvas);
  await root.configure({
    gl,
    frameloop: 'never',
    size: { width: 320, height: 240, top: 0, left: 0 },
  });
  let store: ReturnType<typeof root.render> | null = null;
  const mount = async (): Promise<void> => {
    store = root.render(createElement(Rig, { characterId: who, motion: { current: motion } }));
    /* Long enough for a promise already kept (`bodyReady.ts`) to be read as one. */
    await new Promise((done) => setTimeout(done, 0));
  };
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', !slow);
  await (slow ? mount() : act(mount));
  const state = (store as ReturnType<typeof root.render> | null)?.getState();
  if (state === undefined) throw new Error('nothing was mounted');
  /* Until his effects are through, however busy the machine: frames he has had by then are his own. */
  if (slow)
    await vi.waitFor(() => {
      if (state.clock.elapsedTime === 0) throw new Error('he is not in the scene');
    }, 10_000);
  if (slow) await new Promise((done) => setTimeout(done, 20));
  for (let t = state.clock.elapsedTime; t <= seconds; t += step) {
    advance(t, true, state);
    each(state, t);
  }
  return state;
}
