/**
 * The airport harness: Riverside International's plan inside its kit hall,
 * seen from outside and above, where the game's own camera never goes. A
 * developer tool, like `mall.html`, served by the dev server only.
 * `?view=` picks a framing: `aerial` (default), `landside` or `airside`.
 * `?desk=empty|failed` lays the check-in sheet over it in that state.
 */

import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { NeutralToneMapping } from 'three';
import { RIVERSIDE_INTL } from '@roomate/content';
import { Apartment } from '../../../scene/Apartment.tsx';
import { AirportShell } from '../AirportShell.tsx';
import { DeskStates, type DeskState } from './DeskStates.tsx';

const VIEWS = {
  aerial: { position: [70, 42, 70], target: [22, 2, 18] },
  landside: { position: [-14, 9, 62], target: [20, 4, 26] },
  airside: { position: [58, 10, -22], target: [22, 4, 16] },
} as const;

type View = keyof typeof VIEWS;

function viewFromQuery(): View {
  const asked = new URLSearchParams(window.location.search).get('view');
  return asked === 'landside' || asked === 'airside' ? asked : 'aerial';
}

function deskFromQuery(): DeskState | null {
  const asked = new URLSearchParams(window.location.search).get('desk');
  return asked === 'empty' || asked === 'failed' ? asked : null;
}

export function AirportHarness(): React.JSX.Element {
  const view = VIEWS[viewFromQuery()];
  const desk = deskFromQuery();
  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ antialias: true, toneMapping: NeutralToneMapping }}
        camera={{ fov: 35, near: 0.5, far: 800, position: [...view.position] }}
      >
        <color attach="background" args={['#c9d3d6']} />
        <hemisphereLight args={['#eef3f6', '#8a8578', 1.4]} />
        <directionalLight position={[40, 60, 30]} intensity={2.2} castShadow />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[22, -0.02, 10]} receiveShadow>
          <planeGeometry args={[160, 120]} />
          <meshLambertMaterial color="#7d8186" />
        </mesh>
        <Apartment apartment={RIVERSIDE_INTL} />
        <AirportShell hour={13} />
        <OrbitControls target={[...view.target]} makeDefault />
      </Canvas>
      {desk === null ? null : <DeskStates state={desk} />}
    </div>
  );
}
