/**
 * A film lens mounted on the hero car (`HERO_CAR.lenses`).
 *
 *   <CarLens rigRef={rigRef} lens="dash" />
 *
 * Takes the scene's camera while mounted. A lens with no lag rides the
 * car's sprung body, bump for bump, as a camera clamped to a dash does; a
 * lens with lag follows the car's road position smoothly, as a chase car.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { PerspectiveCamera, Vector3 } from 'three';
import { HERO_CAR, type CarLensId } from '@roomate/content';
import type { HeroCarRig } from './heroCar.ts';

export interface CarLensProps {
  readonly rigRef: { readonly current: HeroCarRig | null };
  readonly lens: CarLensId;
}

/** Where a lens is and what it looks at, in the world, for a car as it stands. */
export function lensInWorld(
  rig: HeroCarRig,
  lens: CarLensId,
  position: Vector3,
  target: Vector3,
): void {
  const def = HERO_CAR.lenses[lens];
  const frame = def.lag === 0 ? rig.sprung : rig.fitted;
  frame.updateWorldMatrix(true, false);
  position.set(...def.at).applyMatrix4(frame.matrixWorld);
  target.set(...def.look).applyMatrix4(frame.matrixWorld);
}

export function CarLens({ rigRef, lens }: CarLensProps): null {
  const want = useMemo(() => ({ at: new Vector3(), look: new Vector3() }), []);
  const eased = useRef<{ at: Vector3; look: Vector3 } | null>(null);
  const was = useRef<CarLensId | null>(null);
  useFrame(({ camera }, delta) => {
    const rig = rigRef.current;
    if (rig === null) return;
    lensInWorld(rig, lens, want.at, want.look);
    const def = HERO_CAR.lenses[lens];
    if (eased.current === null || was.current !== lens || def.lag === 0) {
      eased.current = { at: want.at.clone(), look: want.look.clone() };
      was.current = lens;
    } else {
      const k = 1 - Math.exp(-Math.min(delta, 0.1) / def.lag);
      eased.current.at.lerp(want.at, k);
      eased.current.look.lerp(want.look, k);
    }
    camera.position.copy(eased.current.at);
    camera.lookAt(eased.current.look);
    if (camera instanceof PerspectiveCamera && camera.fov !== def.fov) {
      camera.fov = def.fov;
      camera.near = 0.05;
      camera.updateProjectionMatrix();
    }
  });
  return null;
}
