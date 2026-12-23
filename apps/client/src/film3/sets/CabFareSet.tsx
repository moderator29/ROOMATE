/**
 * The Freeloader takes a cab with his chair, for The World
 * (`/film3.html?cab-fare`): the driver's paws on the wheel, the fare in the
 * middle of the back, and the chair up front with a seat of its own.
 */

import type { Passenger } from '../../world/vehicles/hero/ride.ts';
import { ChairProp } from '../../film4/ChairProp.tsx';
import type { Cast } from '../cast.tsx';
import type { Shot } from '../ShotCamera.tsx';
import { CarRide, RIDE_START as START, type RideLine } from './CarRide.tsx';

type Who = 'musician' | 'freeloader';

const CREW: Readonly<Record<Who, Passenger>> = {
  musician: { seat: 'driver', order: 0 },
  freeloader: { seat: 'rearMiddle', order: 1 },
};
const LINES: readonly RideLine<Who>[] = [{ id: 'F1-55', who: 'freeloader', at: START + 0.5 }];
const STRETCHES = [{ from: START - 1, x0: -20 }] as const;

/** From the dash: the driver's paws, the chair, and the fare between them as he gives his order. */
const SHOTS: readonly Shot[] = [
  {
    from: 0,
    to: 1e3,
    rel: true,
    keys: [
      { t: START, pos: [0.02, 1.32, 0.75], look: [0.03, 1.0, -0.3], fov: 66 },
      { t: START + 4.8, pos: [0.0, 1.32, 0.74], look: [0.04, 1.02, -0.35], fov: 60 },
    ],
  },
];

/** In the front, by the driver, facing the road like anybody else. */
const FARE = { at: [-0.42, 0.5, -0.1], turn: 0 } as const;
const MIRROR = { x: 0, y: 1.3, z: 0.6 } as const;

function act({ musician, freeloader }: Cast<Who>, t: number): void {
  freeloader.lookAt = MIRROR;
  freeloader.expression = t < START + 3 ? 'proud' : 'happy';
  /* His eyes come up to the mirror at "Gently", and stay there. */
  musician.lookAt = t < START + 3 ? { x: 0.3, y: 1.3, z: 3 } : { x: 0.1, y: 2, z: 1.2 };
  /* Never a face that hangs his head: the wheel is right under his chin. */
  musician.expression = t < START + 3.2 ? 'neutral' : 'surprised';
}

export function CabFareSet(): React.JSX.Element {
  return (
    <CarRide
      crew={CREW}
      driver="musician"
      lines={LINES}
      shots={SHOTS}
      stretches={STRETCHES}
      act={act}
    >
      <ChairProp chair={FARE} />
    </CarRide>
  );
}
