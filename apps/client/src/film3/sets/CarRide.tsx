/**
 * A ride in the crew's car with everybody talking, for The World: who sits
 * where, what is said, the angles and the run of street under each. The
 * driver's paws are on the wheel the whole way. It plays in the drive's own
 * seconds of the film page's clock.
 */

import { useEffect, useMemo, useRef } from 'react';
import type { CharacterId, HeroDoor } from '@roomate/content';
import { levelAt, voiceTakeLips, type VoiceEnvelope } from '../../scene/face/lipFlap.ts';
import type { HeroCarRig } from '../../world/vehicles/hero/heroCar.ts';
import { tripAt, tripBeats, type Passenger } from '../../world/vehicles/hero/ride.ts';
import { Actors, motionAt, type Cast } from '../cast.tsx';
import { filmSeconds } from '../clock.ts';
import { FilmStage } from '../FilmStage.tsx';
import { pendingStarted } from '../loading.ts';
import type { Shot } from '../ShotCamera.tsx';
import {
  FilmCar,
  holdWheel,
  ridePose,
  useCarAnchor,
  wheelSway,
  type CarPose,
} from '../props/FilmCar.tsx';
import { KERB_CAR } from './KerbSet.tsx';
import { WinterRow } from './WinterRow.tsx';

/** The second of the page's clock a ride opens on. */
export const RIDE_START = 42;

/** What is said: a take, by whom, and when. The shot's sound keeps the same seconds (`tools/film4/cues.ts`). */
export interface RideLine<K extends string> {
  readonly id: string;
  readonly who: K;
  readonly at: number;
}

export interface Ride<K extends CharacterId> {
  readonly crew: Readonly<Record<K, Passenger>>;
  readonly driver: K;
  /** How far his seat is run up to the wheel, metres: less for longer arms. */
  readonly seatUpM?: number;
  readonly lines: readonly RideLine<K>[];
  readonly shots: readonly Shot[];
  /** Each angle has its own run of the sunny stretch, so the street never ends. */
  readonly stretches: readonly { readonly from: number; readonly x0: number }[];
  /** Faces and looks, each frame, once everybody sits. */
  readonly act: (cast: Cast<K>, t: number, rig: HeroCarRig | null) => void;
  /** What else rides, in the car's frame. */
  readonly children?: React.ReactNode;
}

const CRUISE = 4.6;
const SHUT: Readonly<Record<HeroDoor, number>> = { fl: 0, fr: 0, rl: 0, rr: 0 };
const VIEWER = { x: KERB_CAR.x, z: KERB_CAR.z - 2 } as const;
/** No line is longer, seconds. */
const LONGEST = 6;

function poseOn(stretches: Ride<CharacterId>['stretches']): (t: number) => CarPose {
  return (t) => {
    const stretch = [...stretches].reverse().find((s) => t >= s.from) ?? stretches[0];
    const x = (stretch?.x0 ?? 0) + (t - (stretch?.from ?? t)) * CRUISE;
    return {
      x,
      z: KERB_CAR.z,
      heading: KERB_CAR.heading,
      rolled: x,
      bounce: Math.sin(t * 9.1) * 0.006 + Math.sin(t * 3.7 + 1) * 0.004,
      pitch: Math.sin(t * 2.3) * 0.002,
      steer: wheelSway(t),
      dash: 1,
    };
  };
}

export function CarRide<K extends CharacterId>(ride: Ride<K>): React.JSX.Element {
  const { crew, driver, seatUpM, lines, shots, stretches, act, children } = ride;
  const { cast, order, who, riding } = useMemo(() => {
    const order = Object.keys(crew) as K[];
    const list = order.map((k) => crew[k]);
    const each = <V,>(of: (k: K) => V): Record<K, V> =>
      Object.fromEntries(order.map((k) => [k, of(k)])) as Record<K, V>;
    return {
      order,
      cast: each(() => motionAt(0, 0)),
      who: each<CharacterId>((k) => k),
      riding: tripAt(tripBeats(list).away + 2, list).passengers,
    };
  }, [crew]);
  const pose = useMemo(() => poseOn(stretches), [stretches]);
  const rig = useRef<HeroCarRig | null>(null);
  const anchor = useCarAnchor(rig);
  const lips = useRef<ReadonlyMap<string, VoiceEnvelope> | null>(null);
  useEffect(() => {
    const done = pendingStarted();
    voiceTakeLips()
      .then((loaded) => {
        lips.current = loaded;
      })
      .catch(() => {
        /* No envelopes: the mouths stay shut, the picture still plays. */
      })
      .finally(done);
  }, []);

  const direct = (): void => {
    order.forEach((k, i) => {
      const p = riding[i];
      if (p === undefined) return;
      const m = cast[k];
      ridePose(m, p);
      /* Sat, he looks about from his seat: the trip still has him turned to his door. */
      if (m.rest) {
        m.x = m.rest.origin.x;
        m.z = m.rest.origin.z;
        m.facing = m.rest.facing;
      }
    });
    holdWheel(rig.current, cast[driver], seatUpM);
    act(cast, filmSeconds(), rig.current);
  };
  const talk = (k: K, t: number): number => {
    const line = lines.find((l) => l.who === k && t >= l.at && t < l.at + LONGEST);
    const envelope = line === undefined ? undefined : lips.current?.get(line.id);
    return line === undefined || envelope === undefined ? 0 : levelAt(envelope, t - line.at);
  };

  return (
    <FilmStage shots={shots} anchor={anchor} tone="agx" exposure={1.0}>
      <WinterRow hour={10.4} viewer={VIEWER}>
        <FilmCar pose={pose} doors={() => SHUT} rigRef={rig}>
          <Actors cast={cast} who={who} direct={direct} talk={talk} />
          {children}
        </FilmCar>
      </WinterRow>
    </FilmStage>
  );
}
