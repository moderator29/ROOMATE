/**
 * 126.4 to 138.6 s: the train out to Gull Point, the game's own ride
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
  HERO_RAIL_TRACK,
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

const DOOR_X = TRAIN_RIDE.places.doorway[0];
const TRACK_Z = HERO_RAIL_TRACK.trackZ;
const W = TRAIN_RIDE.places.wait;

const SET_FROM = 126.4;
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
const DOOR_CUT: Cut = { from: 0, to: 2.0, ride: 8.8, shot: TRAIN_RIDE_SHOTS.door };
/* Along the platform from the east, clear of the waiting crowd, as he steps off. */
const OUT_CUT: Cut = {
  from: 10.6,
  to: 12.2,
  ride: 64.6,
  shot: {
    eye: [DOOR_X + 4.6, 1.5, W[1] - 0.9],
    at: [DOOR_X - 0.6, 1.0, TRAIN_RIDE.places.doorway[1] - 0.6],
    fov: 46,
    inside: false,
  },
};
/*
 * Square on to the row by the far door, at a raccoon's eye height: both faces
 * in profile, the bubbles over them, the middle pole off to one side.
 */
const ROW: TrainRideShot = {
  eye: [DOOR_X + 6.6, 0.95, TRACK_Z - 0.95],
  at: [DOOR_X + 6.2, 0.8, TRACK_Z + 0.15],
  fov: 56,
  inside: true,
};
const CUTS: readonly Cut[] = [
  DOOR_CUT,
  { from: 2.0, to: 3.8, ride: 15.8, shot: TRAIN_RIDE_SHOTS.seat },
  { from: 3.8, to: 6.2, ride: 24.4, shot: ROW },
  { from: 6.2, to: 7.4, ride: 27.4, shot: TRAIN_RIDE_SHOTS.sip },
  { from: 7.4, to: 9.4, ride: 30.4, shot: ROW },
  { from: 9.4, to: 10.6, ride: 57.4, shot: TRAIN_RIDE_SHOTS.arrive },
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
