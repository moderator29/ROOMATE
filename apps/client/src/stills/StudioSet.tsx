/**
 * A plain studio for the cast: nothing behind them and only their own
 * shadow under them, so they cut out clean.
 *
 * `?set=studio` is the line-up's own light, the same for every raccoon.
 * `&sun=<azimuth>,<height>` (degrees, 0 towards +z) lights them by a low
 * winter sun instead, and `&at=<x>,<y>,<z>` moves the floor to a spot in
 * the city, so a group shot here drops into a plate of the street taken
 * from the same camera.
 */

import { useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { NeutralToneMapping, Object3D, PCFShadowMap } from 'three';
import { WorldLens } from '../film4/WorldLens.tsx';
import { PropEnvironment } from '../scene/props/PropEnvironment.tsx';

const REACH = 2.6;
const RAD = Math.PI / 180;

function numbers(raw: string | null): readonly number[] {
  return (raw ?? '')
    .split(',')
    .filter((s) => s !== '')
    .map(Number);
}

/** The still stage takes a turn in the frame, so here, with no post effect, the drawing is ours to do. */
function Shutter(): null {
  useFrame(({ gl, scene, camera }) => {
    gl.render(scene, camera);
  }, 1);
  return null;
}

export function StudioSet({ query }: { readonly query: URLSearchParams }): React.JSX.Element {
  const [x = 0, y = 0, z = 0] = numbers(query.get('at'));
  const sun = numbers(query.get('sun'));
  const [azimuth = -30, height = 42] = sun;
  const daylight = sun.length > 0;
  const aim = useMemo(() => {
    const spot = new Object3D();
    spot.position.set(x, y + 0.5, z);
    return spot;
  }, [x, y, z]);
  const from = (az: number, el: number, far = 8): readonly [number, number, number] => [
    x + Math.sin(az * RAD) * Math.cos(el * RAD) * far,
    y + Math.sin(el * RAD) * far,
    z + Math.cos(az * RAD) * Math.cos(el * RAD) * far,
  ];
  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <Canvas
        dpr={1}
        shadows={{ type: PCFShadowMap }}
        gl={{
          antialias: true,
          alpha: true,
          toneMapping: NeutralToneMapping,
          toneMappingExposure: 1.08,
        }}
        camera={{ fov: 20, near: 0.1, far: 80, position: [x, y + 0.9, z + 5] }}
      >
        <primitive object={aim} />
        <hemisphereLight
          args={daylight ? ['#d9e8ff', '#e8ecf4', 1.5] : ['#fff6ea', '#a58f80', 1.15]}
        />
        <directionalLight
          position={from(azimuth, height)}
          target={aim}
          color={daylight ? '#ffe2b8' : '#fff0da'}
          intensity={daylight ? 2.9 : 2.1}
          castShadow
          shadow-mapSize={[4096, 4096]}
          shadow-camera-left={-REACH}
          shadow-camera-right={REACH}
          shadow-camera-top={REACH}
          shadow-camera-bottom={-REACH}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
          shadow-radius={5}
        />
        {/* The edges, from behind, so fur reads on light or dark. */}
        <directionalLight position={from(130, 28)} target={aim} color="#c9dcff" intensity={1.5} />
        <directionalLight position={from(-135, 24)} target={aim} color="#ffd9a6" intensity={1.4} />
        <PropEnvironment />
        <mesh position={[x, y, z]} rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[30, 30]} />
          <shadowMaterial
            opacity={daylight ? 0.42 : 0.26}
            color={daylight ? '#2c4270' : '#1b1206'}
          />
        </mesh>
        <WorldLens />
        <Shutter />
      </Canvas>
    </div>
  );
}
