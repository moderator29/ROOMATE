import { describe, expect, it } from 'vitest';
import { HOME_UNIT, HOSPITAL, HOSPITAL_BLOCK, coins } from '@roomate/content';
import { asPlaceId } from './mapSource.ts';
import { recordOf } from './registry.ts';
import { choicesFor, reachable } from './travelWorld.ts';

describe('the Mend on the map and the way there', () => {
  it('is an open destination the map draws by name, with its own door', () => {
    const record = recordOf(HOSPITAL);
    expect(record?.name).toBe('The Mend');
    expect(record?.status).toBe('open');
    expect(record?.filter).toBe('health');
    expect(record?.door).not.toBeNull();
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
