/**
 * The canvas every set of the film draws in: the game's renderer settings
 * (shadows, the neutral tone curve), a lens the shots fly, and a marker the
 * render tool reads to know the set has finished loading.
 */

import { Suspense, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  ACESFilmicToneMapping,
  AgXToneMapping,
  NeutralToneMapping,
  PCFShadowMap,
  type Object3D,
} from 'three';
import { ShotCamera, type Shot } from './ShotCamera.tsx';
import { pendingStarted } from './loading.ts';
import { ShownAtOnce } from '../scene/ModelBoundary.tsx';

/** Mounted while anything under the set is still suspended. */
export function Pending(): null {
  useEffect(() => pendingStarted(), []);
  return null;
}

interface FilmStageProps {
  readonly shots: readonly Shot[];
  readonly children: React.ReactNode;
  /** `agx` for the outdoor city look the districts use; `neutral` for interiors; `aces` for the station's. */
  readonly tone?: 'agx' | 'neutral' | 'aces';
  readonly exposure?: number;
  readonly far?: number;
  /** What `rel` shots ride on (a car). */
  readonly anchor?: { readonly current: Object3D | null };
  /** The clock the shots are timed on (film 3's own by default). */
  readonly seconds?: () => number;
}

export function FilmStage({
  shots,
  children,
  tone = 'neutral',
  exposure = 1.05,
  far = 6000,
  anchor,
  seconds,
}: FilmStageProps): React.JSX.Element {
  return (
    <Canvas
      shadows={{ type: PCFShadowMap }}
      dpr={Math.min(2, window.devicePixelRatio)}
      gl={{
        antialias: true,
        preserveDrawingBuffer: true,
        toneMapping:
          tone === 'agx'
            ? AgXToneMapping
            : tone === 'aces'
              ? ACESFilmicToneMapping
              : NeutralToneMapping,
        toneMappingExposure: exposure,
      }}
      camera={{ fov: 40, near: 0.05, far }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <ShotCamera
        shots={shots}
        {...(anchor === undefined ? {} : { anchor })}
        {...(seconds === undefined ? {} : { seconds })}
      />
      <ShownAtOnce value>
        <Suspense fallback={<Pending />}>{children}</Suspense>
      </ShownAtOnce>
    </Canvas>
  );
}
