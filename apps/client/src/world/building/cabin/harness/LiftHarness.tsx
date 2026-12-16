/**
 * The lift studio: Number 14's car and its landing, alone, for looking at
 * the cabin and for Film 2's ride. `?view=car` stands in the doorway; the
 * default stands on the landing, the way someone waiting would see it;
 * `?open` calls the car so its doors stand open.
 */

import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { NeutralToneMapping } from 'three';
import { FilmSlot } from '../../../../film/FilmSlot.tsx';
import { blockDoors, callHere } from '../cabinCar.ts';
import { LiftCabin } from '../LiftCabin.tsx';
import { STUDIO_CAR } from './studioCar.ts';

const VIEWS = {
  landing: { position: [-0.55, 1.25, 3.4], target: [0.1, 1.0, -0.8] },
  car: { position: [-0.35, 1.5, 0.6], target: [0.3, 0.9, -1.2] },
} as const;

/** `?open`: the landing button pressed and held, for a look inside. */
function HoldOpen(): null {
  useFrame(() => {
    if (STUDIO_CAR.state.doors === 'shut') callHere(STUDIO_CAR);
    else blockDoors(STUDIO_CAR);
  });
  return null;
}

export function LiftHarness(): React.JSX.Element {
  const query = new URLSearchParams(window.location.search);
  const asked = query.get('view');
  const view = asked === 'car' ? VIEWS.car : VIEWS.landing;
  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ antialias: true, toneMapping: NeutralToneMapping, toneMappingExposure: 1 }}
      camera={{ fov: 46, near: 0.1, far: 60, position: [...view.position] }}
      onCreated={({ camera }) => camera.lookAt(view.target[0], view.target[1], view.target[2])}
    >
      <color attach="background" args={['#1b1c20']} />
      <hemisphereLight args={['#fff4e4', '#5a4c40', 0.55]} />
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={1.2}
          color="#fff1dc"
          position={[0, 4, 0]}
          rotation-x={Math.PI / 2}
          scale={[6, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.5}
          color="#c9d6e6"
          position={[4, 1.5, 0]}
          rotation-y={-Math.PI / 2}
          scale={[6, 3, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.4}
          color="#ffd9b0"
          position={[-4, 1.5, 0]}
          rotation-y={Math.PI / 2}
          scale={[6, 3, 1]}
        />
      </Environment>
      <LiftCabin car={STUDIO_CAR} />
      {query.has('open') ? <HoldOpen /> : null}
      <FilmSlot stage="lift" />
    </Canvas>
  );
}
