/** Parts drawn on their own, for a thing that moves or is added to a room, one draw for each surface. */

import { useEffect, useMemo } from 'react';
import { Matrix4 } from 'three';
import { paintedMaterialFor } from './materials.ts';
import { paintParts, placeParts, type Part } from './shapes.tsx';

export function LiveParts({ parts }: { readonly parts: readonly Part[] }): React.JSX.Element {
  const meshes = useMemo(() => paintParts(placeParts(parts, new Matrix4())), [parts]);
  useEffect(
    () => () => {
      for (const { geometry } of meshes) geometry.dispose();
    },
    [meshes],
  );
  return (
    <>
      {meshes.map(({ key, surface, opacity, geometry }) => (
        <mesh key={key} geometry={geometry} material={paintedMaterialFor(surface, opacity)} />
      ))}
    </>
  );
}
