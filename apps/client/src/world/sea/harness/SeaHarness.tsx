/**
 * The sea and sky review page at `/sea.html`: Lane 38's modules on their
 * own, mounted exactly as Lane 37's seafront mounts them (`SeaSky` with the
 * shore at z = -17.4 from x = -300 to 300, the sea towards -z), so a shot
 * here is a shot of what the place will show. A developer tool; `build:web`
 * leaves it out.
 *
 * `?view=` beach, promenade, surf or aerial; `?hour=` the hour (default
 * 19.2, the founder's golden hour); `?tier=` low, mid or high; `?panel=off`
 * hides the read-out of draw calls, triangles, textures and the render
 * call's CPU time (software rendering: comparable only with itself, never a
 * frame rate).
 */

import { useLayoutEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ACESFilmicToneMapping } from 'three';
import type { DeviceTier } from '@roomate/content';
import { Measure, type RenderCost } from '../../preview/Measure.tsx';
import { SeaSky } from '../SeaSky.tsx';
import { GroundPreview } from './GroundPreview.tsx';
import '../../transit/harness.css';
import { WorldLens } from '../../../film4/WorldLens.tsx';

function query(name: string): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get(name);
}

type View = 'beach' | 'promenade' | 'surf' | 'aerial';
const VIEWS: readonly View[] = ['beach', 'promenade', 'surf', 'aerial'];
const isView = (v: string | null): v is View => VIEWS.some((x) => x === v);
const TIERS: readonly DeviceTier[] = ['low', 'mid', 'high'];
const isTier = (v: string | null): v is DeviceTier => TIERS.some((x) => x === v);

/** Lane 37's seam, as they pass it. */
const SHORE = { z: -17.4, fromX: -300, toX: 300 } as const;

const SHOTS: Record<
  View,
  { eye: readonly [number, number, number]; at: readonly [number, number, number]; fov: number }
> = {
  beach: { eye: [0, -0.2, -31], at: [0, -6.5, -260], fov: 52 },
  promenade: { eye: [-6, 1.7, -9], at: [-4, -3, -260], fov: 58 },
  surf: { eye: [6, -0.6, -35.5], at: [-3, -2.6, -46], fov: 50 },
  aerial: { eye: [70, 34, 14], at: [0, -2, -70], fov: 45 },
};

const LAMPS: readonly (readonly [number, number, number])[] = [
  [-24, 4.6, -16.2],
  [-4, 4.6, -16.2],
  [16, 4.6, -16.2],
];

function Camera({ view }: { readonly view: View }): null {
  const camera = useThree((state) => state.camera);
  useLayoutEffect(() => {
    const shot = SHOTS[view];
    camera.position.set(shot.eye[0], shot.eye[1], shot.eye[2]);
    camera.lookAt(shot.at[0], shot.at[1], shot.at[2]);
    if ('fov' in camera) {
      camera.fov = shot.fov;
      camera.updateProjectionMatrix();
    }
  }, [camera, view]);
  return null;
}

/** Takes over the render to time the call on the CPU, averaged over a second. */
function RenderTimer({ onSample }: { readonly onSample: (ms: number) => void }): null {
  const total = useRef(0);
  const frames = useRef(0);
  const last = useRef(0);
  useFrame(({ gl, scene, camera, clock }) => {
    const start = performance.now();
    gl.render(scene, camera);
    total.current += performance.now() - start;
    frames.current += 1;
    const now = clock.getElapsedTime();
    if (now - last.current >= 1) {
      onSample(total.current / frames.current);
      total.current = 0;
      frames.current = 0;
      last.current = now;
    }
  }, 1);
  return null;
}

function clockLabel(hours: number): string {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function SeaHarness(): React.JSX.Element {
  const asked = query('view');
  const view: View = isView(asked) ? asked : 'beach';
  const tierAsked = query('tier');
  const tier: DeviceTier = isTier(tierAsked) ? tierAsked : 'mid';
  const hourAsked = Number(query('hour') ?? '19.2');
  const hours = Number.isFinite(hourAsked) ? hourAsked : 19.2;
  const showPanel = query('panel') !== 'off';
  const [cost, setCost] = useState<RenderCost | null>(null);
  const [ms, setMs] = useState<number | null>(null);

  return (
    <div className="harness">
      <Canvas
        shadows="percentage"
        dpr={[1, 2]}
        camera={{ near: 0.1, far: 4000 }}
        gl={{ antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 0.9 }}
      >
        <Camera view={view} />
        <SeaSky minuteOfDay={hours * 60} shore={SHORE} seaFacing={-1} tier={tier} lamps={LAMPS} />
        <GroundPreview hours={hours} shoreZ={SHORE.z} lamps={LAMPS} />
        <Measure onSample={setCost} />
        <RenderTimer onSample={setMs} />
        <WorldLens />
      </Canvas>
      {showPanel && (
        <div className="harness__panel">
          <h1 className="harness__title">Seafront</h1>
          <dl className="harness__stats">
            <div>
              <dt>View</dt>
              <dd>{view}</dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd>{clockLabel(hours)}</dd>
            </div>
            <div>
              <dt>Tier</dt>
              <dd>{tier}</dd>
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
            <div>
              <dt>Render call</dt>
              <dd>{ms === null ? '…' : `${ms.toFixed(1)} ms`}</dd>
            </div>
          </dl>
        </div>
      )}
    </div>
  );
}
