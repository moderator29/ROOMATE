/** A built structure on screen: one mesh per material slot, disposed with it. */

import { useEffect } from 'react';
import type { BufferGeometry } from 'three';
import type { StructureSlot } from './structure.ts';
import { structureMaterials } from './structureMaterials.ts';

export function StructureMeshes({
  parts,
  name,
  shadows = true,
}: {
  readonly parts: ReadonlyMap<StructureSlot, BufferGeometry>;
  readonly name: string;
  readonly shadows?: boolean;
}): React.JSX.Element {
  useEffect(
    () => () => {
      for (const geometry of parts.values()) geometry.dispose();
    },
    [parts],
  );
  const materials = structureMaterials();
  return (
    <group name={name}>
      {[...parts].map(([slot, geometry]) => {
        const material = materials.get(slot);
        return material === undefined ? null : (
          <mesh
            key={slot}
            geometry={geometry}
            material={material}
            castShadow={shadows && slot !== 'glass' && slot !== 'glazing' && slot !== 'lit'}
            receiveShadow={shadows}
          />
        );
      })}
    </group>
  );
}
