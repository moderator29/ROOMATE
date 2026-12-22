import { afterEach, expect, it } from 'vitest';
import { CROWD } from '@roomate/content';
import { clearOfCast } from '@roomate/sim';
import { forgetCharacters, reportCharacters } from '../presence/characterSpots.ts';
import { givenRoom } from './givenRoom.ts';

const SOURCES = ['player:a', 'staged:b', 'crowd:c'];
afterEach(() => SOURCES.forEach(forgetCharacters));

it('keeps the crowd out of the player as well as out of a scene, and never out of itself', () => {
  reportCharacters('player:a', [{ x: 0, z: 0 }]);
  reportCharacters('staged:b', [{ x: 9, z: 0 }]);
  reportCharacters('crowd:c', [{ x: 5, z: 5 }]);
  const cast = givenRoom([]);
  expect(cast).toHaveLength(2);
  const { playerClearMetres, castClearMetres } = CROWD.spacing;
  const near = clearOfCast(cast, 0.2, 0);
  expect(Math.hypot(near.x, near.z)).toBeCloseTo(playerClearMetres);
  expect(clearOfCast(cast, 9.2, 0).x - 9).toBeCloseTo(castClearMetres);
});
