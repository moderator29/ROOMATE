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
  MARKET_ROW_MARKET,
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
import { DistrictView } from '../DistrictView.tsx';
import { MarketStalls } from '../MarketStalls.tsx';
import { OutdoorLight } from '../OutdoorLight.tsx';
import { Pedestrians } from '../Pedestrians.tsx';
import { Measure, type RenderCost } from './Measure.tsx';
import './preview.css';

/** How far back the camera sits at each framing, in metres. */
const FRAMING = { street: 30, market: 52, block: 78, district: 200 } as const;
type Framing = keyof typeof FRAMING;

function query(name: string): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get(name);
}

export function DistrictPreview(): React.JSX.Element {
  const layout = useMemo(() => generateDistrict(MARKET_ROW), []);
  const graph = useMemo(() => worldGraphFrom(SEED_PLACES), []);
  const framing = (query('view') as Framing | null) ?? 'street';
  const hours = Number(query('hours') ?? '11');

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
    if (framing === 'market' && hall !== undefined) {
      return { x: hall.entrance.x, z: hall.entrance.z };
    }
    if (home !== undefined) return { x: home.entrance.x, z: home.entrance.z };
    const fallback = arrivalPosition(graph, placeId(...HOME_BUILDING.split('/')));
    return { x: fallback.x, z: fallback.z };
  }, [framing, graph, hall, home]);
  /** Away from the front of the building being looked at: out across the street. */
  const outward = useMemo(() => {
    const front = framing === 'market' ? hall : home;
    const angle = front === undefined ? 0 : facingRadians(front.facing);
    return { x: Math.sin(angle), z: Math.cos(angle) };
  }, [framing, hall, home]);

  const viewerRef = useRef({ ...start });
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
  const camera: [number, number, number] =
    framing === 'street'
      ? [
          // Standing in the carriageway, looking down the street.
          start.x + outward.x * kerb + along.x * distance * 0.9,
          distance * 0.72,
          start.z + outward.z * kerb + along.z * distance * 0.9,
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
    framing === 'street'
      ? [start.x + outward.x * kerb, 5, start.z + outward.z * kerb]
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
        camera={{ fov: 42, near: 0.5, far: 900, position: camera }}
        onCreated={({ camera: cam }) => cam.lookAt(aim[0], aim[1], aim[2])}
      >
        <OutdoorLight hours={Number.isFinite(hours) ? hours : 11} />
        <DistrictView layout={layout} viewer={start} viewerRef={viewerRef} onPlan={onPlan} />
        <MarketStalls layout={layout} market={MARKET_ROW_MARKET} />
        <Pedestrians layout={layout} />
        <Measure onSample={setCost} />
      </Canvas>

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
        <p className="preview__hint">Arrow keys or WASD walk the viewer; the street streams in.</p>
      </div>
    </div>
  );
}
