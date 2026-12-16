/**
 * Taxis waiting at Riverside Central's rank, nose to tail in their bays:
 * Lane 19's procedural taxi (`../vehicle/design/build.ts`) at the far
 * detail, standing still with its roof sign lit. They wear the one taxi
 * fleet colour from the material library, never a maker's white, so the
 * rank reads as taxis from the air; the procedural car carries no emblem.
 */

import { useEffect, useMemo } from 'react';
import {
  MATERIAL_LIBRARY,
  RIVERSIDE_CENTRAL,
  STATION_CITY,
  TRAFFIC_DESIGNS,
  type MakerPaint,
} from '@roomate/content';
import { buildVehicle } from '../vehicle/design/build.ts';

/** The bays' line: just off the forecourt kerb, in the near lane. */
const BAY_Z = RIVERSIDE_CENTRAL.forecourt.depth + 2.6;
const TAXI = TRAFFIC_DESIGNS.find((design) => design.category === 'taxi');
const FLEET_PAINT: MakerPaint = {
  name: 'Taxi fleet',
  hex: MATERIAL_LIBRARY['taxi-paint'].colour,
  finish: 'solid',
  premium: false,
};

export function RankTaxis(): React.JSX.Element {
  const taxis = useMemo(
    () =>
      STATION_CITY.taxis.flatMap((x) => {
        if (TAXI === undefined) return [];
        const built = buildVehicle(TAXI, { detail: 'far', paint: FLEET_PAINT });
        built.group.traverse((object) => {
          object.castShadow = true;
          object.receiveShadow = true;
        });
        return [{ x, built }];
      }),
    [],
  );
  useEffect(
    () => () => {
      for (const taxi of taxis) {
        taxi.built.group.traverse((object) => {
          const mesh = object as { geometry?: { dispose: () => void } };
          mesh.geometry?.dispose();
        });
      }
    },
    [taxis],
  );
  return (
    <group name="rank-taxis">
      {taxis.map((taxi) => (
        <primitive
          key={taxi.x}
          object={taxi.built.group}
          position={[taxi.x, -0.14, BAY_Z]}
          rotation={[0, -Math.PI / 2, 0]}
        />
      ))}
    </group>
  );
}
