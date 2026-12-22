/**
 * The Riverside Central harness at `/rail.html`: the station at the new
 * level, until Lane 2 places it in the city layout. A developer tool, like
 * `transit.html`, and not a screen in the game; `build:web` leaves it out.
 *
 * `?view=` forecourt, concourse, platform, interior or aerial; `?hour=` and
 * `?minute=` the sim time (default 08:12, a Moss Line train boarding at
 * platform 3); `?freeze=1` holds the clock for a still; `?tier=` low, mid or
 * high (default high) draws at that graphics tier; `?panel=off` hides the
 * read-out of draw calls, triangles and textures.
 */

import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sky } from '@react-three/drei';
import { ACESFilmicToneMapping, Color, Vector3 } from 'three';
import {
  GRAPHICS_TIERS,
  RAIL_REAL_SECONDS_PER_SIM_MINUTE,
  type GraphicsTier,
} from '@roomate/content';
import { clockAt } from '@roomate/sim';
import { FilmSlot } from '../../film/FilmSlot.tsx';
import { pitch2ShotAsked } from '../../film/asked.ts';
import { SHOT_CLOCK } from '../../film/shotClock.ts';
import { Measure, type RenderCost } from '../preview/Measure.tsx';
import { trainRiders } from './trainRiders.ts';
import { Station, StationCrowd, StationLight } from './StationWorld.tsx';
import '../transit/harness.css';
import { WorldLens } from '../../film4/WorldLens.tsx';

const DAY = 1440;

function query(name: string): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get(name);
}

type View = 'forecourt' | 'concourse' | 'platform' | 'interior' | 'aerial';
const VIEWS: readonly View[] = ['forecourt', 'concourse', 'platform', 'interior', 'aerial'];

function isView(value: string | null): value is View {
  return VIEWS.some((view) => view === value);
}

const TIERS: readonly GraphicsTier[] = ['low', 'mid', 'high'];

function isTier(value: string | null): value is GraphicsTier {
  return TIERS.some((tier) => tier === value);
}

/** Where the camera stands and what it looks at, per view. */
const DEBUG_EYE =
  typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('eye');
const SHOTS: Record<
  View,
  { eye: readonly [number, number, number]; at: readonly [number, number, number]; fov: number }
> = {
  forecourt: { eye: [-14, 4.4, 64], at: [2, 7, -8], fov: 48 },
  concourse: { eye: [-19, 1.7, -2.6], at: [-3, 2.6, -12.5], fov: 55 },
  platform: { eye: [-28, 1.75, -38.2], at: [22, 1.5, -33.2], fov: 55 },
  interior: { eye: [31.4, 1.55, -31.1], at: [47, 1.25, -31.6], fov: 62 },
  aerial: { eye: [48, 58, 118], at: [-4, 0, -20], fov: 42 },
};

function Camera({ view }: { readonly view: View }): null {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const custom = DEBUG_EYE?.split(',').map(Number);
  const shot =
    custom !== undefined && custom.length === 6
      ? {
          eye: [custom[0] ?? 0, custom[1] ?? 0, custom[2] ?? 0] as const,
          at: [custom[3] ?? 0, custom[4] ?? 0, custom[5] ?? 0] as const,
          fov: 55,
        }
      : SHOTS[view];
  useLayoutEffect(() => {
    camera.position.set(...shot.eye);
    camera.lookAt(new Vector3(...shot.at));
    if ('fov' in camera) {
      /* Keep the horizontal field on narrow, tall screens: widen as the aspect falls. */
      const aspect = size.width / Math.max(1, size.height);
      camera.fov = aspect < 1.5 ? shot.fov * (1.5 / aspect) ** 0.6 : shot.fov;
      camera.updateProjectionMatrix();
    }
  }, [camera, shot, size.width, size.height]);
  return null;
}

/**
 * Advances the sim minute in real time unless frozen. Filming, it runs with
 * the shot's own clock from the asked minute instead, so the timetable is in
 * step with the shot however long the page took to load.
 */
function Clock({
  minuteRef,
  frozen,
  from,
}: {
  readonly minuteRef: { current: number };
  readonly frozen: boolean;
  readonly from: number;
}): null {
  const filming = useMemo(() => pitch2ShotAsked() !== null, []);
  useFrame((_, delta) => {
    if (filming) {
      minuteRef.current = from + SHOT_CLOCK.current / 1000 / RAIL_REAL_SECONDS_PER_SIM_MINUTE;
      return;
    }
    if (frozen) return;
    minuteRef.current += Math.min(delta, 0.25) / RAIL_REAL_SECONDS_PER_SIM_MINUTE;
  });
  return null;
}

/** The platform edges: the calm few who stood there are now the moving boarders. */
export function RailHarness(): React.JSX.Element {
  const asked = query('view');
  const view: View = isView(asked) ? asked : 'forecourt';
  const hourAsked = Number(query('hour') ?? '8');
  const minuteAsked = Number(query('minute') ?? '12');
  const hour = Number.isFinite(hourAsked) ? hourAsked : 8;
  const minute = Number.isFinite(minuteAsked) ? minuteAsked : 12;
  const frozen = query('freeze') === '1';
  const tierAsked = query('tier');
  const tier: GraphicsTier = isTier(tierAsked) ? tierAsked : 'high';
  const showPanel = query('panel') !== 'off';
  const night = hour >= 19 || hour < 6;
  const minuteRef = useRef(DAY + hour * 60 + minute);
  const [cost, setCost] = useState<RenderCost | null>(null);
  const filming = useMemo(() => pitch2ShotAsked() !== null, []);
  const riders = useMemo(() => (filming ? [] : trainRiders(view === 'interior')), [filming, view]);
  const viewerRef = useRef({ x: SHOTS[view].eye[0], z: SHOTS[view].eye[2] });
  const background = night ? '#0b1220' : '#bcd4e6';

  return (
    <div className="harness">
      <Canvas
        shadows={GRAPHICS_TIERS[tier].shadows ? 'percentage' : false}
        dpr={[1, 2]}
        camera={{ near: 0.1, far: 1600 }}
        gl={{
          antialias: true,
          toneMapping: ACESFilmicToneMapping,
          toneMappingExposure: night ? 1.05 : 0.85,
        }}
        onCreated={({ scene }) => {
          scene.background = new Color(background);
        }}
      >
        <fog
          attach="fog"
          args={[night ? '#0b1220' : '#cbd9e3', night ? 90 : 160, night ? 520 : 900]}
        />
        {!night && (
          <Sky
            distance={4500}
            sunPosition={[-70, 95, 60]}
            turbidity={6}
            rayleigh={1.2}
            mieCoefficient={0.004}
          />
        )}
        <Camera view={view} />
        <Clock minuteRef={minuteRef} frozen={frozen} from={DAY + hour * 60 + minute} />
        <StationLight night={night} tier={tier} />
        <Station
          night={night}
          minuteRef={minuteRef}
          minuteOfDay={hour * 60 + minute}
          interior={view === 'interior'}
          tier={tier}
        />
        <StationCrowd
          interior={view === 'interior'}
          minuteRef={minuteRef}
          viewerRef={viewerRef}
          riders={riders}
          parkedTrack={view === 'interior' ? 0 : undefined}
        />
        {/* Film 2's station and train shots (`&film=pitch2&shot=`), in the station's own frame. */}
        <FilmSlot stage="station" />
        <WorldLens />
        <Measure onSample={setCost} />
      </Canvas>
      {showPanel && (
        <div className="harness__panel">
          <h1 className="harness__title">Riverside Central</h1>
          <dl className="harness__stats">
            <div>
              <dt>View</dt>
              <dd>{view}</dd>
            </div>
            <div>
              <dt>Tier</dt>
              <dd>{tier}</dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd>{clockAt(hour * 60 + minute)}</dd>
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
