import { describe, expect, it } from 'vitest';
import { HOME_HOSTS } from '../homes/hosts.js';
import { interiorAt } from '../building/index.js';
import { eveningHome } from './eveningHome.js';

describe.each(HOME_HOSTS)('$who’s home after dark', ({ home, seat }) => {
  const objects = interiorAt(home)?.objects ?? [];
  const { lamps } = eveningHome(objects);

  it('is lit by its own lamps, a few of them, and one that throws shadows', () => {
    expect(lamps.length).toBeGreaterThan(1);
    expect(lamps.length).toBeLessThanOrEqual(6);
    expect(lamps.filter(({ shadows }) => shadows)).toHaveLength(1);
    for (const { height } of lamps) expect(height).toBeGreaterThan(0.2);
  });

  it('has the standing lamp by the fire on, not a pale shade in a grey corner', () => {
    const standing = objects.filter(({ kind }) => kind === 'floor-lamp');
    const byTheFire = standing.filter((lamp) =>
      objects.some(
        ({ kind, x, z }) => kind === 'fireplace' && Math.hypot(x - lamp.x, z - lamp.z) < 2,
      ),
    );
    for (const { id } of byTheFire) expect(lamps.map(({ objectId }) => objectId)).toContain(id);
  });

  it('lights where the host sits', () => {
    const near = lamps.some(({ objectId, reach }) => {
      const lamp = objects.find(({ id }) => id === objectId);
      return (
        lamp !== undefined && Math.hypot(lamp.x - seat.from.x, lamp.z - seat.from.z) < reach * 0.8
      );
    });
    expect(near).toBe(true);
  });
});
