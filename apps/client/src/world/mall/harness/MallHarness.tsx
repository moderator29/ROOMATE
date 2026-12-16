/**
 * The mall harness: Quay Galleria drawn, measured and explorable before it
 * is placed in Tower Quay. A developer tool, like `world.html`, left out of
 * the published build. `?view=` picks a framing (`views.ts`), `?hour=` the
 * time of day, `?t=` the sim second the moving parts start from, and
 * `?panel=off` hides the measurements for a clean shot.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { ACESFilmicToneMapping, Vector3 } from 'three';
import {
  MALL_LEVELS,
  MALL_LIFT_TUNING,
  MALL_LIFTS,
  MALL_NAME,
  MALL_UNITS,
  mallFloorUnder,
  mallTenantById,
} from '@roomate/content';
import { emptyInventory, liftDisplayStop, liftSpec, openWallet, type Holdings } from '@roomate/sim';
import { Measure, type RenderCost } from '../../preview/Measure.tsx';
import { exposeStatsForDebug } from '../../../perf/stats.ts';
import type { Sensed } from '../EntranceDoors.tsx';
import { LiftDesk } from '../Lifts.tsx';
import { Mall } from '../Mall.tsx';
import { MallLight } from '../MallLight.tsx';
import { MallLook } from '../MallLook.tsx';
import { MallOutside } from '../MallOutside.tsx';
import { ShopSheet } from '../ShopSheet.tsx';
import { mallTextureBytes } from '../mallBudget.ts';
import { MALL_VIEWS, isMallView, type MallView } from '../views.ts';
import '../../../styles/global.css';
import './harness.css';

function query(name: string): string | null {
  return new URLSearchParams(window.location.search).get(name);
}

function numberParam(name: string, fallback: number): number {
  const value = Number(query(name) ?? '');
  return query(name) !== null && Number.isFinite(value) ? value : fallback;
}

/** Feeds the camera's position to the doors and the crowd, as the player stand-in. */
function CameraSensor({
  into,
  viewer,
}: {
  readonly into: React.RefObject<Sensed[]>;
  readonly viewer: React.RefObject<{ x: number; z: number; floorY: number }>;
}): null {
  useFrame(({ camera }) => {
    into.current[0] = { x: camera.position.x, z: camera.position.z };
    viewer.current.x = camera.position.x;
    viewer.current.z = camera.position.z;
    /* The floor the camera's eye stands over: the highest level at or below it. */
    viewer.current.floorY = mallFloorUnder(camera.position.y);
  });
  return null;
}

export function MallHarness(): React.JSX.Element {
  /* `?debug=1`: the crowd's tiers and the frame's cost, readable by the stills tool. */
  useEffect(exposeStatsForDebug, []);
  const asked = query('view');
  const view: MallView = isMallView(asked) ? asked : 'atrium';
  const framing = MALL_VIEWS[view];
  const hour = numberParam('hour', 13);
  const startAt = numberParam('t', 0);
  const showPanel = query('panel') !== 'off';
  const desk = useMemo(() => new LiftDesk(), []);
  const clockStart = useRef<number | null>(null);
  const seconds = useCallback((): number => {
    const now = performance.now() / 1000;
    if (clockStart.current === null) clockStart.current = now;
    return startAt + (now - clockStart.current);
  }, [startAt]);
  const sensed = useRef<Sensed[]>([]);
  const viewer = useRef({
    x: framing.position[0],
    z: framing.position[2],
    floorY: mallFloorUnder(framing.position[1]),
  });
  const readSensed = useCallback((): readonly Sensed[] => sensed.current, []);
  const [cost, setCost] = useState<RenderCost | null>(null);
  const [floors, setFloors] = useState<string>('');
  const onSample = useCallback(
    (sample: RenderCost) => {
      setCost(sample);
      setFloors(
        MALL_LIFTS.map((lift) => {
          const state = desk.states.get(lift.id);
          if (state === undefined) return '-';
          const stops = lift.stops.map(
            (stop) => MALL_LEVELS.find((level) => level.id === stop)?.y ?? 0,
          );
          const plate = lift.stops[liftDisplayStop(liftSpec(stops, MALL_LIFT_TUNING), state)];
          return MALL_LEVELS.find((level) => level.id === plate)?.plate ?? '-';
        }).join(' / '),
      );
    },
    [desk],
  );
  const target = useMemo(() => new Vector3(...framing.target), [framing]);
  const focus = useRef<readonly [number, number, number]>(framing.target);
  const southLift = MALL_LIFTS[0];

  const night = hour < 7 || hour >= 19;
  /* A shopper's purse and bag: the sim's own wallet, opened with 300 Coins. */
  const [holdings, setHoldings] = useState<Holdings>(() => ({
    wallet: openWallet('shopper', 30_000, { day: 1, minuteOfDay: hour * 60 }),
    inventory: emptyInventory(),
  }));
  const [unitId, setUnitId] = useState<string | null>(query('shop'));
  const brand = useMemo(() => {
    const unit = MALL_UNITS.find((entry) => entry.id === unitId);
    return unit?.brandId === undefined || unit.brandId === null
      ? null
      : (mallTenantById(unit.brandId) ?? null);
  }, [unitId]);

  return (
    <div className="mall-harness">
      <Canvas
        dpr={[1, 2]}
        shadows="percentage"
        gl={{ antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 0.95 }}
        camera={{ fov: framing.fov, near: 0.1, far: 600, position: [...framing.position] }}
      >
        <MallLight hour={hour} />
        <MallLook hour={hour} focusRef={focus} />
        <Mall
          desk={desk}
          seconds={seconds}
          sensed={readSensed}
          ambient
          night={night}
          hour={hour}
          onEnterUnit={setUnitId}
          viewerRef={viewer}
        />
        <MallOutside hour={hour} />
        <CameraSensor into={sensed} viewer={viewer} />
        <OrbitControls target={target} enableDamping={false} />
        <Measure onSample={onSample} />
      </Canvas>
      {showPanel ? (
        <div className="mall-harness__panel">
          <h1>
            {MALL_NAME}: {view}, {hour}:00
          </h1>
          <dl>
            <dt>Draw calls</dt>
            <dd>{cost?.calls ?? '-'}</dd>
            <dt>Triangles</dt>
            <dd>{cost === null ? '-' : cost.triangles.toLocaleString()}</dd>
            <dt>Textures</dt>
            <dd>
              {cost?.textures ?? '-'} ({(mallTextureBytes() / 1048576).toFixed(1)} MB)
            </dd>
            <dt>Lifts</dt>
            <dd>{floors}</dd>
          </dl>
          {southLift === undefined ? null : (
            <div className="mall-harness__lift" aria-label="Call the south lift">
              {southLift.stops.map((stop, index) => (
                <button key={stop} type="button" onClick={() => desk.call(southLift.id, index)}>
                  {MALL_LEVELS.find((level) => level.id === stop)?.plate}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : null}
      <ShopSheet
        brand={brand}
        holdings={holdings}
        at={{ day: 1, minuteOfDay: hour * 60 }}
        onHoldings={setHoldings}
        onClose={() => setUnitId(null)}
      />
    </div>
  );
}
