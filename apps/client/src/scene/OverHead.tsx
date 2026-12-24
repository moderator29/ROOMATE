/**
 * Something said over a head in the scene, kept whole on the glass: it slides
 * in from the edges with its tail still on the speaker, keeps under the top
 * bars and off the stick and the keys, and is not drawn while the speaker is
 * out of shot (`overlay/holdInside.ts`).
 *
 * For people the street and the train own. The flat's cast and the players
 * have their own layers in the HUD.
 */

import { useCallback, useRef, type ReactNode } from 'react';
import { Html } from '@react-three/drei';
import { Vector3, type Camera, type Object3D } from 'three';
import { holdInside, playArea } from '../overlay/holdInside.ts';
import { atWheel } from './camera/driveLens.ts';
import styles from './overHead.module.css';
import { sizeOf } from '../overlay/measured.ts';

const AT = new Vector3();
const LEVEL = new Vector3();
/** How far over the skyline a line stands while he drives, pixels. */
const OVER_SKYLINE = 14;

/** Where the horizon is on the glass, pixels from the top. */
function skyline(camera: Camera, height: number): number {
  camera.getWorldDirection(LEVEL).setY(0).normalize().multiplyScalar(100);
  AT.setFromMatrixPosition(camera.matrixWorld);
  return (-AT.add(LEVEL).project(camera).y * 0.5 + 0.5) * height;
}

export function OverHead({
  position,
  children,
}: {
  readonly position: readonly [number, number, number];
  readonly children: ReactNode;
}): React.JSX.Element {
  const box = useRef<HTMLDivElement>(null);
  const place = useCallback(
    (anchor: Object3D, camera: Camera, size: { width: number; height: number }): number[] => {
      AT.setFromMatrixPosition(anchor.matrixWorld).project(camera);
      const x = (AT.x * 0.5 + 0.5) * size.width;
      const head = (-AT.y * 0.5 + 0.5) * size.height;
      /* From the driver's seat a head is at the height of the road: said over it, in the sky. */
      const y =
        atWheel.share > 0 ? Math.min(head, skyline(camera, size.height) - OVER_SKYLINE) : head;
      const element = box.current;
      if (element === null) return [x, y];
      const held = holdInside(x, y, sizeOf(element), playArea());
      element.style.visibility = held === null ? 'hidden' : 'visible';
      if (held === null) return [x, y];
      element.style.setProperty('--tail', `${held.tail.toFixed(0)}px`);
      return [held.x, held.y];
    },
    [],
  );
  return (
    <group position={[position[0], position[1], position[2]]}>
      <Html calculatePosition={place} zIndexRange={[20, 10]} style={{ pointerEvents: 'none' }}>
        <div className={styles.box} ref={box} data-testid="over-head">
          {children}
        </div>
      </Html>
    </group>
  );
}
