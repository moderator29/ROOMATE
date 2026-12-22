import { describe, expect, it } from 'vitest';
import { CAMERA_ORBIT, HOME_HOSTS, NEAR_FADE, PORTALS, interiorAt } from '@roomate/content';
import { arrivalTurn } from '../../scene/camera/arrival.ts';
import { occlusionFade } from '../../scene/nearFade.ts';
import { landingFor } from '../place/arrive.ts';

const DEG = Math.PI / 180;
/** How far out and up the indoor lens stands, near enough, and a chest's height: metres. */
const LENS = { out: 3.4, up: 2.3 } as const;
const CHEST = 0.7;

describe.each(HOME_HOSTS)('the first sight of $who at the door', (host) => {
  /* He greeted his friend as a ghost, faded for standing between the lens and the player. */
  it('is a whole raccoon, all the way through the first look round', () => {
    const door = PORTALS.find(
      ({ to, objectId }) => to === host.home && objectId === host.door.objectId,
    );
    if (door === undefined || interiorAt(host.home) === null) throw new Error('no way in');
    const at = landingFor(door);
    const turn = arrivalTurn(at.facing / DEG, 0, CAMERA_ORBIT.indoorRange);
    for (let left = 0; left <= 1; left += 0.05) {
      const yaw = turn * left * DEG;
      const lens = {
        x: at.x + Math.sin(yaw) * LENS.out,
        y: LENS.up,
        z: at.z + Math.cos(yaw) * LENS.out,
      };
      const chest = { x: host.welcomeAt.x, y: CHEST, z: host.welcomeAt.z };
      expect(occlusionFade(lens, chest, { x: at.x, y: CHEST, z: at.z }), `at ${String(left)}`).toBe(
        1,
      );
    }
    /* Told apart from the rule for somebody right beside him, which is always whole. */
    expect(Math.hypot(host.welcomeAt.x - at.x, host.welcomeAt.z - at.z)).toBeGreaterThan(
      NEAR_FADE.besidePlayerM,
    );
  });
});
