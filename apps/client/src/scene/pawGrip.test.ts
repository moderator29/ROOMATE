import { describe, expect, it } from 'vitest';
import { Matrix4, Object3D, Quaternion, Vector3 } from 'three';
import { elbowFor, gripPaws, restPaws, type Arm } from './pawGrip.ts';

describe('elbowFor', () => {
  const shoulder = new Vector3(0, 1, 0);

  it('keeps both bones their own length when the paw is in reach', () => {
    const paw = new Vector3(0.2, 0.8, 0.3);
    const elbow = elbowFor(shoulder, paw, new Vector3(0.3, 0.6, 0), 0.25, 0.22, new Vector3());
    expect(elbow.distanceTo(shoulder)).toBeCloseTo(0.25, 5);
    expect(elbow.distanceTo(paw)).toBeCloseTo(0.22, 5);
  });

  it('bends the elbow the way it was already bending', () => {
    const paw = new Vector3(0, 1, 0.4);
    const elbow = elbowFor(shoulder, paw, new Vector3(0, 0.5, 0.2), 0.25, 0.22, new Vector3());
    expect(elbow.y).toBeLessThan(1);
  });

  it('meets a paw out of reach at full stretch, pointing at it', () => {
    const paw = new Vector3(0, 1, 2);
    const elbow = elbowFor(shoulder, paw, new Vector3(0, 0, 0.5), 0.25, 0.22, new Vector3());
    expect(elbow.z).toBeGreaterThan(0.24);
    expect(Math.abs(elbow.y - 1)).toBeLessThan(0.02);
  });
});

/** An arm hung off a turned and scaled body, as a rig's is. */
function armOn(body: Object3D): Arm {
  const [upper, fore, hand] = [new Object3D(), new Object3D(), new Object3D()];
  upper.position.set(18, 95, 3);
  upper.quaternion.set(0.2, -0.3, 0.5, 1).normalize();
  fore.position.set(0, 25, 1);
  fore.quaternion.set(-0.1, 0.4, 0.2, 1).normalize();
  hand.position.set(1, 22, 0);
  body.add(upper);
  upper.add(fore);
  fore.add(hand);
  return { upper, fore, hand };
}

describe('gripPaws', () => {
  it('stays an arm when the clip holds still and nothing puts the bones back', () => {
    const body = new Object3D();
    body.scale.setScalar(0.01);
    const arm = armOn(body);
    /* A packed model stores its turns in few digits, so they are never quite one long. */
    const packed = (q: Quaternion): Quaternion =>
      q.set(
        ...(q.toArray().map((n) => Math.round(n * 127) / 127) as [number, number, number, number]),
      );
    packed(arm.upper.quaternion);
    packed(arm.fore.quaternion);
    const lengthOf = (from: Object3D, to: Object3D): number =>
      new Vector3()
        .setFromMatrixPosition(from.matrixWorld)
        .distanceTo(new Vector3().setFromMatrixPosition(to.matrixWorld));
    const paw = new Vector3();
    for (let frame = 0; frame < 3000; frame += 1) {
      const sway = Math.sin(frame / 20) * 0.05;
      gripPaws([arm], [paw.set(0.25 + sway, 0.9, 0.2)], 1);
    }
    expect(arm.upper.quaternion.length()).toBeCloseTo(1, 6);
    expect(arm.fore.quaternion.length()).toBeCloseTo(1, 6);
    expect(lengthOf(arm.fore, arm.hand)).toBeCloseTo(arm.hand.position.length() * 0.01, 5);
  });

  function gripped(weight: number): { paw: Vector3; elbow: Vector3; shoulder: Vector3 } {
    const root = new Object3D();
    root.position.set(3, 0.2, -1);
    root.rotation.y = 0.8;
    const body = new Object3D();
    body.scale.setScalar(0.01);
    body.rotation.x = 0.1;
    root.add(body);
    const arm = armOn(body);
    gripPaws([arm], [root.localToWorld(new Vector3(0.1, 0.9, 0.3))], weight);
    const at = (bone: Object3D): Vector3 => new Vector3().setFromMatrixPosition(bone.matrixWorld);
    return { paw: at(arm.hand), elbow: at(arm.fore), shoulder: at(arm.upper) };
  }
  const target = new Vector3(0.1, 0.9, 0.3)
    .applyAxisAngle(new Vector3(0, 1, 0), 0.8)
    .add(new Vector3(3, 0.2, -1));

  it('leaves the paw on its target, with the matrices already made', () => {
    const { paw, elbow, shoulder } = gripped(1);
    expect(paw.distanceTo(target)).toBeLessThan(0.002);
    expect(elbow.distanceTo(shoulder)).toBeCloseTo(0.25, 2);
  });

  it('goes part of the way at part weight', () => {
    const from = gripped(0.0011).paw.distanceTo(target);
    const half = gripped(0.5).paw.distanceTo(target);
    expect(half).toBeLessThan(from);
    expect(half).toBeGreaterThan(0.002);
  });
});

describe('restPaws', () => {
  /** A thigh pointing forward from the hip, `side` 1 the left. */
  function legOn(
    body: Object3D,
    side: 1 | -1,
  ): { thigh: Object3D; shin: Object3D; foot: Object3D } {
    const [thigh, shin, foot] = [new Object3D(), new Object3D(), new Object3D()];
    thigh.position.set(8 * side, 34, 8);
    shin.position.set(3 * side, -2, 19);
    foot.position.set(0, -20, 0);
    body.add(thigh);
    thigh.add(shin);
    shin.add(foot);
    return { thigh, shin, foot };
  }

  it('lays both palms down with the fingers along the thighs, not in at each other', () => {
    const body = new Object3D();
    body.scale.setScalar(0.01);
    const arms = [armOn(body), armOn(body)];
    const legs = [legOn(body, 1), legOn(body, -1)];
    body.updateMatrixWorld(true);
    restPaws(arms, legs, 0.16, 1);
    arms.forEach((arm, i) => {
      const side = i === 0 ? 1 : -1;
      const turned = new Quaternion().setFromRotationMatrix(
        new Matrix4().extractRotation(arm.hand.matrixWorld),
      );
      const fingers = new Vector3(0, 1, 0).applyQuaternion(turned);
      const palm = new Vector3(side, 0, 0).applyQuaternion(turned);
      expect(fingers.z, 'forward, to the knee').toBeGreaterThan(0.8);
      expect(fingers.x * side, 'never towards the other paw').toBeGreaterThanOrEqual(0);
      expect(palm.y, 'palm down').toBeLessThan(-0.8);
    });
  });
});
