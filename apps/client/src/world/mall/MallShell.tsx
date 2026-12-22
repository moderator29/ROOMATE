/**
 * The mall's fixed fabric on screen: the shell, the escalators' fixed parts,
 * the planting and every shop's front and fit-out, merged into one mesh per
 * material, so the whole static mall is a couple of dozen draw calls. Built
 * once per mount.
 */

import { useEffect, useMemo } from 'react';
import type { BufferGeometry } from 'three';
import { MALL_ESCALATORS, type MallLevelId } from '@roomate/content';
import { buildEscalator, type HandrailKey } from './escalatorModel.ts';
import { MallBuilder } from './mallGeometry.ts';
import { mallMaterials, type MallMaterialKey } from './mallMaterials.ts';
import { MALL_TILES } from './mallTiles.ts';
import { tileGeometry } from '../../perf/tileGeometry.ts';
import { TileBatch } from '../../render/TileBatch.tsx';
import { buildConcourse } from './concourseModel.ts';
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

/** Glass, light and print draw after the solid fabric, glowing print last. */
const ORDER: Partial<Record<MallMaterialKey, number>> = {
  printGlow: 2,
  glass: 1,
  skyGlass: 1,
  warmPool: 1,
  dusk: 1,
  print: 1,
};

/** Each material's fittings cut across the floor, so what is behind the lens is not drawn. */
function tiled(
  built: ReadonlyMap<MallMaterialKey, BufferGeometry>,
): Map<MallMaterialKey, readonly BufferGeometry[]> {
  const out = new Map<MallMaterialKey, readonly BufferGeometry[]>();
  for (const [key, geometry] of built)
    out.set(key, tileGeometry(geometry, MALL_TILES.tileM, MALL_TILES.wholeUnder));
  return out;
}

interface MallShellProps {
  /** The hour of day: shops outside their hours are shuttered. */
  readonly hour: number;
  /**
   * The one public floor a player is on (the game). Only that floor's shops
   * are fitted out, the car park below is not built, and the fabric casts no
   * shadow of its own: on a phone the building's whole static mesh drawn a
   * second time into the shadow map cost more than the building.
   */
  readonly floor?: MallLevelId | undefined;
}

export function MallShell({ hour, floor }: MallShellProps): React.JSX.Element {
  const materials = mallMaterials();
  const { shell, fittings, rails } = useMemo(() => {
    const shellBuilder = new MallBuilder<MallMaterialKey>();
    /* In the game the fittings are a mesh of their own, so only the building's fabric casts. */
    const fitBuilder = floor === undefined ? shellBuilder : new MallBuilder<MallMaterialKey>();
    const railBuilder = new MallBuilder<HandrailKey>();
    buildMallShell(shellBuilder);
    buildMallFloor(shellBuilder);
    buildMallPlanting(fitBuilder);
    buildConcourse(fitBuilder);
    buildShopFronts(
      fitBuilder,
      Math.floor(hour),
      floor === undefined ? undefined : { fitted: (unit) => unit.level === floor },
    );
    if (floor === undefined) buildCarPark(shellBuilder);
    for (const escalator of MALL_ESCALATORS) buildEscalator(fitBuilder, railBuilder, escalator);
    return {
      shell: shellBuilder.build(),
      fittings: fitBuilder === shellBuilder ? null : tiled(fitBuilder.build()),
      rails: railBuilder.build(),
    };
  }, [hour, floor]);
  useEffect(
    () => () => {
      for (const geometry of shell.values()) geometry.dispose();
      for (const tiles of fittings?.values() ?? []) for (const tile of tiles) tile.dispose();
      for (const geometry of rails.values()) geometry.dispose();
    },
    [shell, fittings, rails],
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
      {[...(fittings ?? new Map<MallMaterialKey, readonly BufferGeometry[]>()).entries()].map(
        ([key, tiles]) => (
          <TileBatch
            key={`fittings-${key}`}
            tiles={tiles}
            material={materials.byKey[key]}
            castShadow={false}
            receiveShadow={!NO_SHADOW.has(key)}
            renderOrder={ORDER[key] ?? 0}
          />
        ),
      )}
      {[...rails.entries()].map(([key, geometry]) => (
        <mesh
          key={key}
          geometry={geometry}
          material={key === 'handrailUp' ? materials.handrailUp : materials.handrailDown}
          castShadow={floor === undefined}
          receiveShadow
        />
      ))}
    </group>
  );
}
