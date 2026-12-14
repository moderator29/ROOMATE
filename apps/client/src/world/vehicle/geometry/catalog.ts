/**
 * Every kind's geometry, built once on first use and kept.
 *
 * Built on the device rather than downloaded: the whole fleet costs the
 * first load no bytes, and a design change is a data change. Each kind has
 * a near shell and a coarse far one; the fleet swaps between them by
 * distance.
 */

import { VEHICLE_KINDS, vehicleBody, vehicleKind, type VehicleKindId } from '@roomate/content';
import { buildCar, type BuiltVehicle, type Detail } from './carBody.ts';
import { buildTwoWheeler } from './twoWheeler.ts';

const built = new Map<string, BuiltVehicle>();

export function vehicleGeometry(id: VehicleKindId, detail: Detail): BuiltVehicle {
  const key = `${id}:${detail}`;
  const cached = built.get(key);
  if (cached !== undefined) return cached;
  const kind = vehicleKind(id);
  const design = vehicleBody(id);
  const made =
    design.frame === 'car' ? buildCar(kind, design, detail) : buildTwoWheeler(kind, design, detail);
  built.set(key, made);
  return made;
}

/** Every kind the fleet can draw, in catalogue order. */
export const FLEET_KINDS: readonly VehicleKindId[] = VEHICLE_KINDS.map((kind) => kind.id);
