import { FLAT_3B } from '@roomate/content';
import { describe, expect, it } from 'vitest';
import { bearingOnScreen, nextTurn } from './wayTowards.ts';

describe('the way to a roommate out of shot', () => {
  it('is read off the camera: ahead is up the screen, whatever its bearing', () => {
    const here = { x: 5, z: 3 };
    expect(bearingOnScreen(here, { x: 5, z: 1 }, 0)).toBeCloseTo(-90);
    expect(bearingOnScreen(here, { x: 7, z: 3 }, 0)).toBeCloseTo(0);
    expect(bearingOnScreen(here, { x: 3, z: 3 }, 90)).toBeCloseTo(-90);
  });

  it('goes by the door, not through the wall', () => {
    const sofa = { x: 4.8, z: 3 };
    const bed = FLAT_3B.objects.find(({ id }) => id === 'bed-a')?.interactAt;
    if (bed === undefined) throw new Error('no bed');
    const turn = nextTurn(sofa, bed);
    expect(turn).not.toEqual({ x: bed.x, z: bed.z });
    /* Still on this side of the bedroom's wall. */
    expect(turn.z).toBeLessThan(6);
  });

  it('is the roommate himself when nothing is between them', () => {
    const near = { x: 5.4, z: 2.6 };
    expect(nextTurn({ x: 4.8, z: 3 }, near)).toEqual(near);
  });
});
