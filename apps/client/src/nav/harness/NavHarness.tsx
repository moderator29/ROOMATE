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
import { useFrame } from '@react-three/fiber';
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
import { usePlace } from '../../world/place/placeStore.ts';
import { GuideTrail } from '../GuideTrail.tsx';
import { SlotMap } from '../MiniMap.tsx';
import { useGuidePose, type GuidePoseRef } from '../guidePose.ts';
import { crossingAhead } from '../crossingAhead.ts';
import { guideNow, useGuide } from '../guideStore.ts';
import { signalNow, useSignalClock } from '../signalClock.ts';
import { steerAlong } from '../steer.ts';
import styles from './harness.module.css';

const StreetScene = lazy(() =>
  import('../../world/StreetScene.tsx').then((m) => ({ default: m.StreetScene })),
);

const query = new URLSearchParams(window.location.search);

function startAt(): MoverState {
  const [x, z, facing] = (query.get('from') ?? '').split(',').map(Number);
  if (x !== undefined && z !== undefined && Number.isFinite(x) && Number.isFinite(z)) {
    return { x, z, facing: facing ?? 0, speed: 0 };
  }
  return { ...streetDoorstep(), speed: 0 };
}

/** `?walk=1`: he walks the way by himself, and waits at a red figure. */
function byHimself(own: InputSource, at: GuidePoseRef): InputSource {
  return { setStick: own.setStick, read: () => steerAlong(at.current) ?? own.read() };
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
  readonly stop: () => void;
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
  const own = useInput();
  const focus = useRef<[number, number, number]>([start.x, 0.6, start.z]);
  const motion = useRef<Motion>({ ...start, action: null });
  useGuidePose(motion);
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
      stop: () => {
        useGuide.getState().stop();
      },
      now: () => {
        const { status, steps } = useGuide.getState();
        const crossing = crossingAhead();
        return JSON.stringify({
          status,
          at: [motion.current.x.toFixed(1), motion.current.z.toFixed(1)],
          left: guideNow.following?.leftM.toFixed(1),
          crossing: crossing?.says,
          junction: crossing?.step.junction,
          seconds: signalNow()?.toFixed(1),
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
    /* The game's own loop is not running here, so the hour asked for is put on its clock. */
    useGameStore
      .getState()
      .patch({ clock: { day: 2, minuteOfDay: Math.round((debugHour() ?? 14) * 60) } });
    const to = query.get('to');
    if (to !== null) useGuide.getState().toPlace(`${SEED_DISTRICT}/${to}`);
    /* Once: a stand sets its own way. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={styles.page}>
      <Suspense fallback={null}>
        <StreetScene
          characterId="billpayer"
          start={start}
          arrivals={arrivals}
          input={input}
          focusRef={focus}
          motionRef={motion}
        >
          <WorldWarmUp />
          <SignalClockTwin hour={hour} />
          <GuideTrail />
        </StreetScene>
      </Suspense>
      <Joystick onChange={input.setStick} side="left" />
      <StreetHud />
      {/* The HUD lane's own box for the `map` slot, to the pixel: size, place, corner. */}
      <div className={styles.slot}>
        <SlotMap />
      </div>
    </div>
  );
}
