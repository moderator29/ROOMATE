/**
 * 116.2 to 126.4 s: the take-off. First through the cabin window, the lens
 * riding the jet's right side as it rolls down runway two-seven and lifts,
 * the field and the terminal falling away (the window's frame is drawn
 * over it, `overlay/Overlays.tsx`); then outside, a drone alongside as
 * the jet climbs out, the Boss announcing it over the cabin speakers.
 *
 * The jet is the airfield's own long-haul departure (`airfieldAt`), on the
 * film's clock, so the lens and the aircraft can never part.
 */

import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { PerspectiveCamera, Vector3 } from 'three';
import { airfieldAt, type AircraftPose } from '@roomate/sim';
import { filmSeconds, smooth } from '../clock.ts';
import { FIELD_RATE } from './AirfieldSet.tsx';
import { AirportStage } from './AirportStage.tsx';

/** The window shot ends and the drone takes over. */
export const WINDOW_TO = 118.8;

/** Rotation at sim minute 2070.2, 118.0 s into the film. */
function minuteAt(t: number): number {
  return 2069.0 + (t - 116.2) * FIELD_RATE;
}

/** The departing long-haul jet on runway two-seven, if it is rolling or climbing. */
function jetAt(minute: number): AircraftPose | null {
  return (
    airfieldAt(minute).find(
      (a) =>
        a.airframe === 'long-jet' &&
        (a.phase === 'takeoff' || a.phase === 'climb') &&
        a.z < -300 &&
        a.x > -1500 &&
        a.x < 1500,
    ) ?? null
  );
}

function TakeoffCamera(): null {
  const look = useMemo(() => new Vector3(), []);
  useFrame(({ camera }) => {
    const t = filmSeconds();
    const jet = jetAt(minuteAt(t));
    if (jet === null) return;
    /* Heading +x: the right side of the aircraft faces +z, toward the terminal. */
    if (t < WINDOW_TO) {
      camera.position.set(jet.x - 4, jet.y + 3.4, jet.z + 2.9);
      look.set(jet.x - 26, jet.y * 0.35, jet.z + 60);
      if (camera instanceof PerspectiveCamera && camera.fov !== 58) {
        camera.fov = 58;
        camera.updateProjectionMatrix();
      }
    } else {
      const u = smooth(t, WINDOW_TO, 126.4);
      camera.position.set(jet.x - 70 + u * 40, jet.y + 10 + u * 22, jet.z + 75 - u * 20);
      look.set(jet.x + 6, jet.y + 2, jet.z);
      if (camera instanceof PerspectiveCamera && camera.fov !== 36) {
        camera.fov = 36;
        camera.updateProjectionMatrix();
      }
    }
    camera.lookAt(look);
  }, -1);
  return null;
}

export function TakeoffSet(): React.JSX.Element {
  return (
    <AirportStage minuteAt={minuteAt} hour={11.2} focus={[22, 1, 24]} people={false}>
      <TakeoffCamera />
    </AirportStage>
  );
}
