/** The planting on screen: one mesh per material, swappable as a whole (`plantingModel.ts`). */

import { useEffect, useMemo } from 'react';
import { MallBuilder } from './mallGeometry.ts';
import { mallMaterials, type MallMaterialKey } from './mallMaterials.ts';
import { buildMallPlanting } from './plantingModel.ts';

export function MallPlanting(): React.JSX.Element {
  const materials = mallMaterials();
  const parts = useMemo(() => {
    const builder = new MallBuilder<MallMaterialKey>();
    buildMallPlanting(builder);
    return builder.build();
  }, []);
  useEffect(
    () => () => {
      for (const geometry of parts.values()) geometry.dispose();
    },
    [parts],
  );
  return (
    <group>
      {[...parts.entries()].map(([key, geometry]) => (
        <mesh
          key={key}
          geometry={geometry}
          material={materials.byKey[key]}
          castShadow={key !== 'leafCard'}
          receiveShadow
        />
      ))}
    </group>
  );
}
