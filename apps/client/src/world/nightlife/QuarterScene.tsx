/**
 * Lampside's nightlife quarter: Lantern Parade, Late Lane and the corner.
 *
 * One scene, two atmospheres (`mood.ts`). What is open, what the boards
 * say and whether the searchlights sweep all come from the sim's programme
 * at the scene's sim day and minute, the same rules the door and the box
 * office use. Mounted by the harness (`nightlife.html`) until Lane 2 places
 * Lampside in the city; then the district mounts this at its offset.
 */

import { useMemo } from 'react';
import { NIGHT_VENUES } from '@roomate/content';
import { venueNightAt } from '@roomate/sim';
import { QuarterBloom } from './QuarterBloom.tsx';
import { QuarterSky } from './QuarterSky.tsx';
import { QuarterStreet } from './QuarterStreet.tsx';
import { StreetLife } from './StreetLife.tsx';
import { VenueFronts } from './VenueFronts.tsx';
import { quarterMood, type QuarterTier, type QuarterTime } from './mood.ts';
import { headlineTonight } from './playbill.ts';
import { nightSources } from './sources.ts';

interface QuarterSceneProps {
  readonly time: QuarterTime;
  readonly tier: QuarterTier;
  /** The sim day and minute the quarter is shown at. */
  readonly day: number;
  readonly minute: number;
  readonly seed: number;
  readonly viewer: { readonly x: number; readonly z: number };
}

/** Real lights near the venue doors: the street's few that light people and cars. */
const DOOR_LIGHTS: readonly { at: [number, number, number]; colour: string }[] = [
  { at: [2.2, 3.2, -46], colour: '#38e8ff' },
  { at: [11.2, 3.4, -42], colour: '#ffd9a0' },
  { at: [-8.5, 3.0, -9.0], colour: '#ff9a5a' },
  { at: [-18, 3.2, -9.4], colour: '#ffb46b' },
  { at: [-38, 3.2, -9.2], colour: '#ffd08a' },
  { at: [24, 2.6, 8.0], colour: '#ffb46b' },
];

const DOOR_LIGHTS_BY_TIER: Readonly<Record<QuarterTier, number>> = { low: 0, mid: 3, high: 6 };

export function QuarterScene({
  time,
  tier,
  day,
  minute,
  seed,
  viewer,
}: QuarterSceneProps): React.JSX.Element {
  const mood = useMemo(() => quarterMood(time), [time]);
  const sources = useMemo(() => nightSources(), []);
  const clock = useMemo(() => ({ day, minuteOfDay: minute }), [day, minute]);
  const open = useMemo(
    () =>
      new Set(
        NIGHT_VENUES.filter((venue) => venueNightAt(venue.id, clock, seed) !== undefined).map(
          (venue) => venue.id,
        ),
      ),
    [clock, seed],
  );
  /* The night the clock is in: after midnight it is still the evening's programme. */
  const nightDay = minute < 6 * 60 ? day - 1 : day;
  const headline = headlineTonight(nightDay, seed);
  const night = mood.night > 0.5;
  const doorLights = night ? DOOR_LIGHTS.slice(0, DOOR_LIGHTS_BY_TIER[tier]) : [];

  return (
    <group>
      <color attach="background" args={[mood.background]} />
      <QuarterSky mood={mood} />
      <hemisphereLight
        args={[mood.hemiSky, mood.hemiGround, night ? 1.1 : mood.hemiStrength * 1.6]}
      />
      <directionalLight
        position={[mood.sunDirection.x * 100, mood.sunDirection.y * 100, mood.sunDirection.z * 100]}
        color={mood.sun}
        intensity={night ? 0.25 : mood.sunStrength}
      />
      {doorLights.map((light) => (
        <pointLight
          key={light.at.join(':')}
          position={light.at}
          color={light.colour}
          intensity={night ? 26 : 0}
          distance={16}
          decay={1.6}
        />
      ))}
      <QuarterStreet mood={mood} tier={tier} sources={sources} />
      <VenueFronts night={mood.night} open={open} day={nightDay} seed={seed} headline={headline} />
      <StreetLife night={night} viewer={viewer} />
      {tier !== 'low' && night && <QuarterBloom strength={0.48} radius={0.42} threshold={1.0} />}
    </group>
  );
}
