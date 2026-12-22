/**
 * The mall's fixed fabric on screen, every floor of it in full: the shell,
 * the escalators' fixed parts, the planting and every shop's front and
 * fit-out, merged into one mesh per material, so the whole static mall is a
 * couple of dozen draw calls. Built once per mount.
 *
 * For the harness and the films. The game draws `PlayShell.tsx`.
 */

import { useEffect, useMemo } from 'react';
import { MALL_ESCALATORS } from '@roomate/content';
import { NO_SHADOW, ORDER } from './drawOrder.ts';
import { buildEscalator, type HandrailKey } from './escalatorModel.ts';
import { MallBuilder } from './mallGeometry.ts';
import { mallMaterials, type MallMaterialKey } from './mallMaterials.ts';
import { buildConcourse } from './concourseModel.ts';
import { buildCarPark } from './carParkModel.ts';
import { buildMallPlanting } from './plantingModel.ts';
import { buildMallShell } from './shellModel.ts';
import { buildMallFloor } from './floorModel.ts';
import { buildShopFronts } from './ShopFronts.tsx';

interface MallShellProps {
  /** The hour of day: shops outside their hours are shuttered. */
  readonly hour: number;
}

export function MallShell({ hour }: MallShellProps): React.JSX.Element {
  const materials = mallMaterials();
  const { shell, rails } = useMemo(() => {
    const builder = new MallBuilder<MallMaterialKey>();
    const railBuilder = new MallBuilder<HandrailKey>();
    buildMallShell(builder);
    buildMallFloor(builder);
    buildMallPlanting(builder);
    buildConcourse(builder);
    buildShopFronts(builder, Math.floor(hour));
    buildCarPark(builder);
    for (const escalator of MALL_ESCALATORS) buildEscalator(builder, railBuilder, escalator);
    return { shell: builder.build(), rails: railBuilder.build() };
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
          key={`shell-${key}`}
          geometry={geometry}
          material={materials.byKey[key]}
          castShadow={!NO_SHADOW.has(key)}
          receiveShadow={!NO_SHADOW.has(key)}
          renderOrder={ORDER[key] ?? 0}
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
