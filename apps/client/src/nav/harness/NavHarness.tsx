/**
 * The live street with the mini map and the trail on it, until the game's own
 * HUD mounts them. Developer tool: `/nav.html`, in no build.
 *
 * It is the game's street, stick and street HUD, put together the way
 * `FlatGame` does, with the lane's trail and map added. Nothing is staged.
 *
 * The street HUD here is the older one, whose left column stands where the
 * upright HUD (`origin/d21-upright`) keeps room for the map, so that column is
 * hidden. Everything else is the game's.
 *
 * `?walk=1` walks him along the way; `?to=` a place on Market Row by the end of its address; `?from=x,z,facing`
 * where he stands (the doorstep of Number 14 by default); `?hour=` with
 * `?debug=1`, as in the game.
 */

import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Group, Quaternion, Vector3 } from 'three';
import { CLOCK, SEED_DISTRICT } from '@roomate/content';
import { createClock, signalSeconds, tickClock, type MoverState } from '@roomate/sim';
import { StreetHud } from '../../hud/StreetHud.tsx';
import { Joystick } from '../../input/Joystick.tsx';
import { useInput, type InputSource } from '../../input/useInput.ts';
import type { Motion } from '../../scene/motion.ts';
import { streetDoorstep } from '../../world/marketRowLayout.ts';
import { useGameStore } from '../../game/store.ts';
import { WorldWarmUp } from '../../perf/WorldWarmUp.tsx';
import { debugHour } from '../../perf/stats.ts';
import { useDriving } from '../../state/driving.ts';
import { useProfile } from '../../state/profile.ts';
import { usePlace } from '../../world/place/placeStore.ts';
import { GuideTrail } from '../GuideTrail.tsx';
import { DriveMap, SlotMap } from '../MiniMap.tsx';
import { driveNow, useParkedVehicles } from '../driveFeed.ts';
import { useGuidePose, type GuidePoseRef } from '../guidePose.ts';
import { crossingAhead } from '../crossingAhead.ts';
import { guideNow, useGuide } from '../guideStore.ts';
import { signalNow, useSignalClock } from '../signalClock.ts';
import { useGuidePin } from '../useGuideFollower.ts';
import { steerAlong } from '../steer.ts';
import { detour, driveAlong } from './driver.ts';
import styles from './harness.module.css';

const StreetScene = lazy(() =>
  import('../../world/StreetScene.tsx').then((m) => ({ default: m.StreetScene })),
);

const query = new URLSearchParams(window.location.search);
const WALKER = 'billpayer';

function startAt(): MoverState {
  const [x, z, facing] = (query.get('from') ?? '').split(',').map(Number);
  if (x !== undefined && z !== undefined && Number.isFinite(x) && Number.isFinite(z)) {
    return { x, z, facing: facing ?? 0, speed: 0 };
  }
  return { ...streetDoorstep(), speed: 0 };
}

/** `?walk=1`: he walks or drives the way by himself, and waits at a red figure. */
function byHimself(own: InputSource, at: GuidePoseRef): InputSource {
  return {
    setStick: own.setStick,
    read: (seconds) => driveAlong() ?? steerAlong(at.current) ?? own.read(seconds),
  };
}

/** The nearest thing the scene has standing on the road to where the drive says the car is. */
let carInScene: () => readonly [number, number, number] | null = () => null;

function SceneProbe(): null {
  const scene = useThree((state) => state.scene);
  useEffect(() => {
    const at = new Vector3();
    const turn = new Quaternion();
    const ahead = new Vector3();
    carInScene = () => {
      const drive = driveNow();
      let best: readonly [number, number, number] | null = null;
      let least = 6;
      scene.traverse((object) => {
        if (!(object instanceof Group) || !object.visible || object.children.length === 0) return;
        object.getWorldPosition(at);
        if (Math.abs(at.y) > 0.4) return;
        const off = Math.hypot(at.x - drive.x, at.z - drive.z);
        if (off >= least) return;
        least = off;
        object.getWorldQuaternion(turn);
        ahead.set(0, 0, 1).applyQuaternion(turn);
        best = [at.x, at.z, Math.atan2(ahead.x, ahead.z)];
      });
      return best;
    };
    return () => {
      carInScene = () => null;
    };
  }, [scene]);
  return null;
}

/**
 * The street's signal clock, kept a second time: the same start and the same
 * ticks as `CityLife` gives the poles, until the street lends its own.
 */
function SignalClockTwin({ hour }: { readonly hour: number }): null {
  const seconds = useRef(0);
  const clock = useRef(createClock(2, hour));
  useSignalClock(seconds);
  useFrame((_, delta) => {
    clock.current = tickClock(clock.current, Math.min(delta, CLOCK.maxFrameSeconds));
    seconds.current = signalSeconds(clock.current.day, clock.current.minuteOfDay);
  });
  return null;
}

/** For a shooting script: every stand in one page load. */
interface NavStage {
  readonly stand: (x: number, z: number, facing: number, to: string) => void;
  readonly toPoint: (x: number, z: number) => void;
  readonly toPlace: (to: string) => void;
  readonly stop: () => void;
  /** Hold this way at the wheel whatever the route says; null gives the way back. */
  readonly detour: (x: number | null, z: number) => void;
  /** What the drive says of the car, beside where the scene has really put it. */
  readonly car: () => string;
  readonly now: () => string;
}

declare global {
  interface Window {
    __navStage?: NavStage;
  }
}

export function NavHarness(): React.JSX.Element {
  const [stand, setStand] = useState(() => ({ start: startAt(), arrivals: 0 }));
  const { start, arrivals } = stand;
  const driving = useDriving((s) => s.riding !== null);
  const parked = useParkedVehicles();
  const standing = useRef(parked);
  standing.current = parked;
  const own = useInput();
  const focus = useRef<[number, number, number]>([start.x, 0.6, start.z]);
  const motion = useRef<Motion>({ ...start, action: null });
  useGuidePose(motion);
  useGuidePin();
  const [hour] = useState(() => {
    const asked = debugHour() ?? 14;
    /* Before the street mounts: it reads the day off the game's clock once. */
    useGameStore.getState().patch({ clock: { day: 2, minuteOfDay: Math.round(asked * 60) } });
    return asked;
  });
  const input = useMemo(() => (query.get('walk') === '1' ? byHimself(own, motion) : own), [own]);

  useEffect(() => {
    window.__navStage = {
      stand: (x, z, facing, to) => {
        useGuide.getState().stop();
        setStand((was) => ({ start: { x, z, facing, speed: 0 }, arrivals: was.arrivals + 1 }));
        motion.current = Object.assign(motion.current, { x, z, facing });
        if (to !== '') useGuide.getState().toPlace(`${SEED_DISTRICT}/${to}`);
      },
      toPoint: (x, z) => {
        useGuide.getState().toPoint(SEED_DISTRICT, { x, z });
      },
      toPlace: (to) => {
        useGuide.getState().toPlace(`${SEED_DISTRICT}/${to}`);
      },
      stop: () => {
        useGuide.getState().stop();
      },
      detour: (x, z) => {
        detour.toward = x === null ? null : { x, z };
      },
      car: () => {
        const { x, z, heading, speedMps } = driveNow();
        return JSON.stringify({
          x,
          z,
          heading,
          speedMps,
          scene: carInScene(),
          t: performance.now(),
        });
      },
      now: () => {
        const { status, steps, note, route } = useGuide.getState();
        const crossing = crossingAhead();
        return JSON.stringify({
          status,
          at: [motion.current.x.toFixed(1), motion.current.z.toFixed(1)],
          left: guideNow.following?.leftM.toFixed(1),
          crossing: crossing?.says,
          junction: crossing?.step.junction,
          seconds: signalNow()?.toFixed(1),
          note,
          kind: route?.kind,
          along: guideNow.following?.along.toFixed(1),
          car: driveNow().driving
            ? [driveNow().x.toFixed(1), driveNow().z.toFixed(1), driveNow().speedMps.toFixed(1)]
            : null,
          parked: standing.current.map(({ x, z }) => [x.toFixed(1), z.toFixed(1)]),
          steps: steps.map((step) => `${step.say}@${step.along.toFixed(0)}`).join(' '),
        });
      },
    };
    return () => {
      delete window.__navStage;
    };
  }, []);

  useEffect(() => {
    /* Put there, not sent there: a journey waits behind a door this page does not have. */
    usePlace.setState({ place: SEED_DISTRICT });
    useProfile.setState({ characterId: WALKER });
    /* The game's own loop is not running here, so the hour asked for is put on its clock. */
    useGameStore
      .getState()
      .patch({ clock: { day: 2, minuteOfDay: Math.round((debugHour() ?? 14) * 60) } });
    const to = query.get('to');
    if (to !== null) useGuide.getState().toPlace(`${SEED_DISTRICT}/${to}`);
    /* Once: a stand sets its own way. */
  }, []);

  return (
    <div className={styles.page}>
      <Suspense fallback={null}>
        <StreetScene
          characterId={WALKER}
          start={start}
          arrivals={arrivals}
          input={input}
          focusRef={focus}
          motionRef={motion}
        >
          <WorldWarmUp />
          <SignalClockTwin hour={hour} />
          <SceneProbe />
          <GuideTrail />
        </StreetScene>
      </Suspense>
      <Joystick onChange={input.setStick} />
      <StreetHud />
      {/* The HUD lane's own boxes, to the pixel: `map` on foot, `drive-map` at the wheel. */}
      {driving ? (
        <div className={styles.driveSlot}>
          <DriveMap />
        </div>
      ) : (
        <div className={styles.slot}>
          <SlotMap />
        </div>
      )}
    </div>
  );
}
