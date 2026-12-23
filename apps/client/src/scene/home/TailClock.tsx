/** The kitchen clock's tail: a second out, a second back, eased at both ends like the weight it is. */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Matrix4, type Group } from 'three';
import type { InteriorObjectDef } from '@roomate/content';
import { ringedTail, TAIL_CLOCK } from '../props/kinds/loft/kitchen.ts';
import { paintedMaterialFor } from '../props/materials.ts';
import { paintParts, placeParts } from '../props/shapes.tsx';

/** How far it swings each way, in radians. */
const SWING = 0.42;

export function TailClock({ clock }: { readonly clock: InteriorObjectDef }): React.JSX.Element {
  const [mesh] = useMemo(() => paintParts(placeParts(ringedTail(), new Matrix4())), []);
  useEffect(() => () => mesh?.geometry.dispose(), [mesh]);
  const swing = useRef<Group>(null);
  useFrame(({ clock: time }) => {
    if (swing.current !== null) {
      swing.current.rotation.z = SWING * Math.sin(time.elapsedTime * Math.PI);
    }
  });
  if (mesh === undefined) return <></>;
  const [x, y, z] = TAIL_CLOCK.tail;
  return (
    <group
      position={[clock.x, clock.elevation ?? 0, clock.z]}
      rotation-y={(clock.rotation * Math.PI) / 180}
    >
      <group ref={swing} position={[x, y, z]}>
        <mesh
          name="tail-clock"
          geometry={mesh.geometry}
          material={paintedMaterialFor(mesh.surface, mesh.opacity)}
          receiveShadow
        />
      </group>
    </group>
  );
}
