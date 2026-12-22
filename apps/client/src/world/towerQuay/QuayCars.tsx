/**
 * The cars parked in the bays of Tower Quay's two lanes: the city's own fleet,
 * six draws for all of them. They were a model each, ten draws a car.
 */

import { useFrame } from '@react-three/fiber';
import { VehicleFleetMesh, useFleetHandle } from '../vehicle/VehicleFleet.tsx';
import type { DrawnVehicle } from '../vehicle/drawn.ts';

export function QuayCars({
  cars,
  night,
}: {
  readonly cars: readonly DrawnVehicle[];
  readonly night: boolean;
}): React.JSX.Element {
  const handle = useFleetHandle();
  /* Every frame: the fleet picks each car's detail by how far the lens is. */
  useFrame(({ camera }) => {
    handle.current?.write(cars, 0, cars.length, camera.position);
  });
  return <VehicleFleetMesh capacity={cars.length} handle={handle} sky={night ? 'night' : 'day'} />;
}
