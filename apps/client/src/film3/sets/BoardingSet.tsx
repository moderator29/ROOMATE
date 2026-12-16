/**
 * 101.2 to 106.0 s: boarding, the game's own flight (`FlightRideScene`, the
 * flows builder's): the Gym Bro along the jet bridge past the waving crew,
 * down the aisle, into 15A with his knees bent and his feet on the floor,
 * and the belt's click. Then the cabin set takes over for the armrest war.
 *
 * The flight runs on its own clock (`flightRideAt`), read off the film's:
 * each cut plays one stretch of it, so the edit skips the walking the way
 * a cut does, while every frame is the flight's own.
 */

import { memo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { TAKE_OFF_FPS, type FlightRideShotId } from '@roomate/content';
import { FlightRideScene } from '../../world/airport/cabin/play/FlightRideScene.tsx';
import { filmSeconds, useFilmFrame } from '../clock.ts';
import { FilmStage } from '../FilmStage.tsx';
import type { Shot } from '../ShotCamera.tsx';

const SET_FROM = 101.2;
/** The flight flies its own lens, so the stage's is idle. */
const NO_SHOTS: readonly Shot[] = [];
/** 15A: row 15, the window seat, where the cabin set sits him. */
const SEAT = { row: 14, seat: 0 } as const;

interface Cut {
  readonly from: number;
  readonly to: number;
  /** Seconds into the flight at the cut's first frame. */
  readonly ride: number;
  readonly shot: FlightRideShotId;
}

const FIRST: Cut = { from: 0, to: 1.4, ride: 1.0, shot: 'bridge' };
/*
 * Sat, then the belt: one held seat shot, so the click lands 20.29 s into the
 * flight from 15A (`flightRideBeats`), 105.69 s into the film.
 */
const LAST: Cut = { from: 2.6, to: 4.8, ride: 18.4, shot: 'seat' };
const CUTS: readonly Cut[] = [
  FIRST,
  { from: 1.4, to: 2.6, ride: 9.6, shot: 'aisle' },
  LAST,
];

function cutAt(t: number): Cut {
  const into = t - SET_FROM;
  if (into < 0) return FIRST;
  return CUTS.find((c) => into >= c.from && into < c.to) ?? LAST;
}

function flightSecondsAt(t: number): number {
  const cut = cutAt(t);
  return cut.ride + (t - SET_FROM - cut.from);
}

function FlightClock({ secondsRef }: { readonly secondsRef: { current: number } }): null {
  useFrame(() => {
    secondsRef.current = flightSecondsAt(filmSeconds());
  }, -2);
  return null;
}

/** Drawn again only when the cut changes. */
const Flight = memo(FlightRideScene);

export function BoardingSet(): React.JSX.Element {
  const secondsRef = useRef(flightSecondsAt(filmSeconds()));
  const frame = useFilmFrame();
  const shot = cutAt(frame / TAKE_OFF_FPS).shot;
  return (
    <FilmStage shots={NO_SHOTS} tone="agx" exposure={1.1} far={80}>
      <color attach="background" args={['#cdd9df']} />
      <FlightClock secondsRef={secondsRef} />
      <Flight secondsRef={secondsRef} seat={SEAT} characterId="gymbro" shot={shot} sound={false} />
    </FilmStage>
  );
}
