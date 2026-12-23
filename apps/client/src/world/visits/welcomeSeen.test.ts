import { describe, expect, it } from 'vitest';
import { HOME_HOSTS, NEAR_FADE, PORTALS, interiorAt } from '@roomate/content';
import { Walk } from '../../scene/camera/walkThrough.testkit.ts';
import { solidity } from '../../scene/nearFade.ts';
import { landingFor } from '../place/arrive.ts';

/** A chest's height, in metres. */
const CHEST = 0.7;

describe.each(HOME_HOSTS)('the first sight of $who at the door', (host) => {
  /* He greeted his friend as a ghost, faded for standing between the lens and the player. */
  it('is a whole raccoon', () => {
    const door = PORTALS.find(
      ({ to, objectId }) => to === host.home && objectId === host.door.objectId,
    );
    const home = interiorAt(host.home);
    if (door === undefined || home === null) throw new Error('no way in');
    const walk = new Walk(home, landingFor(door));
    const { eye } = walk.lens;
    walk.done();
    const far = Math.hypot(eye.x - host.welcomeAt.x, eye.y - CHEST, eye.z - host.welcomeAt.z);
    expect(far).toBeGreaterThan(NEAR_FADE.softFromM);
    expect(solidity(true, true, far)).toBe(1);
  });
});
