import { describe, expect, it } from 'vitest';
import { Object3D, Vector3 } from 'three';
import { elbowFor, gripPaws, type Arm } from './pawGrip.ts';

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
