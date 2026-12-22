/**
 * The mall harness: Quay Galleria drawn, measured and explorable before it
 * is placed in Tower Quay. A developer tool, like `world.html`, left out of
 * the published build. `?view=` picks a framing (`views.ts`), `?hour=` the
 * time of day, `?t=` the sim second the moving parts start from, and
 * `?panel=off` hides the measurements for a clean shot; `?cam=x,y,z,tx,ty,tz[,fov]`
 * stands the camera anywhere.
 *
 * `?flows=<unit id>` runs that shop's day of flows (`ShopFlowPeople`):
 * shoppers picking up and putting back, the queue and the till, the staff
 * restocking from the stockroom, framed from the gallery into the shop
 * (`?inside=1` frames it from just inside the door, over the aisles).
 * `?seed=` picks the day, `?freeze=1` holds the clock at `?t=` for a still.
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
  unitContract,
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
import { ShopFlowPeople } from '../../shopflow/ShopFlowPeople.tsx';
import { mallUnitSpots } from '../../shopflow/mallUnitSpots.ts';
import { mallTextureBytes } from '../mallBudget.ts';
import { MALL_VIEWS, isMallView, type MallView } from '../views.ts';
import { STATION_CLOCK } from '../../../stills/stationClock.ts';
import { FilmSlot } from '../../../film/FilmSlot.tsx';
import { pitch2ShotAsked } from '../../../film/asked.ts';

/** Whether the page was opened for a film shot (`&film=pitch2&shot=`). */
const filming = pitch2ShotAsked() !== null;
import '../../../styles/global.css';
import './harness.css';
import { WorldLens } from '../../../film4/WorldLens.tsx';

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

/** `?cam=x,y,z,tx,ty,tz[,fov]`: a framing of one's own, for a close still. */
function camParam(): {
  position: readonly [number, number, number];
  target: readonly [number, number, number];
  fov: number;
} | null {
  const v = (query('cam') ?? '').split(',').map(Number);
  if (v.length < 6 || v.some((n) => !Number.isFinite(n))) return null;
  const [x = 0, y = 0, z = 0, tx = 0, ty = 0, tz = 0, fov = 55] = v;
  return { position: [x, y, z], target: [tx, ty, tz], fov };
}

/** A shop's day of flows, run at the harness: one shopper in every 7 s a till, one stocker. */
const FLOW_DAY = {
  shoppersPerTill: 60,
  everyS: 7,
  staff: 1,
  checkEveryS: 10,
  untilS: 600,
} as const;

/** The camera on a shop: from the gallery over its door, or (`?inside=1`) from just inside it, over the aisles. */
function flowFraming(unitId: string): {
  position: readonly [number, number, number];
  target: readonly [number, number, number];
  fov: number;
} | null {
  const unit = MALL_UNITS.find((u) => u.id === unitId);
  if (unit === undefined) return null;
  const c = unitContract(unit);
  const { x, z, nx, nz } = c.front;
  if (query('inside') === '1') {
    return {
      position: [x - nx * 0.6, c.floorY + 3.9, z - nz * 0.6],
      target: [x - nx * c.depth * 0.5, c.floorY, z - nz * c.depth * 0.5],
      fov: 62,
    };
  }
  return {
    position: [x + nx * 4.2, c.floorY + 2.7, z + nz * 4.2],
    target: [x - nx * c.depth * 0.45, c.floorY + 0.9, z - nz * c.depth * 0.45],
    fov: 52,
  };
}

export function MallHarness(): React.JSX.Element {
  /* `?debug=1`: the crowd's tiers and the frame's cost, readable by the stills tool. */
  useEffect(exposeStatsForDebug, []);
  const asked = query('view');
  const view: MallView = isMallView(asked) ? asked : 'atrium';
  const flowUnit = query('flows');
  const flowSpots = useMemo(() => (flowUnit === null ? null : mallUnitSpots(flowUnit)), [flowUnit]);
  const framing =
    camParam() ??
    (flowUnit === null || flowSpots === null ? null : flowFraming(flowUnit)) ??
    MALL_VIEWS[view];
  const ownFlows = useMemo(() => (flowSpots === null ? [] : [flowSpots.placeId]), [flowSpots]);
  const flowOptions = useMemo(() => {
    const tills = Math.max(1, flowSpots?.tills.length ?? 1);
    return {
      shoppers: FLOW_DAY.shoppersPerTill * tills,
      everyS: FLOW_DAY.everyS / tills,
      staff: FLOW_DAY.staff,
      checkEveryS: FLOW_DAY.checkEveryS,
      untilS: FLOW_DAY.untilS,
      seed: numberParam('seed', 1),
    };
  }, [flowSpots]);
  const flowFloor = useMemo(() => {
    const unit = MALL_UNITS.find((u) => u.id === flowUnit);
    return unit === undefined ? 0 : unitContract(unit).floorY;
  }, [flowUnit]);
  const flowCoat = useMemo(() => {
    const unit = MALL_UNITS.find((u) => u.id === flowUnit);
    const id = unit?.brandId ?? null;
    return (id === null ? undefined : mallTenantById(id)?.palette.primary) ?? '#3c5a6e';
  }, [flowUnit]);
  const frozen = query('freeze') === '1';
  const hour = numberParam('hour', 13);
  const startAt = numberParam('t', 0);
  const showPanel = query('panel') !== 'off';
  const desk = useMemo(() => new LiftDesk(), []);
  const clockStart = useRef<number | null>(null);
  const seconds = useCallback((): number => {
    if (STATION_CLOCK.seconds !== null) return startAt + STATION_CLOCK.seconds;
    const now = performance.now() / 1000;
    if (clockStart.current === null) clockStart.current = now;
    return frozen ? startAt : startAt + (now - clockStart.current);
  }, [startAt, frozen]);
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
          ownFlows={ownFlows}
        />
        {flowSpots === null ? null : (
          <ShopFlowPeople
            spots={flowSpots}
            options={flowOptions}
            floorY={flowFloor}
            seconds={seconds}
            viewerRef={viewer}
            staffCoat={flowCoat}
          />
        )}
        <MallOutside hour={hour} />
        <CameraSensor into={sensed} viewer={viewer} />
        {/* A film shot drives the lens itself (`film/FilmTwo.tsx`); the orbit would fight it. */}
        {filming ? null : <OrbitControls target={target} enableDamping={false} />}
        <FilmSlot stage="mall" />
        <WorldLens />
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
