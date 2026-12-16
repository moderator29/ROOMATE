/**
 * 123.2 to 137.2 s: the train out to Gull Point, the game's own ride
 * (`TrainRideScene`, the flows builder's): the doors slide open, the Boss
 * steps in and sits with his feet on the floor, the carriage pulls away in
 * the sun, two strangers have a row about a yoghurt while the Gym Bro sips
 * his can, the Gull Point boards slide in and he steps out.
 *
 * The ride runs on its own clock (`trainRideAt`), here read off the film's:
 * each shot plays one stretch of the ride, so the cuts skip the walking and
 * the waiting the way an edit does, while every frame is the ride's own.
 * The chip along the top is the game's ride HUD (`TrainRideHud`).
 */

import { useFrame } from '@react-three/fiber';
import { memo, useRef } from 'react';
import {
  TAKE_OFF_FPS,
  TRAIN_RIDE,
  TRAIN_RIDE_SHOTS,
  type TrainRideShot,
} from '@roomate/content';
import { trainRideAt } from '@roomate/sim';
import { TrainRideHud } from '../../world/rail/ride/TrainRideHud.tsx';
import { TrainRideScene } from '../../world/rail/ride/TrainRideScene.tsx';
import { filmSeconds, useFilmFrame } from '../clock.ts';
import { FilmStage } from '../FilmStage.tsx';
import type { Shot } from '../ShotCamera.tsx';

const SET_FROM = 123.2;
/** The ride flies its own lens (`TrainRideScene`), so the stage's is idle. */
const NO_SHOTS: readonly Shot[] = [];
const CRUISE = TRAIN_RIDE.cruiseSeconds;
const LINE = 'Moss Line';
const TO = 'Gull Point';
const FROM = 'Airport Parkway';

interface Cut {
  /** Seconds into the set. */
  readonly from: number;
  readonly to: number;
  /** Seconds into the ride at the cut's first frame; it then runs at film speed. */
  readonly ride: number;
  readonly shot: TrainRideShot;
}

/* The yoghurt row is on the cast's own loop (`TRAIN_LINES`): the first line at 24.5 s, the face at 30.3 s. */
const DOOR_CUT: Cut = { from: 0, to: 2.2, ride: 8.8, shot: TRAIN_RIDE_SHOTS.door };
const OUT_CUT: Cut = { from: 11.8, to: 14.0, ride: 63.6, shot: TRAIN_RIDE_SHOTS.out };
const CUTS: readonly Cut[] = [
  DOOR_CUT,
  { from: 2.2, to: 4.4, ride: 15.3, shot: TRAIN_RIDE_SHOTS.seat },
  { from: 4.4, to: 6.8, ride: 24.4, shot: TRAIN_RIDE_SHOTS.row },
  { from: 6.8, to: 8.2, ride: 27.4, shot: TRAIN_RIDE_SHOTS.sip },
  { from: 8.2, to: 10.4, ride: 30.2, shot: TRAIN_RIDE_SHOTS.row },
  { from: 10.4, to: 11.8, ride: 57.4, shot: TRAIN_RIDE_SHOTS.arrive },
  OUT_CUT,
];

function cutAt(t: number): Cut {
  const into = t - SET_FROM;
  if (into < 0) return DOOR_CUT;
  return CUTS.find((c) => into >= c.from && into < c.to) ?? OUT_CUT;
}

/** Seconds into the ride at a film moment. */
function rideSecondsAt(t: number): number {
  const cut = cutAt(t);
  return cut.ride + (t - SET_FROM - cut.from);
}

/** Moves the ride's clock with the film's, before the ride reads it. */
function RideClock({ secondsRef }: { readonly secondsRef: { current: number } }): null {
  useFrame(() => {
    secondsRef.current = rideSecondsAt(filmSeconds());
  }, -2);
  return null;
}

/** The lens the ride holds: the cut's framing, swapped on the cut. */
function useShot(): TrainRideShot {
  const frame = useFilmFrame();
  return cutAt(frame / TAKE_OFF_FPS).shot;
}

function Hud(): React.JSX.Element {
  const frame = useFilmFrame();
  const phase = trainRideAt(rideSecondsAt(frame / TAKE_OFF_FPS), CRUISE).phase;
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      <TrainRideHud label={LINE} toName={TO} phase={phase} />
    </div>
  );
}

/** Drawn again only when the cut changes, not on every frame. */
const Ride = memo(TrainRideScene);

export function TrainSet(): React.JSX.Element {
  const secondsRef = useRef(rideSecondsAt(filmSeconds()));
  const shot = useShot();
  return (
    <>
      <FilmStage shots={NO_SHOTS} tone="aces" exposure={0.9} far={1800}>
        <color attach="background" args={['#bcd4e6']} />
        <RideClock secondsRef={secondsRef} />
        <Ride
          secondsRef={secondsRef}
          cruiseSeconds={CRUISE}
          fromName={FROM}
          toName={TO}
          characterId="boss"
          hour={13}
          shot={shot}
        />
      </FilmStage>
      <Hud />
    </>
  );
}
