/**
 * Cars parked in the P1 bays: Lane 19's procedural vehicles, in about one bay in four, every one nose
 * in and square to its lines. Neat, not full. Which bays and which cars is
 * a fixed pattern, so the car park looks the same on every load.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { TRAFFIC_DESIGNS, makerLook, mallLevelY } from '@roomate/content';
import { buildVehicle } from '../vehicle/design/build.ts';
import { carParkBays } from './carParkModel.ts';

/** Which bays hold a car: a fixed, uneven pattern, about one in four. */
const TAKEN = [1, 5, 0, 8, 14, 21, 26, 29];
/** The first few sit nearest the lobby and the review camera: drawn at the middle detail, the rest at the far one. */
const NEAR = 2;

export function ParkedCars(): React.JSX.Element {
  const cars = useMemo(() => {
    const bays = carParkBays();
    return TAKEN.flatMap((bayIndex, index) => {
      const bay = bays[bayIndex];
      const design = TRAFFIC_DESIGNS[(index * 3) % TRAFFIC_DESIGNS.length];
      if (bay === undefined || design === undefined) return [];
      const look = makerLook(design.maker);
      const paint = look.paints[(index * 5) % look.paints.length];
      const detail = index < NEAR ? 'mid' : 'far';
      const built = buildVehicle(design, paint === undefined ? { detail } : { detail, paint });
      /* Under a concrete soffit nothing of the sun reaches: no shadow pass for them. */
      built.group.traverse((object) => {
        object.castShadow = false;
      });
      return [{ key: `${bayIndex}`, built, bay }];
    });
  }, []);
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
  const y = mallLevelY('p1');
  /* The car park is below the ground floor: draw the cars only when the eye is down there too. */
  const root = useRef<Group>(null);
  useFrame(({ camera }) => {
    if (root.current !== null) root.current.visible = camera.position.y < -0.5;
  });
  return (
    <group ref={root}>
      {cars.map((car) => (
        <primitive
          key={car.key}
          object={car.built.group}
          position={[car.bay.x, y, car.bay.z]}
          rotation={[0, car.bay.facing === 1 ? 0 : Math.PI, 0]}
        />
      ))}
    </group>
  );
}
