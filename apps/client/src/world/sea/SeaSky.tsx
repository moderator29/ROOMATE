/**
 * The whole seaside in one element: what a coastal place mounts.
 *
 * The seam with Lane 37 (decided by the Cloud D coordinator, 14 December):
 * `SeaSky({ minuteOfDay, shore: { z, fromX, toX }, seaFacing })` renders the
 * sky dome and sun disc, the key light and hemisphere fill, the environment
 * map, the fog, the sea, the beach, a seawall and the horizon. `shore.z` is
 * where the place's land ends; the land is at y = 0. A seawall drops from
 * there to the beach, and the waterline lies `SEA_SEAFRONT.beachWidth`
 * further out. The required props never change without the coordinator;
 * everything optional can be left out.
 */

import { useMemo } from 'react';
import { SEA_BEACH, SEA_SEAFRONT, type DeviceTier } from '@roomate/content';
import { Beach } from './Beach.tsx';
import { CoastLight } from './CoastLight.tsx';
import { Horizon } from './Horizon.tsx';
import { Ocean } from './Ocean.tsx';
import { SeaEnvironment } from './SeaEnvironment.tsx';
import { Seawall } from './Seawall.tsx';
import { SkyDome } from './SkyDome.tsx';
import type { Shore } from './shoreGlsl.ts';

export interface SeaSkyProps {
  /** The sim clock, minutes since midnight (0 to 1440). */
  readonly minuteOfDay: number;
  /** The line where the place's land ends, along x, at height 0. */
  readonly shore: { readonly z: number; readonly fromX: number; readonly toX: number };
  /** Which way along z the sea lies from that line. */
  readonly seaFacing: -1 | 1;
  /** Device tier; defaults to the gate tier. */
  readonly tier?: DeviceTier;
  /** Lamps whose light the water reflects at night, world positions. */
  readonly lamps?: readonly (readonly [number, number, number])[];
  /** Leave out the seawall when the place builds its own edge. */
  readonly seawall?: boolean;
  /** Where shadows are centred; the camera when left out. */
  readonly shadowTarget?: readonly [number, number, number];
}

export function SeaSky({
  minuteOfDay,
  shore,
  seaFacing,
  tier = 'mid',
  lamps,
  seawall = true,
  shadowTarget,
}: SeaSkyProps): React.JSX.Element {
  const hours = minuteOfDay / 60;
  const level = -SEA_SEAFRONT.wallDrop;
  const length = Math.abs(shore.toX - shore.fromX);
  const middle = (shore.fromX + shore.toX) / 2;

  const waterline: Shore = useMemo(
    () => ({
      origin: [middle, shore.z + seaFacing * SEA_SEAFRONT.beachWidth],
      seaward: [0, seaFacing],
    }),
    [middle, shore.z, seaFacing],
  );

  return (
    <>
      <SkyDome hours={hours} tier={tier} />
      <SeaEnvironment hours={hours} />
      <CoastLight
        hours={hours}
        tier={tier}
        followCamera={shadowTarget === undefined}
        target={shadowTarget}
      />
      <Ocean hours={hours} shore={waterline} tier={tier} lamps={lamps} level={level} />
      <Beach
        hours={hours}
        shore={waterline}
        length={length + 60}
        landward={SEA_SEAFRONT.beachWidth + 2}
        level={level}
      />
      {seawall ? (
        <Seawall
          z={shore.z}
          fromX={shore.fromX}
          toX={shore.toX}
          seaFacing={seaFacing}
          footHeight={level + SEA_BEACH.bermHeight - 0.4}
        />
      ) : null}
      <Horizon hours={hours} shore={waterline} level={level} />
    </>
  );
}
