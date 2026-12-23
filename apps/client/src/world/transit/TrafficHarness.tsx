/**
 * The traffic harness: Market Row with the road working, measured.
 *
 * A developer tool, like `net.html` and the district harness, and not a
 * screen in the game: it exists so the traffic can be looked at and its
 * draw-call cost measured at four hours of the day before any of it is
 * wired into the street the player walks out onto. The street itself, its
 * camera and its crowd belong to other lanes; this draws the district and
 * puts vehicles on it.
 *
 * `?hours=` the sim hour, `?view=` street or block, `?walker=1` stands a
 * raccoon in the carriageway so the stopping can be seen,
 * `?panel=off` takes the read-out away for a clean picture; `?eye=` six
 * numbers, the camera and the point it looks at, stands it anywhere.
 */

import { useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { NeutralToneMapping } from 'three';
import {
  LIGHTING,
  MARKET_ROW,
  VEHICLE_KINDS,
  type VehicleKindId,
  type WeatherId,
} from '@roomate/content';
import { trafficCapacity } from '@roomate/sim';
import { generateDistrict } from '@roomate/world';
import { CharacterRig, useStaticMotion } from '../../scene/CharacterRig.tsx';
import { DistrictView } from '../DistrictView.tsx';
import { OutdoorLight } from '../OutdoorLight.tsx';
import { Measure, type RenderCost } from '../preview/Measure.tsx';
import { Traffic, type TrafficSample } from './Traffic.tsx';
import { lanesOfDistrict } from './lanes.ts';
import { VehicleStudio, isStudioAngle } from './VehicleStudio.tsx';
import './harness.css';
import { WorldLens } from '../../film4/WorldLens.tsx';

function query(name: string): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get(name);
}

function isVehicleKindId(value: string | null): value is VehicleKindId {
  return VEHICLE_KINDS.some((kind) => kind.id === value);
}

/** Where the camera stands, in metres back from the junction it looks at. */
const FRAMING = { street: 48, block: 110 } as const;
type Framing = keyof typeof FRAMING;

export function TrafficHarness(): React.JSX.Element {
  /* One vehicle on a turntable, for checking it holds up from every side. */
  const studioKind = query('kind');
  if (query('show') === 'vehicle') {
    const angle = query('angle');
    return (
      <div className="harness">
        <VehicleStudio
          kindId={isVehicleKindId(studioKind) ? studioKind : 'compact'}
          colour={query('colour') ?? '#c86f52'}
          angle={isStudioAngle(angle) ? angle : 'quarter'}
        />
      </div>
    );
  }

  const layout = useMemo(() => generateDistrict(MARKET_ROW), []);
  const lanes = useMemo(() => lanesOfDistrict(layout), [layout]);
  const asked = query('view');
  const framing: Framing = asked === 'block' ? 'block' : 'street';
  const hours = Number(query('hours') ?? '9');
  const hour = Number.isFinite(hours) ? hours : 9;
  const showPanel = query('panel') !== 'off';
  const weather: WeatherId = 'bright';

  /**
   * Where to stand: in the carriageway of the longest street, looking down
   * it, which is the one framing that puts two rows of facades, the pavement
   * and the traffic in the same shot. A camera at the origin is inside a
   * block, because a district's blocks are where its origin is.
   */
  const street = useMemo(() => {
    /* The most central through-street, which is the one with buildings on
       both sides of it rather than the district's own edge. */
    const longest = [...layout.streets]
      .filter((candidate) => candidate.axis === 'x')
      .sort((a, b) => Math.abs((a.from.z + a.to.z) / 2) - Math.abs((b.from.z + b.to.z) / 2))[0];
    if (longest === undefined) return { x: 0, z: 0, dirX: 1, dirZ: 0 };
    const dx = longest.to.x - longest.from.x;
    const dz = longest.to.z - longest.from.z;
    const span = Math.hypot(dx, dz) || 1;
    return {
      x: (longest.from.x + longest.to.x) / 2,
      z: (longest.from.z + longest.to.z) / 2,
      dirX: dx / span,
      dirZ: dz / span,
    };
  }, [layout]);

  /**
   * A raccoon-sized blocker in the road, for seeing the traffic stop.
   *
   * The harness has no character in it — the rig belongs to another lane —
   * so this is a plain marker at a raccoon's size, and the traffic treats it
   * exactly as it treats a player: a circle it will not drive into.
   */
  const walker = query('walker');
  const blocker = walker === '1' || walker === 'path';
  /*
   * `walker=1` stands her in view, in the lane that carries traffic towards
   * the camera (the other one, on this stretch, is the district's way out
   * and stays empty). `walker=path` stands her dead in the lane of the
   * first van coming, fifteen metres up from it, for the check that it
   * stops short: on a software renderer the one in view takes minutes.
   */
  const blockerAt = useMemo(() => {
    const back = walker === 'path' ? 52 : 18;
    const side = walker === 'path' ? 2.6 : 1.8;
    return {
      x: street.x - street.dirX * back + street.dirZ * side,
      z: street.z - street.dirZ * back - street.dirX * side,
    };
  }, [street, walker]);
  const walkersRef = useRef<readonly { readonly x: number; readonly z: number }[]>(
    blocker ? [blockerAt] : [],
  );

  /* Facing the far kerb. */
  const crossing = useStaticMotion(
    blockerAt.x,
    blockerAt.z,
    (Math.atan2(street.dirZ, -street.dirX) * 180) / Math.PI,
  );

  const [cost, setCost] = useState<RenderCost | null>(null);
  const [sample, setSample] = useState<TrafficSample | null>(null);

  const distance = FRAMING[framing];
  /* Down the street, from above the pavement rather than from the lane: a
     camera in the carriageway has a van in its lap every few seconds. */
  const framed: [number, number, number] = [
    street.x - street.dirX * distance * 0.9 - street.dirZ * 4,
    distance * (framing === 'block' ? 0.8 : 0.5),
    street.z - street.dirZ * distance * 0.9 + street.dirX * 4,
  ];
  /* `?eye=x,y,z,ax,ay,az` stands the camera anywhere, looking at a point: a raccoon's eye at the edge, say. */
  const eye = (query('eye') ?? '').split(',').map(Number);
  const custom = eye.length === 6 && eye.every(Number.isFinite);
  const camera: [number, number, number] = custom
    ? [eye[0] ?? 0, eye[1] ?? 0, eye[2] ?? 0]
    : framed;
  const aim: [number, number, number] = custom
    ? [eye[3] ?? 0, eye[4] ?? 0, eye[5] ?? 0]
    : [street.x, 2, street.z];
  const viewer = custom ? { x: camera[0], z: camera[2] } : { x: street.x, z: street.z };
  const viewerRef = useRef(viewer);

  return (
    <div className="harness">
      <Canvas
        dpr={[1, 2]}
        shadows={false}
        gl={{
          antialias: true,
          toneMapping: NeutralToneMapping,
          toneMappingExposure: LIGHTING.exposure,
        }}
        camera={{ fov: 42, near: 0.5, far: 900, position: camera }}
        onCreated={({ camera: cam }) => cam.lookAt(...aim)}
      >
        <OutdoorLight hours={hour} weather={weather} />
        <DistrictView layout={layout} viewer={viewer} />
        <Traffic
          lanes={lanes}
          seed={MARKET_ROW.seed}
          hours={hour}
          walkersRef={walkersRef}
          viewerRef={viewerRef}
          onSample={setSample}
        />
        {blocker ? <CharacterRig characterId="freeloader" motion={crossing} framed /> : null}
        <WorldLens />
        <Measure onSample={setCost} />
      </Canvas>

      {showPanel ? (
        <div className="harness__panel">
          <h1 className="harness__title">Traffic</h1>
          <dl className="harness__stats">
            <div>
              <dt>Hour</dt>
              <dd data-testid="harness-hour">{hour}</dd>
            </div>
            <div>
              <dt>On the road</dt>
              <dd data-testid="harness-traffic">
                {sample?.onRoad ?? 0} of {trafficCapacity(lanes)}
              </dd>
            </div>
            <div>
              <dt>Moving</dt>
              <dd data-testid="harness-moving">{sample?.moving ?? 0}</dd>
            </div>
            <div>
              <dt>Waiting</dt>
              <dd data-testid="harness-waiting">{sample?.waiting ?? 0}</dd>
            </div>
            {blocker ? (
              <div>
                <dt>Closest to the raccoon</dt>
                {/* Centimetres, never below zero: a 0 here is a vehicle in her. */}
                <dd data-testid="harness-clearest">
                  {sample === null || !Number.isFinite(sample.clearestM)
                    ? '-'
                    : `${String(Math.max(0, Math.round(sample.clearestM * 100)))} cm`}
                </dd>
              </div>
            ) : null}
            <div>
              <dt>Metres covered</dt>
              <dd data-testid="harness-moved">{sample?.movedM ?? 0}</dd>
            </div>
            <div>
              <dt>Draw calls</dt>
              <dd data-testid="harness-calls">{cost?.calls ?? 0}</dd>
            </div>
            <div>
              <dt>Triangles</dt>
              <dd data-testid="harness-triangles">{cost?.triangles ?? 0}</dd>
            </div>
            <div>
              <dt>Lanes</dt>
              <dd data-testid="harness-lanes">{lanes.length}</dd>
            </div>
          </dl>
        </div>
      ) : null}
    </div>
  );
}
