/**
 * The mall's fixed fabric on screen: the shell, the escalators' fixed parts,
 * the planting and every shop's front and fit-out, merged into one mesh per
 * material, so the whole static mall is a couple of dozen draw calls. Built
 * once per mount.
 */

import { useEffect, useMemo } from 'react';
import { MALL_ESCALATORS } from '@roomate/content';
import { buildEscalator, type HandrailKey } from './escalatorModel.ts';
import { MallBuilder } from './mallGeometry.ts';
import { mallMaterials, type MallMaterialKey } from './mallMaterials.ts';
import { buildCarPark } from './carParkModel.ts';
import { buildMallPlanting } from './plantingModel.ts';
import { buildMallShell } from './shellModel.ts';
import { buildMallFloor } from './floorModel.ts';
import { buildShopFronts } from './ShopFronts.tsx';

/** Glass and light lines neither cast shadows nor catch them. */
const NO_SHADOW: ReadonlySet<MallMaterialKey> = new Set([
  'warmPool',
  'dusk',
  'glass',
  'skyGlass',
  'lightLine',
  'leafCard',
  'goods',
  'goodsGlow',
  'print',
  'printGlow',
]);

interface MallShellProps {
  /** The hour of day: shops outside their hours are shuttered. */
  readonly hour: number;
}

export function MallShell({ hour }: MallShellProps): React.JSX.Element {
  const materials = mallMaterials();
  const { shell, rails } = useMemo(() => {
    const shellBuilder = new MallBuilder<MallMaterialKey>();
    const railBuilder = new MallBuilder<HandrailKey>();
    buildMallShell(shellBuilder);
    buildMallPlanting(shellBuilder);
    buildMallFloor(shellBuilder);
    buildShopFronts(shellBuilder, Math.floor(hour));
    buildCarPark(shellBuilder);
    for (const escalator of MALL_ESCALATORS) buildEscalator(shellBuilder, railBuilder, escalator);
    return { shell: shellBuilder.build(), rails: railBuilder.build() };
  }, [hour]);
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
          renderOrder={
            key === 'printGlow'
              ? 2
              : key === 'glass' ||
                  key === 'skyGlass' ||
                  key === 'warmPool' ||
                  key === 'dusk' ||
                  key === 'print'
                ? 1
                : 0
          }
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
