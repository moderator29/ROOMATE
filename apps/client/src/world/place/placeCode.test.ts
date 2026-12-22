import { Suspense, createElement as h, type ComponentType } from 'react';
import { act, createRoot } from '@react-three/fiber';
import { Group, type WebGLRenderer } from 'three';
import { beforeEach, expect, it, vi } from 'vitest';
import { SEED_DISTRICT } from '@roomate/content';
import { ChunkLoadError } from '../../platform/loadChunk.ts';
import { comeBack } from '../../platform/comeBack.ts';
import { placeOnItsWay, useWorldLoad } from '../../perf/worldLoad.ts';
import { useTrainRide } from '../../state/trainRide.ts';
import { fetched, tryAgain } from './placeCode.ts';
import { usePlace } from './placeStore.ts';

vi.mock('../../platform/comeBack.ts', () => ({ comeBack: vi.fn(), sentBackTo: () => null }));

const LANDING = { x: 9, z: 4, facing: 1 };

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.mocked(comeBack).mockClear();
  usePlace.getState().placeAt('elsewhere', LANDING);
  usePlace.getState().placeAt(SEED_DISTRICT, LANDING);
});

/** Draws a place as the game does: a new `Suspense` for every try. */
async function drawn(Place: ComponentType): Promise<{
  readonly again: () => Promise<void>;
  readonly here: () => number;
}> {
  const gl = { render: () => undefined, setPixelRatio: () => undefined, setSize: () => undefined };
  const root = createRoot({ addEventListener: () => undefined } as unknown as HTMLCanvasElement);
  await root.configure({
    gl: {
      ...gl,
      xr: { addEventListener: () => undefined },
      shadowMap: {},
    } as unknown as WebGLRenderer,
    frameloop: 'never',
    size: { width: 390, height: 844, top: 0, left: 0 },
  });
  let store: ReturnType<typeof root.render> | undefined;
  const again = (): Promise<void> =>
    act(async () => {
      store = root.render(
        h(Suspense, { key: usePlace.getState().tries, fallback: null }, h(Place)),
      );
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
  await again();
  return { again, here: () => store?.getState().scene.children.length ?? 0 };
}

it('keeps the door shut on code that failed, and asks for it again when he tries again', async () => {
  let asked = 0;
  const place = await drawn(
    fetched(() => {
      asked += 1;
      return asked === 1
        ? Promise.reject(new ChunkLoadError('gone'))
        : Promise.resolve(() => h('primitive', { object: new Group() }));
    }),
  );
  expect(useWorldLoad.getState().lost).toBe(true);
  expect(placeOnItsWay()).toBe(true);
  /* Drawing it again does not ask again: only he does. */
  await place.again();
  expect(asked).toBe(1);

  tryAgain();
  expect(useWorldLoad.getState().lost).toBe(false);
  expect(placeOnItsWay()).toBe(false);
  await place.again();
  expect(asked).toBe(2);
  expect(place.here()).toBe(1);
  expect(comeBack).not.toHaveBeenCalled();
});

it('loads the page again at the same door when the request hangs', async () => {
  let asked = 0;
  await drawn(
    fetched(() => {
      asked += 1;
      return new Promise<never>(() => undefined);
    }),
  );
  const { tries } = usePlace.getState();
  expect(comeBack).not.toHaveBeenCalled();
  tryAgain();
  expect(comeBack).toHaveBeenCalledExactlyOnceWith({ place: SEED_DISTRICT, landing: LANDING });
  expect(usePlace.getState().tries).toBe(tries);
  expect(asked).toBe(1);
});

it('sets him down where he paid to go when the ride itself is lost', async () => {
  const skip = vi.fn();
  useTrainRide.setState({ skip });
  await drawn(fetched(() => Promise.reject(new ChunkLoadError('gone'))));
  usePlace.setState({ aboard: { kind: 'train', name: 'Market Row' } });
  const { tries } = usePlace.getState();
  tryAgain();
  expect(skip).toHaveBeenCalledOnce();
  expect(comeBack).not.toHaveBeenCalled();
  expect(usePlace.getState().tries).toBe(tries);
});
