import { beforeEach, expect, it } from 'vitest';
import { HOME_UNIT, SEED_DISTRICT } from '@roomate/content';
import { useWorldLoad, worldReady } from '../../perf/worldLoad.ts';
import { usePlace } from './placeStore.ts';

const HALL = { x: 2, z: 2.6, facing: 0 };
const STEP = { x: 9, z: 4, facing: 1 };

beforeEach(() => {
  usePlace.getState().placeAt(HOME_UNIT, HALL);
  usePlace.getState().settle();
  usePlace.getState().placeAt(SEED_DISTRICT, STEP);
});

it('builds the same place again, from nothing, when asked to try again', () => {
  worldReady();
  const { tries } = usePlace.getState();
  usePlace.getState().retry();
  expect(usePlace.getState()).toMatchObject({ place: SEED_DISTRICT, placing: true, landing: STEP });
  expect(usePlace.getState().tries).toBe(tries + 1);
  expect(useWorldLoad.getState()).toMatchObject({ stage: 'code', fraction: 0 });
});

it('goes back to where the player stood, and waits at that door too', () => {
  usePlace.getState().goBack();
  expect(usePlace.getState()).toMatchObject({ place: HOME_UNIT, landing: HALL, placing: true });
});
