/**
 * The station drawn agrees with the network it shows: each track carries the
 * line and direction the timetable puts on that platform, the trains stop
 * inside the platform and vanish only inside the tunnels, and everybody
 * placed in the station is on a floor.
 */

import { PLATFORM_SHOW, RIVERSIDE_CENTRAL, tailwayLine } from '@roomate/content';
import { describe, expect, it } from 'vitest';
import { PORTAL_X, STOP_X, TRACKS } from './Platforms.tsx';
import { stationPeople } from './stationPeople.ts';
import { carCentres } from './Train.tsx';

const T = RIVERSIDE_CENTRAL.train;
const P = RIVERSIDE_CENTRAL.platforms;

describe('Riverside Central, drawn', () => {
  it('puts each line on the platform the timetable names', () => {
    for (const track of TRACKS) {
      const line = tailwayLine(track.line);
      expect(line?.platforms['central']?.[track.direction], track.platform).toBe(track.platform);
    }
  });

  it('stops every train wholly alongside its platform', () => {
    for (const track of TRACKS) {
      const cars = tailwayLine(track.line)?.cars ?? 0;
      const centres = carCentres(track.heading * STOP_X, track.heading, cars);
      for (const x of centres) {
        expect(Math.abs(x) + T.carLength / 2).toBeLessThanOrEqual(P.length / 2);
      }
    }
  });

  it('shows a train only once it is out of the tunnel, and until it is back in', () => {
    for (const track of TRACKS) {
      const line = tailwayLine(track.line);
      if (line === undefined) continue;
      const show = PLATFORM_SHOW[line.mode];
      const length = line.cars * (T.carLength + T.gap);
      /* First seen: the front at the approach distance, the tail still in the tunnel. */
      expect(STOP_X - show.approachMetres - length).toBeLessThan(-PORTAL_X);
      /* Last seen: the tail already past the far portal. */
      expect(STOP_X + show.departMetres - length).toBeGreaterThan(PORTAL_X);
    }
  });

  it('seats and stands everybody on a floor, never in the tracks', () => {
    const people = stationPeople(false);
    expect(people.length).toBeGreaterThan(10);
    expect(people.length).toBeLessThanOrEqual(20);
    for (const person of people) {
      for (const track of P.tracks) {
        expect(Math.abs(person.z - track), person.id).toBeGreaterThan(1.6);
      }
    }
  });
});
