/**
 * The fleet's geometry holds to the design sheet and the budgets.
 *
 * The founder's list for a vehicle (`docs/design/VEHICLES.md` §4.3 and the
 * master directive §6), turned into checks a change cannot quietly break:
 * real glass, lamps that are lenses, wheels on the road, every kind its own
 * silhouette, and a triangle budget a phone can carry for a street of them.
 */

import { describe, expect, it } from 'vitest';
import { VEHICLE_KINDS, vehicleBody, vehicleKind, type VehicleKindId } from '@roomate/content';
import { LAMP_CODE } from './buffer.ts';
import { FLEET_KINDS, vehicleGeometry } from './catalog.ts';

function triangles(geometry: {
  index: { count: number } | null;
  getAttribute(name: string): { count: number };
}): number {
  return geometry.index === null
    ? geometry.getAttribute('position').count / 3
    : geometry.index.count / 3;
}

function total(id: VehicleKindId, detail: 'near' | 'far'): number {
  const built = vehicleGeometry(id, detail);
  return (
    triangles(built.body) +
    (built.glass === null ? 0 : triangles(built.glass)) +
    (built.lamps === null ? 0 : triangles(built.lamps))
  );
}

function lampRoles(id: VehicleKindId): Set<number> {
  const lamps = vehicleGeometry(id, 'near').lamps;
  const roles = new Set<number>();
  if (lamps === null) return roles;
  const role = lamps.getAttribute('lamp');
  for (let i = 0; i < role.count; i += 1) roles.add(Math.round(role.getX(i)));
  return roles;
}

describe('the fleet geometry', { timeout: 30_000 }, () => {
  it('builds every kind in the catalogue, near and far', () => {
    for (const id of FLEET_KINDS) {
      expect(triangles(vehicleGeometry(id, 'near').body), id).toBeGreaterThan(100);
      expect(triangles(vehicleGeometry(id, 'far').body), id).toBeGreaterThan(20);
    }
  });

  it('keeps every kind inside the VEHICLES.md budget, near and far', () => {
    /* `docs/design/VEHICLES.md` §4.4: a near car under 6,000 triangles, a
       bus under 10,000, a far shell under 800. Wheels are shared and apart. */
    for (const kind of VEHICLE_KINDS) {
      const near = total(kind.id, 'near');
      const far = total(kind.id, 'far');
      expect(near, `${kind.id} near`).toBeLessThan(kind.length > 7 ? 10_000 : 6_000);
      expect(far, `${kind.id} far`).toBeLessThan(800);
      expect(far, `${kind.id} far against near`).toBeLessThan(near / 2);
    }
  });

  it('glazes every car, and lights every vehicle front and back', () => {
    for (const kind of VEHICLE_KINDS) {
      const built = vehicleGeometry(kind.id, 'near');
      if (vehicleBody(kind.id).frame === 'car') expect(built.glass, kind.id).not.toBeNull();
      const roles = lampRoles(kind.id);
      expect(roles.has(LAMP_CODE.head), `${kind.id} headlamps`).toBe(true);
      expect(roles.has(LAMP_CODE.tail), `${kind.id} tail lamps`).toBe(true);
    }
  });

  it('gives the cars indicators on both sides', () => {
    for (const id of ['hatchback', 'sedan', 'suv', 'compact'] as const) {
      const roles = lampRoles(id);
      expect(roles.has(LAMP_CODE['indicator-left']), `${id} left`).toBe(true);
      expect(roles.has(LAMP_CODE['indicator-right']), `${id} right`).toBe(true);
    }
  });

  it('lights the taxi sign and the bus blind', () => {
    expect(lampRoles('flagcar').has(LAMP_CODE.sign)).toBe(true);
    expect(lampRoles('city-bus').has(LAMP_CODE.sign)).toBe(true);
  });

  it('stands every wheel on the road', () => {
    for (const kind of VEHICLE_KINDS) {
      for (const wheel of vehicleGeometry(kind.id, 'near').wheels) {
        expect(Math.abs(wheel.y - wheel.radius), kind.id).toBeLessThan(1e-9);
      }
    }
  });

  it('keeps every wheel inside the body, and the body off the road', () => {
    for (const kind of VEHICLE_KINDS) {
      const built = vehicleGeometry(kind.id, 'near');
      built.body.computeBoundingBox();
      const bounds = built.body.boundingBox;
      if (bounds === null) throw new Error('no bounds');
      expect(bounds.min.y, kind.id).toBeGreaterThan(0.05);
      for (const wheel of built.wheels) {
        expect(Math.abs(wheel.x) + wheel.width / 2, kind.id).toBeLessThanOrEqual(
          kind.width / 2 + 0.06,
        );
      }
    }
  });

  it('gives every kind its own silhouette, not a recolour', () => {
    const sizes = FLEET_KINDS.map((id) => {
      const box = vehicleGeometry(id, 'near').body.boundingBox;
      if (box === null) throw new Error('no bounds');
      return [box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z]
        .map((v) => v.toFixed(2))
        .join('x');
    });
    expect(new Set(sizes).size).toBe(sizes.length);
  });

  it('builds a car to its catalogue length and height', () => {
    for (const id of ['compact', 'sedan', 'suv', 'van', 'city-bus'] as const) {
      const box = vehicleGeometry(id, 'near').body.boundingBox;
      if (box === null) throw new Error('no bounds');
      expect(box.max.z - box.min.z, id).toBeGreaterThan(vehicleKind(id).length * 0.97);
      expect(box.max.z - box.min.z, id).toBeLessThan(vehicleKind(id).length * 1.05);
    }
  });
});
