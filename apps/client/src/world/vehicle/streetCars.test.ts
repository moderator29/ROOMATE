/**
 * The modelled street cars are off (`STREET_CARS_SERVED`): 2.6 MB that every
 * player downloaded and nobody ever saw. A street that does not draw them does
 * not fetch them.
 */

import { expect, it, vi } from 'vitest';
import { STREET_CARS_SERVED } from '@roomate/content';
import { VehicleFleet } from './fleet.ts';
import { loadStreetCars } from './modelLayer.ts';

vi.mock('./modelLayer.ts', { spy: true });

it('fetches the modelled cars only when they are served', () => {
  vi.mocked(loadStreetCars).mockReturnValue(new Promise(() => undefined));
  new VehicleFleet(4).dispose();
  expect(vi.mocked(loadStreetCars).mock.calls.length > 0).toBe(STREET_CARS_SERVED);
  expect(STREET_CARS_SERVED).toBe(false);
});
