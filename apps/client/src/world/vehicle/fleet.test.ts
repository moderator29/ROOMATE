/**
 * What the fleet does with a vehicle, checked without a renderer.
 *
 * Wheels on the road, front wheels that steer, wheels that turn with the
 * metres covered, a near shell close to and a far one down the street, an
 * empty slot left empty, and lamps that carry their state to the shader:
 * every one of those is a matrix or a number in a batch, so every one of
 * them can be asserted rather than hoped for in a screenshot.
 */

import { describe, expect, it } from 'vitest';
import { Matrix4, Quaternion, Vector3, Vector4 } from 'three';
import { VEHICLE_LOOK, vehicleKind } from '@roomate/content';
import { VehicleFleet, encodeLamps } from './fleet.ts';
import type { DrawnVehicle } from './drawn.ts';

const kind = vehicleKind('hatchback');
const vehicle: DrawnVehicle = {
  x: 3,
  z: -2,
  facing: 0,
  kindId: kind.id,
  colour: '#c86f52',
  spin: 1.2,
  steer: 0.3,
};

function fleetWith(slots: number): VehicleFleet {
  const fleet = new VehicleFleet(slots);
  fleet.prepare([kind.id]);
  return fleet;
}

/** The pose of one instance in a batch, decomposed. */
function poseOf(
  fleet: VehicleFleet,
  part: 'body' | 'wheels',
  instance: number,
): { position: Vector3; rotation: Quaternion; scale: Vector3 } {
  const matrix = new Matrix4();
  fleet.batch(part).getMatrixAt(instance, matrix);
  const position = new Vector3();
  const rotation = new Quaternion();
  const scale = new Vector3();
  matrix.decompose(position, rotation, scale);
  return { position, rotation, scale };
}

describe('a vehicle written into the fleet', { timeout: 30_000 }, () => {
  it('stands on its wheels, every one of them touching the road', () => {
    const fleet = fleetWith(1);
    fleet.write([vehicle], 0, 1);
    for (let wheel = 0; wheel < 4; wheel += 1) {
      const pose = poseOf(fleet, 'wheels', wheel);
      expect(pose.position.y).toBeCloseTo(kind.wheelRadius, 2);
      expect(fleet.batch('wheels').getVisibleAt(wheel)).toBe(true);
    }
    expect(poseOf(fleet, 'body', 0).position.x).toBeCloseTo(vehicle.x, 6);
  });

  it('turns the front pair and leaves the back pair straight', () => {
    const fleet = fleetWith(1);
    fleet.write([vehicle], 0, 1);
    const heading = (instance: number): number => {
      const across = new Vector3(1, 0, 0).applyQuaternion(
        poseOf(fleet, 'wheels', instance).rotation,
      );
      across.setY(0).normalize();
      return Math.min(across.angleTo(new Vector3(1, 0, 0)), across.angleTo(new Vector3(-1, 0, 0)));
    };
    const fronts = [0, 1, 2, 3].filter((k) => poseOf(fleet, 'wheels', k).position.z > vehicle.z);
    const backs = [0, 1, 2, 3].filter((k) => poseOf(fleet, 'wheels', k).position.z < vehicle.z);
    expect(fronts).toHaveLength(2);
    for (const k of fronts) expect(heading(k)).toBeCloseTo(0.3, 2);
    for (const k of backs) expect(heading(k)).toBeCloseTo(0, 5);
  });

  it('turns the wheels when it moves and not when it does not', () => {
    const rolling = fleetWith(1);
    rolling.write([vehicle], 0, 1);
    const still = fleetWith(1);
    still.write([{ ...vehicle, spin: 0 }], 0, 1);
    const a = poseOf(rolling, 'wheels', 2).rotation;
    const b = poseOf(still, 'wheels', 2).rotation;
    expect(a.angleTo(b)).toBeCloseTo(1.2, 3);
  });

  it('swaps to the far shell down the street, and draws nothing past the end of it', () => {
    const fleet = fleetWith(3);
    fleet.write(
      [
        { ...vehicle, x: 0, z: 0 },
        { ...vehicle, x: 0, z: VEHICLE_LOOK.detailM + 5 },
        { ...vehicle, x: 0, z: VEHICLE_LOOK.farM + 5 },
      ],
      0,
      3,
      { x: 0, z: 0 },
    );
    const body = fleet.batch('body');
    expect(body.getGeometryIdAt(0)).not.toBe(body.getGeometryIdAt(1));
    expect(body.getVisibleAt(0)).toBe(true);
    expect(body.getVisibleAt(1)).toBe(true);
    expect(body.getVisibleAt(2)).toBe(false);
  });

  it('swaps sooner on a device that draws less', () => {
    const fleet = fleetWith(2);
    const there = { ...vehicle, x: 0, z: VEHICLE_LOOK.detailM * 0.8 };
    const body = fleet.batch('body');
    fleet.write([{ ...vehicle, x: 0, z: 0 }, there], 0, 2, { x: 0, z: 0 });
    expect(body.getGeometryIdAt(1)).toBe(body.getGeometryIdAt(0));
    fleet.detail = 0.5;
    fleet.write([{ ...vehicle, x: 0, z: 0 }, there], 0, 2, { x: 0, z: 0 });
    expect(body.getGeometryIdAt(1)).not.toBe(body.getGeometryIdAt(0));
  });

  it('hides a slot nobody is in, rather than leaving a ghost behind', () => {
    const fleet = fleetWith(2);
    fleet.write([vehicle, vehicle], 0, 2);
    fleet.write([vehicle], 0, 2);
    expect(fleet.batch('body').getVisibleAt(1)).toBe(false);
    expect(fleet.batch('glass').getVisibleAt(1)).toBe(false);
    for (let wheel = 4; wheel < 8; wheel += 1) {
      expect(fleet.batch('wheels').getVisibleAt(wheel)).toBe(false);
    }
  });

  it('waits for a kind it has not built, then draws it once built', () => {
    const fleet = new VehicleFleet(1);
    fleet.write([vehicle], 0, 1);
    expect(fleet.batch('body').getVisibleAt(0)).toBe(false);
    expect(fleet.tick()).toBe(true);
    fleet.write([vehicle], 0, 1);
    expect(fleet.batch('body').getVisibleAt(0)).toBe(true);
    expect(fleet.tick()).toBe(false);
  });

  it('paints each slot its own colour', () => {
    const fleet = fleetWith(2);
    fleet.write([vehicle, { ...vehicle, colour: '#1d2840' }], 0, 2);
    const a = new Vector4();
    const b = new Vector4();
    fleet.batch('body').getColorAt(0, a);
    fleet.batch('body').getColorAt(1, b);
    expect(a.equals(b)).toBe(false);
  });
});

describe('the lamp state the shader reads', () => {
  it('carries head, tail, both indicators and reverse', () => {
    const lit = encodeLamps(
      { head: 1, tail: 0.55, indicator: 'hazard', reverse: true },
      true,
    ).clone();
    expect(lit.x).toBe(1);
    expect(lit.y).toBe(0.55);
    expect(Math.round(lit.z * 8)).toBe(1 + 2 + 4);
  });

  it('blinks the indicator off between flashes, and never the reverse lamp', () => {
    const dark = encodeLamps({ head: 0, tail: 0, indicator: 'left', reverse: true }, false).clone();
    expect(Math.round(dark.z * 8)).toBe(4);
    const left = encodeLamps({ head: 0, tail: 0, indicator: 'left', reverse: false }, true).clone();
    expect(Math.round(left.z * 8)).toBe(1);
  });

  it('leaves a parked car dark', () => {
    const parked = encodeLamps(undefined, true).clone();
    expect(parked.x + parked.y + parked.z).toBe(0);
  });
});
