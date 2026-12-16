/**
 * Where the wet kerb road shows a light: one streak per source, running
 * from the kerb edge out across the lanes toward a driver pulling in. The
 * canopy's orange line lays a streak every few metres, the lit zone posts a
 * yellow one each, the blue glazing a fainter one, and the no-waiting post
 * a red one. Pure, so the layout is tested without a canvas.
 */

import { AIRPORT_NIGHT_FRONT, AIRPORT_SIGN_COPY, airportSigns } from '@roomate/content';
import { LANDSIDE } from '../buildings/landsidePlan.ts';

export interface Streak {
  readonly x: number;
  readonly colour: string;
  /** 0 to 1 of the full streak strength. */
  readonly weight: number;
}

const LOOK = AIRPORT_NIGHT_FRONT.streaks;

/** The stretch of kerb in front of the hall, between the two wings. */
export function frontSpan(): readonly [number, number] {
  const west = LANDSIDE.wings[0]?.to ?? LANDSIDE.canopy.from;
  const east = LANDSIDE.wings[1]?.from ?? LANDSIDE.canopy.to;
  return [west, east];
}

export function nightStreaks(): readonly Streak[] {
  const [x0, x1] = frontSpan();
  const streaks: Streak[] = [];
  for (let x = x0 + 1.5; x <= x1 - 1.5; x += 3) {
    streaks.push({ x, colour: LOOK.orange, weight: 0.55 });
  }
  for (let x = x0 + 3; x <= x1 - 3; x += 6) {
    streaks.push({ x: x + 1.2, colour: LOOK.blue, weight: 0.4 });
  }
  /* The kerb posts: zone posts in yellow, the no-waiting post in red. */
  for (const sign of airportSigns()) {
    if (sign.kind !== 'totem' || sign.at[2] < LANDSIDE.canopy.z1) continue;
    const x = sign.at[0];
    if (x < x0 || x > x1) continue;
    streaks.push({
      x,
      colour: sign.face.label === AIRPORT_SIGN_COPY.noStopping ? LOOK.red : LOOK.yellow,
      weight: 1,
    });
  }
  return streaks;
}
