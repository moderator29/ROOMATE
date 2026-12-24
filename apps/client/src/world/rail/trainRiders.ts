/**
 * The people riding each train at Riverside Central, so a train seen from
 * the platform is lived in: two sitting and two standing per car, in the
 * car's own frame. They ride with their train (`RiderSync` in the harness
 * moves them each frame) and are gone when it is.
 */

import { RAIL_SEAT, RIVERSIDE_CENTRAL, tailwayLine } from '@roomate/content';
import { makeCitizens, type CrowdPerson } from '@roomate/sim';
import { carCentres } from './Train.tsx';
import { TRACKS } from './Platforms.tsx';

const T = RIVERSIDE_CENTRAL.train;
const W = T.carWidth / 2;

export interface Rider {
  readonly track: number;
  /** Along the train from its stop position, metres. */
  readonly dx: number;
  readonly person: CrowdPerson;
}

/**
 * In a car: [along from the car's middle, across, facing, sitting]. A sitter
 * is on the middle of a seat (`seatPlaces`), not over the gap between two.
 */
const PLACES = [
  [-3.35, -(W - RAIL_SEAT.inM), 0, true],
  [3.35, W - RAIL_SEAT.inM, Math.PI, true],
  [0.7, 0.3, Math.PI / 2, false],
  [-6.9, -0.25, -Math.PI / 2, false],
] as const;

/** Every rider. The interior view seats its own two in the first car of platform 3's train. */
export function trainRiders(skipFirstCarOfTrack0: boolean): Rider[] {
  const spots: { track: number; dx: number; z: number; facing: number; seated: boolean }[] = [];
  TRACKS.forEach((track, t) => {
    const cars = tailwayLine(track.line)?.cars ?? 4;
    carCentres(0, track.heading, cars).forEach((cx, car) => {
      if (skipFirstCarOfTrack0 && t === 0 && car === 0) return;
      for (const [along, across, facing, seated] of PLACES) {
        spots.push({ track: t, dx: cx + along, z: track.z + across, facing, seated });
      }
    });
  });
  const looks = makeCitizens(
    'riverside-riders',
    { ways: [], stations: [{ id: 'home', kind: 'home', x: 0, z: 0, facing: 0, way: 0, at: 0 }] },
    spots.length,
  );
  return spots.flatMap((spot, index): Rider[] => {
    const look = looks[index]?.look;
    if (look === undefined) return [];
    return [
      {
        track: spot.track,
        dx: spot.dx,
        person: {
          id: `rider-${index}`,
          index: 1000 + index,
          tier: 'middle',
          x: spot.dx,
          z: spot.z,
          facing: spot.facing,
          speed: 0,
          activity: spot.seated ? 'sitting' : 'standing',
          look,
          workwear: null,
          seatY: spot.seated ? RAIL_SEAT.heightM : null,
          reason: null,
        },
      },
    ];
  });
}
