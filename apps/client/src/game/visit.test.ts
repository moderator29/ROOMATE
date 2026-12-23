import { describe, expect, it } from 'vitest';
import { FLAT_3B } from '@roomate/content';
import { planApproach } from '@roomate/sim';
import { mateAsPlace, visitStep } from './visit.ts';

describe('walking over to a roommate', () => {
  it('heads for where he stands', () => {
    const [room] = FLAT_3B.rooms;
    if (room === undefined) throw new Error('No rooms.');
    const at = { x: (room.x[0] + room.x[1]) / 2, z: (room.z[0] + room.z[1]) / 2 };
    const place = mateAsPlace('nightowl', at);
    const walk = planApproach(FLAT_3B, { x: at.x + 2, z: at.z, facing: 0 }, place, 'sit');
    expect(walk.spot).toEqual(at);
  });

  it('stops close, follows him when he wanders, and keeps on otherwise', () => {
    const mate = { x: 4, z: 0 };
    expect(visitStep({ x: 3, z: 0 }, mate, mate)).toBe('there');
    expect(visitStep({ x: 0, z: 0 }, mate, { x: 2, z: 0 })).toBe('replan');
    expect(visitStep({ x: 0, z: 0 }, mate, mate)).toBe('walk');
  });
});
