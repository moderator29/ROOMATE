/**
 * A plain studio for the cast: one light rig for everybody, nothing behind
 * them, and only their own soft shadow under them, so every raccoon cuts
 * out on the same floor.
 */

import { Canvas } from '@react-three/fiber';
import { NeutralToneMapping, PCFShadowMap } from 'three';
import { WorldLens } from '../film4/WorldLens.tsx';
import { PropEnvironment } from '../scene/props/PropEnvironment.tsx';

const REACH = 1.6;

export function StudioSet(): React.JSX.Element {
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
        camera={{ fov: 20, near: 0.1, far: 40, position: [0, 0.9, 5] }}
      >
        <hemisphereLight args={['#fff6ea', '#a58f80', 1.15]} />
        {/* The key: big, warm, high to his left. */}
        <directionalLight
          position={[-2.4, 4.2, 4.2]}
          color="#fff0da"
          intensity={2.1}
          castShadow
          shadow-mapSize={[4096, 4096]}
          shadow-camera-left={-REACH}
          shadow-camera-right={REACH}
          shadow-camera-top={REACH}
          shadow-camera-bottom={-REACH}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
          shadow-radius={6}
        />
        {/* The edges: a cool one and a warm one from behind, so fur reads on light or dark. */}
        <directionalLight position={[3.2, 2.6, -2.6]} color="#bcd0ff" intensity={1.8} />
        <directionalLight position={[-3.2, 2.2, -3]} color="#ffd59a" intensity={1.5} />
        <PropEnvironment />
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[8, 8]} />
          <shadowMaterial opacity={0.28} color="#1b1206" />
        </mesh>
        <WorldLens />
      </Canvas>
    </div>
  );
}
