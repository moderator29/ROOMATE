import { describe, expect, it } from 'vitest';
import { VEHICLE_KINDS } from '../transit/vehicles.js';
import { vehicleBody } from './bodies.js';
import {
  VEHICLE_SHAPE_VERSION,
  checkVehicleShape,
  vehicleShape,
  type VehicleShape,
} from './shape.js';

describe('the vehicle data shape', () => {
  it('holds for every kind in the base set', () => {
    for (const kind of VEHICLE_KINDS) {
      expect(checkVehicleShape(vehicleShape(kind.id)), kind.id).toEqual([]);
    }
  });

  it('puts the driver on the left, and a door beside them', () => {
    for (const kind of VEHICLE_KINDS) {
      if (vehicleBody(kind.id).frame !== 'car') continue;
      const shape = vehicleShape(kind.id);
      const driver = shape.seats.find((seat) => seat.role === 'driver');
      expect(driver?.hip.x, kind.id).toBeGreaterThan(0);
      const way = shape.entries.find((entry) => entry.seats[0] === 'driver');
      expect(way, kind.id).toBeDefined();
    }
  });

  it('gives a four-door car four doors and a coupe two', () => {
    const doors = (shape: VehicleShape): number =>
      shape.entries.filter((entry) => entry.door?.swing === 'hinge').length;
    expect(doors(vehicleShape('sedan'))).toBe(4);
    expect(doors(vehicleShape('coupe'))).toBe(2);
    expect(vehicleShape('van').entries.some((entry) => entry.door?.swing === 'slide')).toBe(true);
    expect(vehicleShape('city-bus').entries.some((entry) => entry.door?.swing === 'fold')).toBe(
      true,
    );
  });

  it('mounts a bicycle from the side, and pedals it', () => {
    const shape = vehicleShape('bicycle');
    expect(shape.entries[0]?.door).toBeNull();
    expect(shape.seats[0]?.pose).toBe('pedal');
  });

  it('lights a pair of headlamps and a pair of brake lamps on every car', () => {
    for (const kind of VEHICLE_KINDS) {
      if (vehicleBody(kind.id).frame !== 'car') continue;
      const lights = vehicleShape(kind.id).lights;
      for (const role of ['head', 'brake', 'indicator'] as const) {
        expect(
          lights.some((l) => l.role === role && l.side === 'left'),
          `${kind.id} ${role}`,
        ).toBe(true);
        expect(
          lights.some((l) => l.role === role && l.side === 'right'),
          `${kind.id} ${role}`,
        ).toBe(true);
      }
    }
  });

  it('catches a shape that would float, sink or lock its driver out', () => {
    const good = vehicleShape('hatchback');
    const bad: VehicleShape = {
      ...good,
      wheels: good.wheels.map((wheel) => ({
        ...wheel,
        hub: { ...wheel.hub, y: wheel.radius + 0.2 },
      })),
      entries: good.entries.filter((entry) => !entry.seats.includes('driver')),
    };
    const problems = checkVehicleShape(bad);
    expect(problems.some((p) => p.includes('not on the road'))).toBe(true);
    expect(problems.some((p) => p.includes('no way in to seat driver'))).toBe(true);
    expect(good.version).toBe(VEHICLE_SHAPE_VERSION);
  });
});
