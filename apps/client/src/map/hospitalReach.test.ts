import { describe, expect, it } from 'vitest';
import { HOME_UNIT, HOSPITAL, HOSPITAL_BLOCK, coins } from '@roomate/content';
import { WORLD } from '../world/place/arrive.ts';
import { asPlaceId, mapPlaceOf } from './mapSource.ts';
import { choicesFor, nodeOf, reachable } from './travelWorld.ts';

describe('the Mend on the map and the way there', () => {
  it('is an open place the map draws by name', () => {
    const node = nodeOf(HOSPITAL);
    expect(node).not.toBeNull();
    if (node === null) return;
    const place = mapPlaceOf(WORLD, node);
    expect(place.name).toBe('The Mend');
    expect(place.reachable).toBe(true);
    expect(asPlaceId(HOSPITAL_BLOCK)).not.toBeNull();
  });

  it('can be travelled to from home, and walking there is free', () => {
    expect(reachable(HOSPITAL)).toBe(true);
    const walk = choicesFor(HOME_UNIT, HOSPITAL, coins(0)).find(
      (choice) => choice.option.mode.id === 'walk',
    );
    expect(walk).toBeDefined();
  });
});
