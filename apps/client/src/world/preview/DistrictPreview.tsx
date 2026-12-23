/**
 * The district harness: Market Row, drawn, measured and walkable.
 *
 * A developer tool, like `net.html`, and not a screen in the game: it exists
 * so the street can be looked at and its budget measured at three framings
 * before any of it is wired into the game shell. The game's own camera, HUD
 * and front door belong to other lanes.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { NeutralToneMapping } from 'three';
import {
  HOME_BUILDING,
  LIGHTING,
  MARKET_ROW,
  LAMPS,
  MARKET_ROW_MARKET,
  getWeather,
  type WeatherId,
  SEED_PLACES,
  TRAVEL_MODES,
  formatCoinsFull,
} from '@roomate/content';
import {
  arrivalPosition,
  facingRadians,
  generateDistrict,
  placeId,
  travelOptions,
  worldGraphFrom,
  type DistrictPlan,
} from '@roomate/world';
import { lampGlow, weatherOnDay } from '@roomate/sim';
import { DistrictView } from '../DistrictView.tsx';
import { MarketStalls } from '../MarketStalls.tsx';
import { OutdoorLight } from '../OutdoorLight.tsx';
import { CityLife, type CityLifeSample } from '../life/CityLife.tsx';
import { Measure, type RenderCost } from './Measure.tsx';
import { districtRoadNetwork } from '../road/districtNetwork.ts';
import { lanesOfDistrict } from '../transit/lanes.ts';
import { parkedVehiclesOf } from '../transit/parked.ts';
import { Traffic } from '../transit/Traffic.tsx';
import { SquareView } from '../SquareView.tsx';
import { Planting } from '../landscape/Planting.tsx';
import { MARKET_ROW_PLANTING } from '../marketRow.ts';
import { devEye } from './devEye.ts';
import './preview.css';

/** How far back the camera sits at each framing, in metres. */
const FRAMING = {
  street: 30,
  crowd: 26,
  square: 40,
  market: 52,
  block: 78,
  district: 200,
} as const;
type Framing = keyof typeof FRAMING;

function query(name: string): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get(name);
}

export function DistrictPreview(): React.JSX.Element {
  const layout = useMemo(() => generateDistrict(MARKET_ROW), []);
  const lanes = useMemo(() => lanesOfDistrict(layout), [layout]);
  const signals = useMemo(
    () => districtRoadNetwork(layout).nodes.filter((node) => node.control === 'signals'),
    [layout],
  );
  const parked = useMemo(() => parkedVehiclesOf(layout), [layout]);
  const graph = useMemo(() => worldGraphFrom(SEED_PLACES), []);
  const framing = (query('view') as Framing | null) ?? 'street';
  const hours = Number(query('hours') ?? '11');
  const hour = Number.isFinite(hours) ? hours : 11;
  const day = Number(query('day') ?? '1');
  /* The day rolls its own sky; the harness can ask for a particular one. */
  const sky = useMemo<WeatherId>(() => {
    const asked = query('weather');
    const known: readonly WeatherId[] = ['bright', 'overcast', 'rain', 'sleet'];
    const found = known.find((id) => id === asked);
    return found ?? weatherOnDay(MARKET_ROW.seed, Number.isFinite(day) ? day : 1).id;
  }, [day]);
  const [life, setLife] = useState<CityLifeSample | null>(null);
  /* How far up the night is; the district lights its windows and signs by it.
     With the crowd off there is no clock, so the hour answers for itself. */
  const [night, setNight] = useState(0);
  /* The measurement panel is a tool. A picture of the street does not want it. */
  const showPanel = query('panel') !== 'off';
  /* With the crowd and the lamps off, so the layer's own cost can be read. */
  const showLife = query('life') !== 'off';

  /*
   * Where a raccoon walking out of Number 14's front door actually stands.
   * The generated building knows its own doorstep, so the harness stands on
   * that rather than on a coordinate; the world graph's arrival point for the
   * same building is checked against it, because the two disagreeing would be
   * the seam with Lane C quietly breaking.
   */
  const home = useMemo(
    () => layout.buildings.find((building) => building.landmarkId === 'number-14'),
    [layout],
  );
  const hall = useMemo(
    () => layout.buildings.find((building) => building.venue?.kind === 'market'),
    [layout],
  );
  const start = useMemo(() => {
    if (framing === 'square' && layout.square !== null) {
      return {
        x: layout.square.x + layout.square.width / 2,
        z: layout.square.z + layout.square.depth / 2,
      };
    }
    if ((framing === 'market' || framing === 'crowd') && hall !== undefined) {
      return { x: hall.entrance.x, z: hall.entrance.z };
    }
    if (home !== undefined) return { x: home.entrance.x, z: home.entrance.z };
    const fallback = arrivalPosition(graph, placeId(...HOME_BUILDING.split('/')));
    return { x: fallback.x, z: fallback.z };
  }, [framing, graph, hall, home, layout]);
  /** Away from the front of the building being looked at: out across the street. */
  const outward = useMemo(() => {
    const front = framing === 'market' || framing === 'crowd' ? hall : home;
    const angle = front === undefined ? 0 : facingRadians(front.facing);
    return { x: Math.sin(angle), z: Math.cos(angle) };
  }, [framing, hall, home]);

  /* `?eye=` and `?look=` stand the lens anywhere, for a close look at one person. */
  const [close] = useState(devEye);
  const viewerRef = useRef(close === null ? { ...start } : { x: close.eye[0], z: close.eye[2] });
  const [cost, setCost] = useState<RenderCost | null>(null);
  const [plan, setPlan] = useState<{ cells: number; near: number; instances: number }>({
    cells: 0,
    near: 0,
    instances: 0,
  });

  const onPlan = useCallback((next: DistrictPlan, instances: number) => {
    setPlan({
      cells: next.cells.filter((cell) => cell.tier !== null).length,
      near: next.cells.filter((cell) => cell.tier === 'near').length,
      instances,
    });
  }, []);

  // Walk the viewer about, so streaming can be seen working rather than
  // asserted. Arrow keys and WASD, as on the desktop build of the game.
  useEffect(() => {
    const held = new Set<string>();
    const down = (event: KeyboardEvent): void => void held.add(event.key.toLowerCase());
    const up = (event: KeyboardEvent): void => void held.delete(event.key.toLowerCase());
    const timer = window.setInterval(() => {
      const step = 1.6;
      if (held.has('arrowup') || held.has('w')) viewerRef.current.z -= step;
      if (held.has('arrowdown') || held.has('s')) viewerRef.current.z += step;
      if (held.has('arrowleft') || held.has('a')) viewerRef.current.x -= step;
      if (held.has('arrowright') || held.has('d')) viewerRef.current.x += step;
    }, 50);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  /*
   * The flat's camera, taken outdoors.
   *
   * A straight pull-back from the kerb does not work in a dense district:
   * thirty metres behind the doorstep is inside the building across the
   * road. So the street framing stands in the carriageway and looks *down*
   * the street, which puts two rows of facades, the pavement and the traffic
   * in frame at once — the composition the neighbourhood references all use.
   * The two wider framings rise above the roofs, where a pull-back is safe.
   */
  const distance = FRAMING[framing];
  const along = { x: outward.z, z: -outward.x };
  const kerb = MARKET_ROW.grid.streetWidth / 2;
  /*
   * The square gets its own framing: the whole block at once, on the game
   * camera's own 45-degree bearing so what the harness shows is composed
   * the way the street is. A square is read as a shape — a fountain on an
   * axis with seats round it — and no camera standing in it can show that.
   */
  const square = layout.square;
  const squareCentre =
    square === null
      ? { x: 0, z: 0 }
      : { x: square.x + square.width / 2, z: square.z + square.depth / 2 };
  const camera: [number, number, number] =
    framing === 'square'
      ? [squareCentre.x + distance * 0.72, distance * 0.62, squareCentre.z + distance * 0.72]
      : framing === 'street'
        ? [
            // Standing in the carriageway, looking down the street.
            start.x + outward.x * kerb + along.x * distance * 0.9,
            distance * 0.72,
            start.z + outward.z * kerb + along.z * distance * 0.9,
          ]
        : framing === 'crowd'
          ? [
              // In the carriageway, a little down the street from the stalls
              // and no higher than a first floor: the framing that answers
              // "is this street busy", which a roof-height shot cannot,
              // because people are small and roofs are large. Any further out
              // and the camera is inside the building opposite: the street is
              // twelve metres wide.
              start.x + outward.x * 6.5 + along.x * 13,
              3.4,
              start.z + outward.z * 6.5 + along.z * 13,
            ]
          : framing === 'market'
            ? [
                // Three-quarters on to the hall, so the stalls and the front are
                // both in frame rather than one behind the other.
                start.x + outward.x * distance * 0.34 + along.x * distance * 0.46,
                distance * 0.56,
                start.z + outward.z * distance * 0.34 + along.z * distance * 0.46,
              ]
            : [
                start.x + outward.x * distance * 0.62 + along.x * distance * 0.3,
                distance * 0.82,
                start.z + outward.z * distance * 0.62 + along.z * distance * 0.3,
              ];
  const aim: [number, number, number] =
    framing === 'square'
      ? [squareCentre.x, 1.4, squareCentre.z]
      : framing === 'street'
        ? [start.x + outward.x * kerb, 5, start.z + outward.z * kerb]
        : framing === 'crowd'
          ? [start.x + outward.x * 3.5 + along.x * 3, 1.3, start.z + outward.z * 3.5 + along.z * 3]
          : framing === 'market'
            ? [start.x + outward.x * 1.5, 2.5, start.z + outward.z * 1.5]
            : [start.x, 0, start.z];

  const noodles = MARKET_ROW_MARKET.stalls[0];
  const cab = travelOptions(320, TRAVEL_MODES).find((option) => option.mode.id === 'cab');

  return (
    <div className="preview">
      <Canvas
        dpr={[1, 2]}
        shadows={false}
        gl={{
          antialias: true,
          toneMapping: NeutralToneMapping,
          toneMappingExposure: LIGHTING.exposure,
        }}
        camera={{
          fov: close === null ? 42 : 50,
          near: close === null ? 0.5 : 0.1,
          far: 900,
          position: close === null ? camera : [...close.eye],
        }}
        onCreated={({ camera: cam }) => cam.lookAt(...(close === null ? aim : close.at))}
      >
        <OutdoorLight hours={hour} weather={sky} />
        <DistrictView
          layout={layout}
          viewer={start}
          viewerRef={viewerRef}
          night={showLife ? night : lampGlow(hour, getWeather(sky), LAMPS.onHour, LAMPS.offHour)}
          hour={hour}
          onPlan={onPlan}
        />
        <Planting plants={MARKET_ROW_PLANTING.plants} weather={sky} />
        <MarketStalls layout={layout} market={MARKET_ROW_MARKET} />
        <SquareView layout={layout} viewerRef={viewerRef} />
        <Traffic
          lanes={lanes}
          seed={layout.def.seed}
          hours={hour}
          signals={signals}
          parked={parked}
        />
        {showLife ? (
          <CityLife
            layout={layout}
            market={MARKET_ROW_MARKET}
            viewerRef={viewerRef}
            hours={hour}
            day={Number.isFinite(day) ? day : 1}
            weather={sky}
            onSky={(next) => setNight(next.night)}
            onSample={setLife}
          />
        ) : null}
        <Measure onSample={setCost} />
      </Canvas>

      {showPanel ? (
        <div className="preview__panel">
          <h1 className="preview__title">Market Row</h1>
          <dl className="preview__stats">
            <div>
              <dt>Framing</dt>
              <dd>{framing}</dd>
            </div>
            <div>
              <dt>Draw calls</dt>
              <dd>{cost?.calls ?? '—'}</dd>
            </div>
            <div>
              <dt>Triangles</dt>
              <dd>{cost ? cost.triangles.toLocaleString('en') : '—'}</dd>
            </div>
            <div>
              <dt>Geometries</dt>
              <dd>{cost?.geometries ?? '—'}</dd>
            </div>
            <div>
              <dt>Textures</dt>
              <dd>{cost?.textures ?? '—'}</dd>
            </div>
            <div>
              <dt>Buildings</dt>
              <dd>{layout.buildings.length}</dd>
            </div>
            <div>
              <dt>Blocks loaded</dt>
              <dd>
                {plan.cells} of {layout.blocks.length}, {plan.near} close
              </dd>
            </div>
            <div>
              <dt>Boxes</dt>
              <dd>{plan.instances.toLocaleString('en')}</dd>
            </div>
            <div>
              <dt>Clock</dt>
              <dd data-testid="harness-clock">
                {life
                  ? `${Math.floor(life.hour).toString().padStart(2, '0')}:${Math.floor(
                      (life.hour % 1) * 60,
                    )
                      .toString()
                      .padStart(2, '0')}`
                  : '—'}
                , {life?.weather.name ?? '—'}
              </dd>
            </div>
            <div>
              <dt>Crowd</dt>
              <dd data-testid="harness-crowd">
                {life
                  ? `${life.counts.near} near, ${life.counts.middle} mid, ${life.counts.far} far, ${life.counts.indoors} in`
                  : '—'}
              </dd>
            </div>
            <div>
              <dt>Night</dt>
              <dd>{night.toFixed(2)}</dd>
            </div>
            <div>
              <dt>Lamps</dt>
              <dd data-testid="harness-lamps">
                {life === null
                  ? '—'
                  : life.lamps > 0.02
                    ? `on ${Math.round(life.lamps * 100)}`
                    : 'off'}
              </dd>
            </div>
            <div>
              <dt>Sim per tick</dt>
              <dd data-testid="harness-simms">{life ? `${life.simMs.toFixed(2)} ms` : '—'}</dd>
            </div>
            <div>
              <dt>Noodles at the stall</dt>
              <dd>{formatCoinsFull(Math.round(3500 * noodles.priceMultiplier))} coins</dd>
            </div>
            <div>
              <dt>Cab, 320 m</dt>
              <dd>
                {cab ? `${formatCoinsFull(cab.coins)} coins, ${cab.minutes} min` : 'not offered'}
              </dd>
            </div>
          </dl>
          <p className="preview__hint">
            Arrow keys or WASD walk the viewer; the street streams in.
          </p>
        </div>
      ) : null}
    </div>
  );
}
