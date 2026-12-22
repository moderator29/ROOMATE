/**
 * Riverside Central in the game: the whole station, mounted round the player.
 *
 * `HouseScene` is told the place draws its own world (`outside="own"`), so
 * this brings the hall, the gates, the platforms and their trains, the
 * people and the light. The trains run to the game's own clock, so the
 * board over the concourse is the timetable the map sells tickets for. The
 * player's plan is the hall up to the gate line (`content/rail/place.ts`);
 * the station is built round its own origin, so it is moved by
 * `STATION_OFFSET` to sit on that plan.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { STATION_OFFSET, STATION_PLAY } from '@roomate/content';
import { useGameStore } from '../../game/store.ts';
import { useGraphicsTier } from '../../render/graphicsTier.ts';
import { Station, StationCrowd, StationLight } from './StationWorld.tsx';
import { trainRiders } from './trainRiders.ts';

interface StationPlaceProps {
  /** Where the player is, in the plan's metres. Read every frame. */
  readonly motion: { readonly current: { readonly x: number; readonly z: number } };
  /** The hour of the day, 0 to 24. */
  readonly hour: number;
}

/** The game's clock as one running minute, the number the timetable is read at. */
function simMinute(): number {
  const { clock } = useGameStore.getState();
  return clock.day * 1440 + clock.minuteOfDay;
}

export function StationPlace({ motion, hour }: StationPlaceProps): React.JSX.Element {
  const { tier } = useGraphicsTier();
  const night = hour >= 19 || hour < 6;
  const minuteRef = useRef(simMinute());
  const viewer = useRef({ x: 0, z: 0 });
  useFrame(() => {
    minuteRef.current = simMinute();
    viewer.current.x = motion.current.x - STATION_OFFSET.x;
    viewer.current.z = motion.current.z - STATION_OFFSET.z;
  });
  const riders = useMemo(() => trainRiders(false), []);
  const sky = night ? STATION_PLAY.nightSky : STATION_PLAY.daySky;

  return (
    <group position={[STATION_OFFSET.x, 0, STATION_OFFSET.z]}>
      <color attach="background" args={[sky]} />
      {/* The game's lens stops at a hundred metres: the haze closes before it does. */}
      <fog attach="fog" args={[sky, STATION_PLAY.hazeFrom, STATION_PLAY.hazeTo]} />
      <StationLight night={night} tier={tier} />
      <Station
        night={night}
        minuteRef={minuteRef}
        minuteOfDay={Math.floor(hour * 60)}
        interior={false}
        tier={tier}
      />
      <StationCrowd
        interior={false}
        minuteRef={minuteRef}
        viewerRef={viewer}
        riders={riders}
        parkedTrack={undefined}
      />
    </group>
  );
}
