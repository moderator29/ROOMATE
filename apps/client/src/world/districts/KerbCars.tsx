/**
 * Cars parked along a district's kerbs: Lane 19's procedural vehicles
 * (`../vehicle/design/build.ts`), a fixed pick of designs and paints so a
 * street looks the same on every visit. The nearest are drawn at the middle
 * detail, the rest at the far one.
 */

import { useEffect, useMemo } from 'react';
import { TRAFFIC_DESIGNS, makerLook } from '@roomate/content';
import { buildVehicle } from '../vehicle/design/build.ts';

export interface KerbSpot {
  readonly x: number;
  readonly z: number;
  /** Radians about y; 0 faces +z. */
  readonly facing: number;
}

export interface KerbCarsProps {
  readonly spots: readonly KerbSpot[];
  /** How many of the first spots get the middle detail. */
  readonly near?: number;
  /** Varies the pick of designs and paints. */
  readonly seed?: number;
}

export function KerbCars({ spots, near = 6, seed = 0 }: KerbCarsProps): React.JSX.Element {
  const cars = useMemo(
    () =>
      spots.flatMap((spot, index) => {
        const design = TRAFFIC_DESIGNS[(index * 3 + seed) % TRAFFIC_DESIGNS.length];
        if (design === undefined) return [];
        const look = makerLook(design.maker);
        const paint = look.paints[(index * 5 + seed) % look.paints.length];
        const detail = index < near ? 'mid' : 'far';
        const built = buildVehicle(design, paint === undefined ? { detail } : { detail, paint });
        built.group.traverse((object) => {
          object.castShadow = index < near;
          object.receiveShadow = true;
        });
        return [{ key: `${index}`, built, spot }];
      }),
    [spots, near, seed],
  );
  useEffect(
    () => () => {
      for (const car of cars) {
        car.built.group.traverse((object) => {
          const mesh = object as { geometry?: { dispose: () => void } };
          mesh.geometry?.dispose();
        });
      }
    },
    [cars],
  );
  return (
    <group name="kerb-cars">
      {cars.map((car) => (
        <primitive
          key={car.key}
          object={car.built.group}
          position={[car.spot.x, 0, car.spot.z]}
          rotation={[0, car.spot.facing, 0]}
        />
      ))}
    </group>
  );
}
