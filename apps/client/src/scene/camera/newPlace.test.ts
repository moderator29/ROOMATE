/**
 * Out of a lift or off a stair he is in another place, and the view starts
 * behind him there. On their plans two floors lie over each other, so he is
 * put down a step from where he left: that once counted as having walked, and
 * the view of the floor below was carried up with him.
 */
import { describe, expect, it } from 'vitest';
import { PORTALS, interiorAt, type InteriorDef, type PortalDef } from '@roomate/content';
import { landingFor } from '../../world/place/arrive.ts';
import { putDown } from './arriveBehind.ts';
import { IndoorRig, type IndoorAsk } from './indoorRig.ts';
import { roomOf, UPRIGHT } from './walkThrough.testkit.ts';

const STEP = 1 / 30;

interface Crossing {
  readonly id: string;
  readonly from: InteriorDef;
  readonly to: InteriorDef;
  readonly left: { readonly x: number; readonly z: number };
  readonly portal: PortalDef;
}

/** Every way from one place indoors to another that puts him down as near as if he had walked. */
const NEAR: readonly Crossing[] = PORTALS.flatMap((portal) => {
  const [from, to] = [interiorAt(portal.from), portal.to === null ? null : interiorAt(portal.to)];
  const left = from?.objects.find(({ id }) => id === portal.objectId)?.interactAt;
  if (from === null || to === null || left === undefined) return [];
  const landing = landingFor(portal);
  return putDown(left, landing.x, landing.z) ? [] : [{ id: portal.id, from, to, left, portal }];
});

const ask = (
  place: InteriorDef,
  x: number,
  z: number,
  facing: number,
  seen: boolean,
): IndoorAsk => ({
  room: roomOf(place),
  place: place.id,
  x,
  z,
  facing,
  walking: false,
  aspect: UPRIGHT,
  zoom: 1,
  rest: 1,
  end: 2,
  armShare: 1,
  extraTurn: 0,
  others: [],
  orbit: { yaw: 0, tilt: 0, movedAt: 0 },
  seconds: STEP,
  seen,
});

/** The view, in degrees, a second after he is put down off this crossing. */
function firstView(rig: IndoorRig, { to, portal }: Crossing): number {
  const { x, z, facing } = landingFor(portal);
  /* A curtain is over the change, and then it lifts. */
  for (let i = 0; i < 45; i += 1) rig.step(ask(to, x, z, facing, i >= 15));
  return rig.lens.looks;
}

const apart = (a: number, b: number): number =>
  Math.abs(((((a - b + 180) % 360) + 360) % 360) - 180);

describe('put down in another place a step from where he left', () => {
  it('happens at lifts and stairs', () => {
    expect(NEAR.length).toBeGreaterThan(10);
  });

  it.each(NEAR)('$id: the view is the one of somebody just arrived', (crossing) => {
    const fresh = firstView(new IndoorRig(), crossing);
    for (const facing of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const rig = new IndoorRig();
      const { from, left } = crossing;
      for (let i = 0; i < 30; i += 1) rig.step(ask(from, left.x, left.z, facing, true));
      expect(apart(firstView(rig, crossing), fresh), `having faced ${String(facing)}`).toBeLessThan(
        1,
      );
    }
  });
});
