/**
 * The review stage: one canvas, one camera rule, any subject (W-01).
 *
 * A subject is a place in the generated district or a module in the yard.
 * The stage asks it for its front door, stands the camera by
 * `reviewCamera`, lights it on the game's own outdoor rig and reports the
 * cost. `?void` clears to magenta and takes the fog away, so every magenta
 * pixel below the horizon is a pixel where nothing is drawn.
 */

import { useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { NeutralToneMapping } from 'three';
import { LIGHTING, REVIEW_SHOTS, REVIEW_VOID_COLOUR } from '@roomate/content';
import { clearReviewCamera, type ReviewCamera } from '@roomate/sim';
import { StageProbe } from './StageProbe.tsx';
import type { StageQuery, StageSubject } from './stageTypes.ts';

/** How far the camera draws. Past the fog there is nothing to see. */
const FAR = 2400;
/**
 * With the fog off for the void probe, the far plane would itself cut a hole
 * in the ground that fog hides in the real frame. The probe looks further.
 */
const PROBE_FAR = 60_000;

interface ReviewStageProps {
  readonly query: StageQuery;
  readonly subject: StageSubject;
  readonly light: React.ReactNode;
  readonly children: React.ReactNode;
}

function cameraFor(query: StageQuery, subject: StageSubject): ReviewCamera {
  if (query.cam !== null) {
    return { position: query.cam, aim: query.aim ?? [subject.door.x, 1.5, subject.door.z] };
  }
  if (query.shot === 'interior' && subject.interior !== null) return subject.interior;
  const shot = REVIEW_SHOTS.find((one) => one.id === query.shot) ?? REVIEW_SHOTS[1];
  if (shot === undefined || shot.id === 'interior') {
    return clearReviewCamera(
      subject.door,
      { id: 'street', distance: 60, height: 2.4, aimHeight: 4 },
      subject.blockers,
    );
  }
  return clearReviewCamera(subject.door, shot, subject.blockers);
}

/** Moves the one camera when the shot changes, without remounting the scene. */
function CameraAim({ view, far }: { readonly view: ReviewCamera; readonly far: number }): null {
  const camera = useThree((state) => state.camera);
  useEffect(() => {
    camera.far = far;
    camera.updateProjectionMatrix();
  }, [camera, far]);
  const [px, py, pz] = view.position;
  const [ax, ay, az] = view.aim;
  useEffect(() => {
    camera.position.set(px, py, pz);
    camera.lookAt(ax, ay, az);
    camera.updateMatrixWorld();
  }, [camera, px, py, pz, ax, ay, az]);
  return null;
}

export function ReviewStage({
  query,
  subject,
  light,
  children,
}: ReviewStageProps): React.JSX.Element {
  const view = cameraFor(query, subject);
  const hasInterior = subject.interior !== null;
  useEffect(() => {
    window.__recsInterior = hasInterior;
  }, [hasInterior]);
  return (
    <div style={{ height: '100%' }} data-testid="recs-stage">
      <Canvas
        dpr={[1, 2]}
        shadows={false}
        gl={{
          antialias: true,
          toneMapping: NeutralToneMapping,
          toneMappingExposure: LIGHTING.exposure,
        }}
        camera={{ fov: 42, near: 0.3, far: FAR, position: [...view.position] }}
      >
        <CameraAim view={view} far={query.voidProbe ? PROBE_FAR : FAR} />
        {light}
        {query.voidProbe ? (
          <>
            <color attach="background" args={[REVIEW_VOID_COLOUR]} />
            <fog attach="fog" args={[REVIEW_VOID_COLOUR, 90_000, 100_000]} />
          </>
        ) : null}
        {children}
        <StageProbe
          stamp={`${query.shot}|${query.hours}|${query.voidProbe}|${query.raw.toString()}`}
        />
      </Canvas>
    </div>
  );
}
