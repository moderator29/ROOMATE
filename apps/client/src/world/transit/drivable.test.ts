/**
 * Walking up to your own car, as a fact rather than as a screenshot.
 *
 * The founder's first step is "approach a vehicle you own". These are the
 * three things that have to be true for that to work: the door is where the
 * sim says it is, standing beside it offers the car, and standing in the
 * road or at the next car's boot does not.
 */

import { describe, expect, it } from 'vitest';
import { DRIVING, vehicleKind, type VehicleKindId } from '@roomate/content';
import type { OwnedVehicle } from '@roomate/sim';
import { doorOf, drivablesOf, nearestDrivable } from './drivable.ts';
import type { KerbVehicle } from './parked.ts';

function record(id: string, kindId: VehicleKindId): OwnedVehicle {
  return {
    id,
    kindId,
    colour: '#6f9f8c',
    boughtOnDay: 1,
    paidMinor: 1000,
    keptAt: 'home-kerb',
    requestId: `req-${id}`,
  };
}

function kerb(id: string, kindId: VehicleKindId, x: number, z: number): KerbVehicle {
  return {
    record: record(id, kindId),
    drawn: { x, z, facing: 0, kindId, colour: '#6f9f8c' },
  };
}

describe('the car at your own kerb', () => {
  it('names each one the way a player reads it', () => {
    const [first] = drivablesOf([kerb('v1', 'hatchback', 4, 9)]);
    expect(first?.label).toBe(vehicleKind('hatchback').label);
    expect(first?.vehicleId).toBe('v1');
    expect(first?.x).toBe(4);
  });

  it('offers the one whose door you are standing at', () => {
    const [car] = drivablesOf([kerb('v1', 'hatchback', 0, 0)]);
    expect(car).toBeDefined();
    if (car === undefined) return;
    const door = doorOf(car);
    expect(nearestDrivable([car], door)?.vehicleId).toBe('v1');
  });

  it('offers nothing from across the street', () => {
    const [car] = drivablesOf([kerb('v1', 'hatchback', 0, 0)]);
    expect(car).toBeDefined();
    if (car === undefined) return;
    const door = doorOf(car);
    const away = { x: door.x + DRIVING.enterReachM + 2, z: door.z };
    expect(nearestDrivable([car], away)).toBeNull();
  });

  it('picks the nearer door when two are parked nose to tail', () => {
    const row = drivablesOf([
      kerb('v1', 'hatchback', 0, 0),
      kerb('v2', 'hatchback', 0, 4.4),
    ]);
    const second = row[1];
    expect(second).toBeDefined();
    if (second === undefined) return;
    expect(nearestDrivable(row, doorOf(second))?.vehicleId).toBe('v2');
  });

  it('offers nothing when the garage is empty', () => {
    expect(nearestDrivable(drivablesOf([]), { x: 0, z: 0 })).toBeNull();
  });
});
