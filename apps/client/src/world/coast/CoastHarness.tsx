/**
 * Gull Point, the seafront halt and level crossing, at `/coast.html`: a
 * review page (developer tool, never in `build:web`) until Lane 14 adopts
 * the line and Lane 2 places the shore in the city (`docs/design/coast/STATION.md`).
 *
 * `?view=` crossing, platform, promenade, tram or aerial; `?hour=` and
 * `?minute=` the sim time (default 18:52, golden hour, a tram due);
 * `?freeze=1` holds the clock for a still; `?panel=off` hides the read-out
 * of draw calls, triangles and textures; `?eye=x,y,z,tx,ty,tz` any camera.
 */

import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ACESFilmicToneMapping, Vector3 } from 'three';
import { COAST_COPY, COAST_LAYOUT, RAIL_REAL_SECONDS_PER_SIM_MINUTE } from '@roomate/content';
import { clockAt, coastCrossingState, type CrossingState } from '@roomate/sim';
import { Measure, type RenderCost } from '../preview/Measure.tsx';
import { Crowd } from '../life/Crowd.tsx';
import { CoastStandIn, LANE38_SEA_SKY, isNight } from './CoastStandIn.tsx';
import { CoastPlace } from './CoastPlace.tsx';
import { coastPeople } from './coastPeople.ts';
import '../transit/harness.css';

const DAY = 1440;

function query(name: string): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get(name);
}

type View = 'crossing' | 'platform' | 'promenade' | 'tram' | 'aerial';
const VIEWS: readonly View[] = ['crossing', 'platform', 'promenade', 'tram', 'aerial'];

function isView(value: string | null): value is View {
  return VIEWS.some((view) => view === value);
}

const X = COAST_LAYOUT.crossing.centreX;
type Shot = {
  eye: readonly [number, number, number];
  at: readonly [number, number, number];
  fov: number;
};
const SHOTS: Record<View, Shot> = {
  /* On the beach road inland of the crossing, looking over it to the sea. */
  crossing: { eye: [X - 2.2, 1.65, 13.5], at: [X + 1.5, 1.2, -40], fov: 52 },
  /* On the platform under the canopy, looking along the edge toward the crossing. */
  platform: { eye: [-34, 2.55, 3.3], at: [10, 1.6, -1.2], fov: 56 },
  /* On the seawall, looking back along the road and the line. */
  promenade: { eye: [70, 1.7, -16.2], at: [10, 1.6, -2], fov: 52 },
  /* Inside the tram at the halt. */
  tram: { eye: [-20, 1.0 + 1.6, -0.3], at: [-4, 1.4, 0.4], fov: 64 },
  aerial: { eye: [70, 34, 48], at: [-4, 0, -6], fov: 42 },
};

function Camera({ view }: { readonly view: View }): null {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const custom = query('eye')?.split(',').map(Number);
  const shot: Shot =
    custom !== undefined && custom.length === 6 && custom.every(Number.isFinite)
      ? {
          eye: [custom[0] ?? 0, custom[1] ?? 0, custom[2] ?? 0],
          at: [custom[3] ?? 0, custom[4] ?? 0, custom[5] ?? 0],
          fov: 52,
        }
      : SHOTS[view];
  useLayoutEffect(() => {
    camera.position.set(...shot.eye);
    camera.lookAt(new Vector3(...shot.at));
    if ('fov' in camera) {
      const aspect = size.width / Math.max(1, size.height);
      camera.fov = aspect < 1.5 ? shot.fov * (1.5 / aspect) ** 0.6 : shot.fov;
      camera.updateProjectionMatrix();
    }
  }, [camera, shot, size.width, size.height]);
  return null;
}

/** Advances the sim minute in real time unless frozen, and works out the crossing once a frame. */
function Clock({
  minuteRef,
  crossingRef,
  frozen,
}: {
  readonly minuteRef: { current: number };
  readonly crossingRef: { current: CrossingState };
  readonly frozen: boolean;
}): null {
  useFrame((_, delta) => {
    if (!frozen) minuteRef.current += Math.min(delta, 0.25) / RAIL_REAL_SECONDS_PER_SIM_MINUTE;
    crossingRef.current = coastCrossingState(minuteRef.current);
  });
  return null;
}

export function CoastHarness(): React.JSX.Element {
  const asked = query('view');
  const view: View = isView(asked) ? asked : 'crossing';
  const hour = Number(query('hour') ?? '18');
  const minute = Number(query('minute') ?? '52');
  const minuteOfDay =
    (Number.isFinite(hour) ? hour : 18) * 60 + (Number.isFinite(minute) ? minute : 52);
  const frozen = query('freeze') === '1';
  const showPanel = query('panel') !== 'off';
  const night = isNight(minuteOfDay);
  const minuteRef = useRef(DAY + minuteOfDay);
  const crossingRef = useRef<CrossingState>(coastCrossingState(DAY + minuteOfDay));
  const [cost, setCost] = useState<RenderCost | null>(null);
  const people = useMemo(() => coastPeople(), []);
  const deckRef = useRef(people.deck);
  const groundRef = useRef(people.ground);
  const viewerRef = useRef({ x: SHOTS[view].eye[0], z: SHOTS[view].eye[2] });
  const rolesRef = useRef<ReadonlyMap<string, string>>(new Map());
  const shore = { z: COAST_LAYOUT.seawall.edgeZ, fromX: -300, toX: 300 };
  const SeaSky = LANE38_SEA_SKY ?? CoastStandIn;

  return (
    <div className="harness" data-testid="coast-harness">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ near: 0.1, far: 3000 }}
        gl={{
          antialias: true,
          toneMapping: ACESFilmicToneMapping,
          toneMappingExposure: night ? 1.1 : 0.9,
        }}
      >
        <SeaSky minuteOfDay={minuteOfDay} shore={shore} seaFacing={-1} />
        <Camera view={view} />
        <Clock minuteRef={minuteRef} crossingRef={crossingRef} frozen={frozen} />
        <CoastPlace night={night} minuteRef={minuteRef} crossingRef={crossingRef} />
        <Crowd peopleRef={groundRef} capacity={16} viewerRef={viewerRef} rolesRef={rolesRef} />
        <group position-y={COAST_LAYOUT.platform.height}>
          <Crowd peopleRef={deckRef} capacity={32} viewerRef={viewerRef} rolesRef={rolesRef} />
        </group>
        <Measure onSample={setCost} />
      </Canvas>
      {showPanel && (
        <div className="harness__panel">
          <h1 className="harness__title">{COAST_COPY.haltName}</h1>
          <dl className="harness__stats">
            <div>
              <dt>View</dt>
              <dd>{view}</dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd>{clockAt(minuteOfDay)}</dd>
            </div>
            <div>
              <dt>Sea and sky</dt>
              <dd>{LANE38_SEA_SKY === null ? 'stand-in' : 'Lane 38'}</dd>
            </div>
            <div>
              <dt>Draw calls</dt>
              <dd>{cost?.calls ?? '…'}</dd>
            </div>
            <div>
              <dt>Triangles</dt>
              <dd>{cost?.triangles ?? '…'}</dd>
            </div>
            <div>
              <dt>Textures</dt>
              <dd>{cost?.textures ?? '…'}</dd>
            </div>
          </dl>
        </div>
      )}
    </div>
  );
}
