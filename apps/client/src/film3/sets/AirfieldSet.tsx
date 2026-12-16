/**
 * 59.2 to 66.2 s: the aerial over Riverside International. One unbroken
 * crane from high over the landside, past the terminal and the piers, down
 * to runway two-seven as a long-haul jet rolls and lifts off. The airfield
 * runs on the film's clock, so the rotation lands at 64 s.
 */

import { ShotCamera, type Shot } from '../ShotCamera.tsx';
import { AirportStage } from './AirportStage.tsx';

/** Sim minutes per film second: an airliner's real speed down the runway. */
export const FIELD_RATE = 0.66;

/** The long-haul jet rotates at sim minute 2070.2, 64 s into the film. */
function minuteAt(t: number): number {
  return 2067.0 + (t - 59.2) * FIELD_RATE;
}

const SHOTS: readonly Shot[] = [
  {
    from: 59.2,
    to: 66.2,
    keys: [
      { t: 59.2, pos: [-150, 95, 175], look: [20, 0, -10], fov: 44 },
      { t: 62.6, pos: [-130, 85, -20], look: [-70, 0, -240], fov: 42 },
      { t: 66.2, pos: [-230, 42, -170], look: [-80, 12, -310], fov: 40 },
    ],
  },
];

export function AirfieldSet(): React.JSX.Element {
  return (
    <AirportStage minuteAt={minuteAt} hour={10.1} focus={[22, 1, 24]} people={false}>
      <ShotCamera shots={SHOTS} />
    </AirportStage>
  );
}
