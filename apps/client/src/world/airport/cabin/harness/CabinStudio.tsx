/**
 * The airliner cabin studio at `/cabin.html` (AP-14). Developer tool.
 *
 * `?view=aisle|seat|bins|economy|placards|business|bulkhead|trolley` picks the camera; `&air=1` puts the cabin
 * in the air, so the windows show cloud; `&eye=` and `&look=` stand the camera anywhere (`devEye`).
 */

import { useLayoutEffect, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { AgXToneMapping, Color } from 'three';
import { AIRLINER_CABIN as C, cabinRowZ, cabinSeatX } from '@roomate/content';
import { AirlinerCabin } from '../AirlinerCabin.tsx';
import { devEye } from '../../../preview/devEye.ts';
import { WorldLens } from '../../../../film4/WorldLens.tsx';

const params = new URLSearchParams(window.location.search);

interface View {
  readonly at: readonly [number, number, number];
  readonly look: readonly [number, number, number];
  readonly fov: number;
}

const VIEWS: Readonly<Record<string, View>> = {
  /* Standing at the front of the aisle, looking down the cabin. */
  aisle: { at: [0, 1.55, cabinRowZ(0) + 0.9], look: [0, 1.05, cabinRowZ(10)], fov: 60 },
  /* Seated in the aisle seat, looking past the row to the window and out. */
  seat: {
    at: [cabinSeatX(2) - 0.05, 1.3, cabinRowZ(8) + 0.35],
    look: [cabinSeatX(0) + 0.2, 1.05, cabinRowZ(5)],
    fov: 62,
  },
  /* Up at the open bin and the one that will not shut. */
  bins: {
    at: [-0.2, 1.4, cabinRowZ(C.stuckBin) - 1.6],
    look: [0.6, 1.9, cabinRowZ(C.stuckBin) + 0.6],
    fov: 60,
  },
  /* The forward bulkhead from mid-cabin: ROOMATE's panels either side of the door. */
  bulkhead: { at: [0, 1.45, cabinRowZ(3)], look: [0, 1.4, cabinRowZ(0) + 1.2], fov: 55 },
  /* Economy from the class curtain: row placards over the aisle, the path light. */
  economy: { at: [0.15, 1.6, cabinRowZ(4) + 0.2], look: [-0.1, 1.2, cabinRowZ(12)], fov: 60 },
  /* Up at the placards over an economy row, as a passenger finds 14C. */
  placards: { at: [-0.3, 1.35, cabinRowZ(13) + 1.1], look: [0.9, 1.45, cabinRowZ(13)], fov: 50 },
  /* Business from its last row, looking forward to the bulkhead. */
  business: { at: [0.05, 1.5, cabinRowZ(2) - 0.2], look: [0.3, 1.0, cabinRowZ(0) + 1.1], fov: 62 },
  /* The trolley in the aisle. */
  trolley: {
    at: [0.1, 1.5, cabinRowZ(C.trolleyRow) - 2.6],
    look: [0, 0.8, cabinRowZ(C.trolleyRow)],
    fov: 55,
  },
};

function Lens({ view }: { readonly view: View }): null {
  const camera = useThree((state) => state.camera);
  useLayoutEffect(() => {
    camera.position.set(...view.at);
    camera.lookAt(...view.look);
    if ('fov' in camera) {
      camera.fov = view.fov;
      camera.updateProjectionMatrix();
    }
  }, [camera, view]);
  return null;
}

export function CabinStudio(): React.JSX.Element {
  const [close] = useState(devEye);
  const view: View | undefined =
    close === null
      ? (VIEWS[params.get('view') ?? 'aisle'] ?? VIEWS.aisle)
      : { at: close.eye, look: close.at, fov: 50 };
  const airborne = params.get('air') === '1';
  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ antialias: true, toneMapping: AgXToneMapping, toneMappingExposure: 1.1 }}
      camera={{ fov: 60, near: 0.05, far: 80 }}
      scene={{ background: new Color('#cdd9df') }}
    >
      {view !== undefined && <Lens view={view} />}
      <hemisphereLight args={['#f6f3ee', '#8a8f96', 1.4]} />
      <directionalLight position={[2, 6, 3]} intensity={0.8} color="#eef4ff" />
      <ambientLight intensity={0.35} />
      <AirlinerCabin airborne={airborne} />
      <WorldLens />
    </Canvas>
  );
}
