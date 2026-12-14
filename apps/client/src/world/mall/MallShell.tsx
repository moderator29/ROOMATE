/**
 * The mall's fixed fabric on screen: the shell and the escalators' fixed
 * parts, merged into one mesh per material. Built once per mount.
 */

import { useEffect, useMemo } from 'react';
import { MALL_ESCALATORS } from '@roomate/content';
import { buildEscalator, type HandrailKey } from './escalatorModel.ts';
import { MallBuilder } from './mallGeometry.ts';
import { mallMaterials, type MallMaterialKey } from './mallMaterials.ts';
import { buildMallShell } from './shellModel.ts';

/** Glass and light lines neither cast shadows nor catch them. */
const NO_SHADOW: ReadonlySet<MallMaterialKey> = new Set(['glass', 'skyGlass', 'lightLine']);

export function MallShell(): React.JSX.Element {
  const materials = mallMaterials();
  const { shell, rails } = useMemo(() => {
    const shellBuilder = new MallBuilder<MallMaterialKey>();
    const railBuilder = new MallBuilder<HandrailKey>();
    buildMallShell(shellBuilder);
    for (const escalator of MALL_ESCALATORS) buildEscalator(shellBuilder, railBuilder, escalator);
    return { shell: shellBuilder.build(), rails: railBuilder.build() };
  }, []);
  useEffect(
    () => () => {
      for (const geometry of shell.values()) geometry.dispose();
      for (const geometry of rails.values()) geometry.dispose();
    },
    [shell, rails],
  );
  return (
    <group>
      {[...shell.entries()].map(([key, geometry]) => (
        <mesh
          key={key}
          geometry={geometry}
          material={materials.byKey[key]}
          castShadow={!NO_SHADOW.has(key)}
          receiveShadow={!NO_SHADOW.has(key)}
          renderOrder={key === 'glass' || key === 'skyGlass' ? 1 : 0}
        />
      ))}
      {[...rails.entries()].map(([key, geometry]) => (
        <mesh
          key={key}
          geometry={geometry}
          material={key === 'handrailUp' ? materials.handrailUp : materials.handrailDown}
          castShadow
          receiveShadow
        />
      ))}
    </group>
  );
}
