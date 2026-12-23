/**
 * Cars on a Leafy Modern lane: one on most drives, nosed up to the garage,
 * and a few at the kerb. The city's own fleet (five draws for every vehicle),
 * written once, since a parked car does not move. Lamps are left out, so
 * the fleet draws them parked: dark, and nobody at the wheel.
 */

import { useEffect } from 'react';
import type { DrawnVehicle } from '../vehicle/drawn.ts';
import { VehicleFleetMesh, useFleetHandle } from '../vehicle/VehicleFleet.tsx';
import { paintSkyAt } from '../vehicle/paintSky.ts';
import type { LeafyLane } from '@roomate/world';

export function LaneCars({
  lane,
  hour,
}: {
  readonly lane: LeafyLane;
  readonly hour: number;
}): React.JSX.Element {
  const handle = useFleetHandle();
  const kinds = [...new Set(lane.cars.map((car) => car.kindId))];

  useEffect(() => {
    const parked: DrawnVehicle[] = lane.cars.map((car) => ({
      x: car.x,
      z: car.z,
      facing: car.facing,
      kindId: car.kindId,
      colour: car.colour,
    }));
    let frame = 0;
    /* Kinds are built one a frame: keep writing until every one is drawn. */
    const write = (): void => {
      handle.current?.write(parked, 0, parked.length);
      frame += 1;
      if (frame < 90) id = requestAnimationFrame(write);
    };
    let id = requestAnimationFrame(write);
    return () => cancelAnimationFrame(id);
  }, [handle, lane]);

  return (
    <VehicleFleetMesh
      capacity={Math.max(1, lane.cars.length)}
      handle={handle}
      prepare={kinds}
      sky={paintSkyAt(hour)}
    />
  );
}
