/** Seen from outside, his paws are on the wheel and stay on it as it turns. */

import { describe, expect, it } from 'vitest';
import { Group, Matrix4, Object3D, Vector3 } from 'three';
import { CHARACTERS, DRIVER_WHEEL, HERO_CAR, STAND_IN_MODEL } from '@roomate/content';
import { loadBody } from '../../../scene/clips/posedBody.testkit.ts';
import { ownArms, reachPaws } from '../../../scene/pawGrip.ts';
import { pawTurn, rimWrists } from './pawPose.ts';
import { seatRest } from './ride.ts';

const HOME = { x: 0, z: 0, facing: 0 };
const { backM, stretch } = DRIVER_WHEEL.outside;
const fresh = (): readonly [Vector3, Vector3] => [new Vector3(), new Vector3()];
const TURNS = [-DRIVER_WHEEL.lock, 0, DRIVER_WHEEL.lock];

/** The longest any arm of his has to be to hold the wheel, against its own length. */
async function mostGiven(url: string): Promise<number> {
  const body = (await loadBody(url)).sit(seatRest('driver'), 'drive', 0.5);
  const joint = (name: string): Vector3 =>
    new Vector3().setFromMatrixPosition(body.joint(name) ?? new Matrix4());
  const needs = TURNS.flatMap((angle) => {
    const at = rimWrists(HOME, angle, backM, fresh());
    return ['Left', 'Right'].map((side, i) => {
      const [upper, fore, hand] = ['Arm', 'ForeArm', 'Hand'].map((n) =>
        joint(`mixamorig${side}${n}`),
      ) as [Vector3, Vector3, Vector3];
      const target = at[i] ?? new Vector3();
      return upper.distanceTo(target) / (upper.distanceTo(fore) + fore.distanceTo(hand));
    });
  });
  return Math.max(...needs);
}

describe('his paws on the wheel, from outside', () => {
  it.each(CHARACTERS.map((c) => [c.id, c.model ?? STAND_IN_MODEL] as const))(
    '%s reaches the rim at either lock',
    async (_, url) => {
      expect(await mostGiven(url)).toBeLessThan(stretch);
    },
    60_000,
  );

  it('goes with the car wherever it is and however it faces', () => {
    const home = rimWrists(HOME, 0.4, backM, fresh());
    const away = rimWrists({ x: 12, z: -7, facing: 1.1 }, 0.4, backM, fresh());
    const car = new Group();
    car.position.set(12, 0, -7);
    car.rotation.y = 1.1;
    car.updateMatrixWorld();
    home.forEach((at, i) => {
      expect(car.localToWorld(at.clone()).distanceTo(away[i] ?? at)).toBeLessThan(1e-6);
    });
    expect(home[0].x).toBeGreaterThan(HERO_CAR.seats.driver.x * HERO_CAR.fit);
  });

  it('goes round with the rim a little way, then lets it slide', () => {
    expect(pawTurn(1, 0.1)).toBeCloseTo(0.1, 2);
    expect(pawTurn(1, 0.1)).toBeCloseTo(-pawTurn(-1, -0.1), 6);
    expect(pawTurn(1, DRIVER_WHEEL.lock)).toBeLessThan(DRIVER_WHEEL.slips.up);
    expect(pawTurn(1, -DRIVER_WHEEL.lock)).toBeGreaterThan(-DRIVER_WHEEL.slips.down);
  });
});

describe('arms that give', () => {
  it('reach what is out of reach, and are their own length again after', () => {
    const [upper, fore, hand] = [new Object3D(), new Object3D(), new Object3D()];
    fore.position.set(0, 0, 0.1);
    hand.position.set(0, 0.02, 0.1);
    upper.add(fore);
    fore.add(hand);
    const arms = [{ upper, fore, hand }];
    const target = new Vector3(0.05, 0.1, 0.24);
    for (let i = 0; i < 30; i += 1) reachPaws(arms, [target], 1, 1.5);
    expect(hand.getWorldPosition(new Vector3()).distanceTo(target)).toBeLessThan(0.002);
    ownArms(arms);
    expect(fore.position.z).toBeCloseTo(0.1);
    expect(hand.position.y).toBeCloseTo(0.02);
  });
});
