/**
 * A test street of traffic (`?view=street`): every Lane 19 model, moving
 * lanes both ways and a parked row square in its bays at each kerb, drawn by
 * one instanced `TrafficField`; the few cars inside 14 m leave the field and
 * are drawn whole, as the game will draw them. `&angle=side` is the crop
 * along a parked row. The game's own density is Lane 12's, and moderate.
 */

import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { makerLook, VEHICLE_DESIGNS } from '@roomate/content';
import { buildVehicle } from '../build.ts';
import { setVehicleLamps } from '../lights.ts';
import { sampleStreet, type TrafficCar, TrafficField, type TrafficLamps } from '../traffic.ts';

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

export function TrafficStreet({ lamps }: { lamps: TrafficLamps }): ReactElement {
  const { camera } = useThree();
  const field = useMemo(() => new TrafficField(sampleStreet(VEHICLE_DESIGNS, STREET_CARS)), []);
  const [near, setNear] = useState<readonly TrafficCar[]>([]);
  const nearKey = useRef('');
  useEffect(() => {
    field.setLamps(lamps);
  }, [field, lamps]);
  useEffect(() => () => field.dispose(), [field]);
  useFrame(() => {
    field.update(camera.position);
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
      <primitive object={field.group} />
      {near.map((car) => (
        <NearCar key={`${car.design.id}@${car.x},${car.z}`} car={car} lamps={lamps} />
      ))}
    </>
  );
}
