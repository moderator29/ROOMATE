/** What stands on one side of the terminal, drawn while that side shows through the glass (`showsOutside.ts`). */

import { useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { PerspectiveCamera, type Group } from 'three';
import { showsOutside, type OutsideOf } from './showsOutside.ts';

const shows: Record<OutsideOf, boolean> = { field: true, front: true };

export function Outside({
  side,
  children,
}: {
  readonly side: OutsideOf;
  readonly children: ReactNode;
}): React.JSX.Element {
  const group = useRef<Group>(null);
  /* Mounted after the lens, so it is asked after the lens has moved. */
  useFrame(({ camera }) => {
    if (group.current === null || !(camera instanceof PerspectiveCamera)) return;
    camera.updateMatrixWorld();
    showsOutside(camera, shows);
    group.current.visible = shows[side];
  });
  return (
    <group ref={group} name={`airport-outside-${side}`}>
      {children}
    </group>
  );
}
