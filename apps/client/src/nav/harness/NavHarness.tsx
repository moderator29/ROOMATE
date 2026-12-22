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
import { SEED_DISTRICT } from '@roomate/content';
import type { MoverState } from '@roomate/sim';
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
import { wayLeft } from '../paintMini.ts';
import { guideNow, useGuide } from '../guideStore.ts';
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

/** `?walk=1`: the stick, held along the way being shown. Let go when there is none. */
function alongTheWay(own: InputSource, at: GuidePoseRef): InputSource {
  return {
    setStick: own.setStick,
    read: () => {
      const { route } = useGuide.getState();
      const along = guideNow.following?.along;
      if (route === null || along === undefined) return own.read();
      const ahead = wayLeft(route.points, along + 0.9)[0];
      if (ahead === undefined) return own.read();
      const dx = ahead.x - at.current.x;
      const dz = ahead.z - at.current.z;
      const metres = Math.hypot(dx, dz);
      return metres < 0.15 ? own.read() : { x: dx / metres, z: dz / metres, run: false };
    },
  };
}

export function NavHarness(): React.JSX.Element {
  const [start] = useState(startAt);
  const own = useInput();
  const focus = useRef<[number, number, number]>([start.x, 0.6, start.z]);
  const motion = useRef<Motion>({ ...start, action: null });
  useGuidePose(motion);
  const input = useMemo(() => (query.get('walk') === '1' ? alongTheWay(own, motion) : own), [own]);

  useEffect(() => {
    usePlace.getState().placeAt(SEED_DISTRICT, start);
    /* The game's own loop is not running here, so the hour asked for is put on its clock. */
    useGameStore
      .getState()
      .patch({ clock: { day: 2, minuteOfDay: Math.round((debugHour() ?? 14) * 60) } });
    const to = query.get('to');
    if (to !== null) useGuide.getState().toPlace(`${SEED_DISTRICT}/${to}`);
  }, [start]);

  return (
    <div className={styles.page}>
      <Suspense fallback={null}>
        <StreetScene
          characterId="billpayer"
          start={start}
          arrivals={0}
          input={input}
          focusRef={focus}
          motionRef={motion}
        >
          <WorldWarmUp />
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
