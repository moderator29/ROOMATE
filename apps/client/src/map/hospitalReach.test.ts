import { describe, expect, it } from 'vitest';
import { HOME_UNIT, HOSPITAL, HOSPITAL_BLOCK, coins } from '@roomate/content';
import { asPlaceId } from './mapSource.ts';
import { recordOf } from './registry.ts';
import { playerPoint } from './registry.ts';
import { reachable } from './travelWorld.ts';
import { waysTo } from './ways.ts';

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
    const mend = recordOf(HOSPITAL);
    if (mend === null) throw new Error('no Mend');
    const walk = waysTo(mend, playerPoint(HOME_UNIT, null), 1440 + 600, 600, coins(0)).find(
      (way) => way.kind === 'walk',
    );
    expect(walk?.available).toBe(true);
    expect(walk?.fareMinor).toBe(0);
  });
});
