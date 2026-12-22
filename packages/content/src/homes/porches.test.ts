import { describe, expect, it } from 'vitest';
import { HOME_HOSTS } from './hosts.js';
import { FERN_CLOSE_GROUND, FERN_CLOSE_PORCHES } from './fern-close-ground.js';
import { LARKHILL_CLOSE } from './places.js';

describe('the light over a friend’s front door', () => {
  it('hangs over the step he knocks from, at every door in the close with somebody behind it', () => {
    const doors = HOME_HOSTS.filter(({ door }) => door.place === LARKHILL_CLOSE);
    expect(doors.length).toBeGreaterThan(1);
    for (const { door } of doors) {
      const porch = FERN_CLOSE_PORCHES.find(({ id }) => id === door.objectId);
      const step = FERN_CLOSE_GROUND.objects.find(({ id }) => id === door.objectId)?.interactAt;
      if (porch === undefined || step === undefined) throw new Error(door.objectId);
      expect(Math.hypot(porch.x - step.x, porch.z - step.z)).toBeLessThan(1.2);
    }
  });
});
