/** The honest list: which of the city's twelve districts can be entered today. */

import { describe, expect, it } from 'vitest';
import { CLOSED_DISTRICTS, RIVERSIDE_DISTRICTS, SEED_CITY } from '@roomate/content';
import { closedWords } from './closed.ts';
import { REGISTRY } from './registry.ts';
import { districtEntry, type DistrictEntry } from './entry.ts';

const QUAY_IS_OPEN = REGISTRY.places.get(`${SEED_CITY}/tower-quay`)?.status === 'open';

/**
 * Change a line here only when a district really opens or shuts: this is what
 * the map promises a player.
 */
const TODAY: Readonly<Record<string, DistrictEntry>> = {
  'market-row': 'street',
  /* Its towers have rooms before it has a street: the place tree says which day it is. */
  'tower-quay': QUAY_IS_OPEN ? 'street' : 'rooms',
  'airport-edge': 'rooms',
  larkhill: 'rooms',
  'ring-road': 'shut',
  'silk-walk': 'shut',
  lampside: 'shut',
  'old-lanes': 'shut',
  'the-green': 'street',
  waterfront: 'shut',
  hillcrest: 'shut',
  'villa-estate': 'shut',
};

describe('what can be entered today', () => {
  it('covers the twelve districts of the plan, and no other', () => {
    expect(RIVERSIDE_DISTRICTS).toHaveLength(12);
    expect(Object.keys(TODAY).sort()).toEqual(RIVERSIDE_DISTRICTS.map((plot) => plot.id).sort());
  });

  it.each(RIVERSIDE_DISTRICTS.map((plot) => [plot.name, plot.id] as const))(
    '%s is what the world says it is',
    (_, id) => {
      expect(districtEntry(id)).toBe(TODAY[id]);
    },
  );

  it('and Glasswharf, which the place tree has beside the twelve, has open rooms', () => {
    expect(districtEntry('glasswharf')).toBe('rooms');
  });

  it('says something true, and only something true, about each one that is shut', () => {
    const shut = Object.keys(TODAY).filter((id) => TODAY[id] === 'shut');
    for (const id of shut) {
      const words = closedWords(`${SEED_CITY}/${id}`);
      expect(words, id).not.toBeNull();
      const said = `${words?.word ?? ''}. ${words?.line ?? ''}`;
      expect((words?.line ?? '').split(' ').length, id).toBeLessThanOrEqual(12);
      /* No dates, and nothing to earn, buy or wait at the door for. */
      expect(said, id).not.toMatch(/\d|soon|tomorrow|week|month|unlock|level|earn|reach|coin/i);
    }
    expect(shut.filter((id) => CLOSED_DISTRICTS[id]?.state === 'building')).toEqual([]);
    expect(closedWords(`${SEED_CITY}/larkhill`)).toBeNull();
    expect(closedWords(`${SEED_CITY}/market-row`)).toBeNull();
    expect(closedWords(`${SEED_CITY}/the-green`)).toBeNull();
    expect(closedWords(`${SEED_CITY}/tower-quay`) === null).toBe(QUAY_IS_OPEN);
  });
});
