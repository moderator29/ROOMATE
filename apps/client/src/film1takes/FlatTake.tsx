/**
 * A slot take in Flat 3B: the game's directed stage on the game's flat,
 * with the flat's working things played from the take's cue sheet. The
 * socket, the fan and the AC are set through the sim's own `setDevice` and
 * shown by the game's own `DeviceAnimator`; the floor's crumbs are the
 * sim's, swept by the sim's own stroke maths. Everything is a function of
 * the film's frame.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import {
  BREEZE,
  FLAT_3B,
  FLAT_3C,
  NUMBER_14_THIRD,
  TERN_HOUSE_12A,
  TERN_LANDING_12,
  TERN_LOBBY,
  type InteriorDef,
  type MeetSlotTake,
  type SlotStage,
  type TakeInterior,
} from '@roomate/content';
import {
  createHomeState,
  seedFromString,
  setDevice,
  type DeviceState,
  type FloorDirt,
} from '@roomate/sim';
import { sceneClock } from '../comedy/directed/DirectedStage.tsx';
import { FlatReel } from '../dev/film/FlatReel.tsx';
import { ownClock } from '../dev/film/filmClock.ts';
import { DeviceAnimator } from '../game/devices/DeviceAnimator.tsx';
import { useGameStore } from '../game/store.ts';
import { Breeze } from '../scene/Breeze.tsx';
import { FloorCrumbs } from '../scene/FloorCrumbs.tsx';
import { SockOnFloor } from '../scene/SockShape.tsx';
import type { Motion } from '../scene/motion.ts';
import { filmSeconds, useFilmFrame } from '../film1/clock.ts';
import { waitFor } from '../film1/loading.ts';
import { useFilmLips } from '../film1/lips.ts';
import { actTake } from './takeLips.ts';
import { TakeConfrontationCard } from './TakeConfrontation.tsx';

type Clock = ReturnType<typeof ownClock>;

const FLOOR_SEED = seedFromString(FLAT_3B.id);

/** The interiors a flat-style take stands in; the street has its own set (`StreetTake`). */
const INTERIORS: Readonly<Record<Exclude<TakeInterior, 'market-row'>, InteriorDef>> = {
  'flat-3b': FLAT_3B,
  'number-14-third': NUMBER_14_THIRD,
  'flat-3c': FLAT_3C,
  'tern-lobby': TERN_LOBBY,
  'tern-landing-12': TERN_LANDING_12,
  'tern-12a': TERN_HOUSE_12A,
};
const HOME = createHomeState(FLAT_3B, 0.6);

/** The devices as the cue sheet has them at a moment. */
export function devicesAt(stage: SlotStage, t: number): readonly DeviceState[] {
  let home = HOME;
  for (const cue of stage.devices) {
    if (cue.at > t) continue;
    const set = setDevice(home, cue.objectId, cue.setting);
    if (set.ok) home = set.home;
  }
  return home.devices;
}

function deviceKey(devices: readonly DeviceState[]): string {
  return devices.map((d) => `${d.objectId}:${String(d.setting)}`).join(',');
}

/** When the bills' fan last came on at or before a moment, or null. */
function fanOnAt(stage: SlotStage, t: number): number | null {
  let on: number | null = null;
  for (const cue of stage.devices) {
    if (cue.objectId !== BREEZE.billsFan || cue.at > t) continue;
    on = cue.setting > 0 ? (on ?? cue.at) : null;
  }
  return on;
}

/** Both clocks from the film's frame, and the devices into the store the animator reads. */
function Driver({ stage, clock }: { readonly stage: SlotStage; readonly clock: Clock }): null {
  const shown = useRef('');
  useFrame(() => {
    const t = filmSeconds();
    clock.ready = sceneClock.ready;
    clock.time = t;
    sceneClock.time = t;
    const devices = devicesAt(stage, t);
    const key = deviceKey(devices);
    if (key === shown.current) return;
    shown.current = key;
    useGameStore.setState({ devices });
  }, -10);
  return null;
}

/** The floor's crumbs: the take's levels, a swept patch clean once its sweep is done. */
function Crumbs({ stage }: { readonly stage: SlotStage }): React.JSX.Element {
  const frame = useFilmFrame();
  const done = stage.sweeps
    .filter((sweep) => frame / 30 >= sweep.to)
    .map((sweep) => sweep.patch)
    .join(',');
  const floor = useMemo<FloorDirt>(() => {
    const cleaned = new Set(done.split(','));
    return Object.fromEntries(
      Object.entries(stage.floor).map(([patch, level]) => [patch, cleaned.has(patch) ? 0 : level]),
    );
  }, [stage.floor, done]);
  return (
    <FloorCrumbs
      floor={floor}
      seed={FLOOR_SEED}
      sweeps={() => {
        const t = filmSeconds();
        return stage.sweeps
          .filter((sweep) => t >= sweep.from && t < sweep.to)
          .map((sweep) => ({
            patchId: sweep.patch,
            progress: (t - sweep.from) / (sweep.to - sweep.from),
          }));
      }}
    />
  );
}

/** What lies on the floor until a paw closes on it. */
function FloorThings({ stage }: { readonly stage: SlotStage }): React.JSX.Element {
  const groups = useRef<(Group | null)[]>([]);
  useFrame(() => {
    const t = filmSeconds();
    stage.things.forEach((thing, i) => {
      const group = groups.current[i];
      if (group) group.visible = thing.until === undefined || t < thing.until;
    });
  });
  return (
    <group>
      {stage.things.map((thing, i) => (
        <group
          key={`${thing.kind}-${String(i)}`}
          ref={(g) => {
            groups.current[i] = g;
          }}
          position={[thing.at[0], 0, thing.at[1]]}
          rotation={[0, thing.turn, 0]}
        >
          <SockOnFloor />
        </group>
      ))}
    </group>
  );
}

/** The flat's own working things: its devices, its floor, its air. */
function FlatLife({ stage }: { readonly stage: SlotStage }): React.JSX.Element {
  const listener = useRef<Motion>({ x: 4.2, z: 3, facing: 0, speed: 0, action: null });
  const objects = FLAT_3B.objects;
  return (
    <>
      <DeviceAnimator objects={objects} motion={listener} />
      <Crumbs stage={stage} />
      <FloorThings stage={stage} />
      <Breeze
        objects={objects}
        devices={() => useGameStore.getState().devices}
        seconds={filmSeconds}
        clearing={() => false}
        fanOnAt={() => fanOnAt(stage, filmSeconds())}
      />
    </>
  );
}

type IndoorTake = MeetSlotTake & { readonly interior: Exclude<TakeInterior, 'market-row'> };

/** True for a take shot inside a home, which this stage can build. */
export function isIndoorTake(take: MeetSlotTake): take is IndoorTake {
  return take.interior !== 'market-row';
}

export function FlatTake({ take }: { readonly take: IndoorTake }): React.JSX.Element {
  const clock = useMemo(ownClock, []);
  const lips = useFilmLips();
  const acting = useMemo(() => actTake(lips, take.voices), [lips, take.voices]);
  useEffect(() => {
    sceneClock.ready = false;
    return waitFor(() => !sceneClock.ready);
  }, []);
  useEffect(() => () => useGameStore.setState({ devices: [] }), []);
  const interior = INTERIORS[take.interior];
  return (
    <FlatReel
      scene={take.scene}
      script={take.script}
      seconds={take.scene.seconds}
      night={take.night}
      interior={interior}
      clock={clock}
      inStage={
        <>
          <Driver stage={take.stage} clock={clock} />
          {take.interior === 'flat-3b' ? <FlatLife stage={take.stage} /> : null}
        </>
      }
      over={
        take.confrontation === undefined ? undefined : (
          <TakeConfrontationCard
            card={take.confrontation}
            rentInJarMinor={take.script.purseMinor}
          />
        )
      }
      bubbles={take.bubbles === true}
      acting={acting}
    />
  );
}
