/**
 * A test street of traffic (`?view=street`): every Lane 19 model, moving
 * lanes both ways and a parked row square in its bays at each kerb, drawn by
 * one instanced `TrafficField` on Lane 21's commercial road and streetlights;
 * the few cars inside 14 m leave the field and
 * are drawn whole, as the game will draw them. `&angle=side` is the crop
 * along a parked row. The game's own density is Lane 12's, and moderate.
 */

import { useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { makerLook, VEHICLE_DESIGNS } from '@roomate/content';
import { buildVehicle } from '../build.ts';
import { setVehicleLamps } from '../lights.ts';
import { sampleStreet, type TrafficCar, TrafficField, type TrafficLamps } from '../traffic.ts';
import { RoadKit, useRoadLayout, useRoadLights } from '../../../road/RoadKit.tsx';
import { roadLightsOf, Streetlights } from '../../../road/Streetlights.tsx';
import { streetlightSpots } from '../../../road/streetlights.ts';
import type { RoadNetwork } from '@roomate/content';

declare global {
  interface Window {
    __trafficStats?: {
      cars: number;
      nearCars: number;
      fieldDrawCalls: number;
      trianglesPerCar: Record<string, { mid: number; far: number }>;
    };
  }
}

export const STREET_CARS = 28;

function NearCar({ car, lamps }: { car: TrafficCar; lamps: TrafficLamps }): ReactElement {
  const built = useMemo(() => {
    const look = makerLook(car.design.maker);
    const paint = look.paints[car.paint % look.paints.length];
    return buildVehicle(
      car.design,
      paint === undefined ? { detail: 'near' } : { detail: 'near', paint },
    );
  }, [car]);
  useEffect(() => {
    setVehicleLamps(built, { ...lamps, indicator: 'none', blinkOn: false, reverse: false });
  }, [built, lamps]);
  return <primitive object={built.group} position={[car.x, 0, car.z]} rotation={[0, car.yaw, 0]} />;
}

/** One straight commercial road from Lane 21's kit, the length of the shot. */
const STREET: RoadNetwork = {
  id: 'vehicle-showroom-street',
  seed: 'vehicle-showroom-street',
  nodes: [
    { id: 'near', x: 0, z: -30, control: 'end' },
    { id: 'far', x: 0, z: 170, control: 'end' },
  ],
  segments: [
    { id: 'street', classId: 'commercial', from: 'near', to: 'far', via: [], crossings: [] },
  ],
};

/**
 * The road under the traffic: Lane 21's kit, its streetlights lit after dark
 * through the road's shared light uniforms, and the four lamps nearest the
 * camera as real lights so the cars under them are lit too.
 */
function Street({ night, wet }: { night: boolean; wet: boolean }): ReactElement {
  const layout = useRoadLayout(STREET);
  const spots = useMemo(() => streetlightSpots(layout), [layout]);
  const lights = useMemo(() => roadLightsOf(spots), [spots]);
  useRoadLights(lights, night ? 1 : 0);
  const { camera } = useThree();
  const nearest = useMemo(() => {
    const eye = new Vector3().copy(camera.position);
    return [...spots]
      .sort(
        (a, b) =>
          Math.hypot(a.lamp.x - eye.x, a.lamp.z - eye.z) -
          Math.hypot(b.lamp.x - eye.x, b.lamp.z - eye.z),
      )
      .slice(0, 4);
  }, [spots, camera]);
  return (
    <>
      <RoadKit layout={layout} wetness={wet ? 1 : 0} />
      <Streetlights spots={spots} on={night ? 1 : 0} />
      {night &&
        nearest.map((spot) => (
          <pointLight
            key={spot.id}
            position={[spot.lamp.x, spot.lamp.y - 0.3, spot.lamp.z]}
            intensity={70}
            distance={24}
            decay={1.5}
            color="#ffd9a8"
          />
        ))}
    </>
  );
}

export function TrafficStreet({
  lamps,
  night,
  wet,
}: {
  lamps: TrafficLamps;
  night: boolean;
  wet: boolean;
}): ReactElement {
  const { camera } = useThree();
  const cars = useMemo(() => sampleStreet(VEHICLE_DESIGNS, STREET_CARS), []);
  const field = useMemo(() => new TrafficField(VEHICLE_DESIGNS, STREET_CARS), []);
  const [near, setNear] = useState<readonly TrafficCar[]>([]);
  const nearKey = useRef('');
  useEffect(() => {
    field.setLamps(lamps);
  }, [field, lamps]);
  useEffect(() => () => field.dispose(), [field]);
  useFrame(() => {
    field.update(camera.position, cars);
    const key = field.near.map((c) => `${c.design.id}@${c.x},${c.z}`).join('|');
    if (key !== nearKey.current) {
      nearKey.current = key;
      setNear([...field.near]);
    }
    window.__trafficStats = {
      cars: STREET_CARS,
      nearCars: field.near.length,
      fieldDrawCalls: field.drawCalls(),
      trianglesPerCar: Object.fromEntries(field.trianglesPerCar),
    };
  });
  return (
    <>
      <Street night={night} wet={wet} />
      <primitive object={field.group} />
      {near.map((car) => (
        <NearCar key={`${car.design.id}@${car.x},${car.z}`} car={car} lamps={lamps} />
      ))}
    </>
  );
}
