/**
 * The Deep End's rope faces a clear kerb: no car parks along its frontage
 * on Late Lane, and no taxi waits there (Lane D, for film 3).
 */

import { describe, expect, it } from 'vitest';
import { QUARTER_PROPS, QUARTER_STREET } from '@roomate/content';
import { parkedBays, taxiBays } from './layout.ts';

/** The queue's length, with a car's length clear at each end. */
const q = QUARTER_PROPS.deepEndQueue;
const CLEAR = {
  minX: QUARTER_STREET.laneWestFacade,
  maxX: QUARTER_STREET.laneEastFacade,
  minZ: q.zFrom - 5,
  maxZ: q.zTo + 5,
};

describe('the kerb at the Deep End', () => {
  it('has no car parked or waiting along the queue', () => {
    for (const bay of [...parkedBays(), ...taxiBays()]) {
      const inside =
        bay.x > CLEAR.minX && bay.x < CLEAR.maxX && bay.z > CLEAR.minZ && bay.z < CLEAR.maxZ;
      expect(inside, `a car at ${String(bay.x)}, ${String(bay.z)}`).toBe(false);
    }
  });
});
