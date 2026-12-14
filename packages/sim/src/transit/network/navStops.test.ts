/** The Tailway's stops reach the map's registry (`docs/design/MAP.md` §2.5). */

import { SEED_CITY, TAILWAY_STOPS, LOOP_ROUTE } from '@roomate/content';
import { describe, expect, it } from 'vitest';
import { registryProblems } from '../../navigation/check.js';
import { STOP_PREFIX, buildRegistry, defaultRegistryInput } from '../../navigation/registry.js';
import { tailwayNavStops } from './navStops.js';

describe('Tailway stops on the map', () => {
  const input = defaultRegistryInput();
  const registry = buildRegistry(input);

  it('lists every station, stop and pier once, beside the Loop kerbs', () => {
    const kerbs = LOOP_ROUTE.stops.length;
    expect(tailwayNavStops()).toHaveLength(TAILWAY_STOPS.length - kerbs);
    for (const stop of TAILWAY_STOPS) {
      expect(registry.byId.get(`${STOP_PREFIX}${stop.id}`), stop.id).toBeDefined();
    }
  });

  it('keeps the registry free of problems', () => {
    expect(registryProblems(input)).toEqual([]);
  });

  it('draws a station in a district not yet built as listed, with its own line', () => {
    const central = registry.byId.get(`${STOP_PREFIX}central`);
    expect(central?.name).toBe('Riverside Central');
    expect(central?.status).toBe('listed');
    expect(central?.reachedBy).toEqual([]);
    expect(central?.line).toBe('The glass hall. Every line, and the airport train.');
    expect(central?.keywords).toContain('train');
  });

  it('never lends a listed station to the places around it', () => {
    expect(registry.byId.get(SEED_CITY)?.stops ?? []).not.toContain('central');
  });
});
