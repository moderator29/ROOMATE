/**
 * The mall's fixed fabric as the game draws it round a player on one floor:
 * the few big pieces that shape the sunlight, and everything else cut into
 * tiles, one batch a material, so what is behind the lens costs nothing.
 *
 * Each shop on his floor is built twice, in full and plainly
 * (`MallBuilder.plainly`), and only one of the two is shown: ten restaurants
 * in full detail were 147,000 triangles, most of them bottles and cushions
 * thirty metres off. Pure geometry, so its cost is counted where it is built.
 */

import { BufferAttribute, type BufferGeometry, Float32BufferAttribute } from 'three';
import {
  MALL_ESCALATORS,
  MALL_UNITS,
  mallTenantById,
  unitContract,
  type MallLevelId,
  type PlanRect,
} from '@roomate/content';
import { tileGeometry } from '../../perf/tileGeometry.ts';
import { buildConcourse } from './concourseModel.ts';
import { buildEscalator, type HandrailKey } from './escalatorModel.ts';
import { buildMallFloor } from './floorModel.ts';
import { MallBuilder } from './mallGeometry.ts';
import type { MallMaterialKey } from './mallMaterials.ts';
import { MALL_TILES } from './mallTiles.ts';
import { buildMallPlanting } from './plantingModel.ts';
import { buildMallShell } from './shellModel.ts';
import { fitOut } from './shopFit.ts';
import { buildShopFronts } from './ShopFronts.tsx';

/** What of the shell casts: slabs, columns and the roof's ribs. */
const CASTS: ReadonlySet<MallMaterialKey> = new Set([
  'plaster',
  'floor',
  'unitFloor',
  'fascia',
  'travertine',
]);

export interface FabricPiece {
  readonly geometry: BufferGeometry;
  /** The shop it belongs to, as a place in `shops`, and which of its two versions it is. */
  readonly shop?: number;
  readonly full?: boolean;
}

export interface PlayFabric {
  /** Drawn, and drawn again into the sun's shadow map. */
  readonly casters: ReadonlyMap<string, { key: MallMaterialKey; geometry: BufferGeometry }>;
  readonly pieces: ReadonlyMap<MallMaterialKey, readonly FabricPiece[]>;
  readonly rails: ReadonlyMap<HandrailKey, BufferGeometry>;
  /** Each fitted shop's floor, to measure how near he is. */
  readonly shops: readonly PlanRect[];
}

/** How far a point is from a shop, metres; nothing inside it. */
export function awayFrom(shop: PlanRect, x: number, z: number): number {
  return Math.hypot(Math.max(shop.x0 - x, 0, x - shop.x1), Math.max(shop.z0 - z, 0, z - shop.z1));
}

/** Whether a shop is shown in full, given how it was shown: a band, so it never flickers. */
export function shownInFull(was: boolean, away: number): boolean {
  return away < (was ? MALL_TILES.shopPlainM : MALL_TILES.shopFullM);
}

/** Every piece of a material with the same attributes: a batch takes no others. */
function alike(pieces: readonly FabricPiece[]): readonly FabricPiece[] {
  const has = (name: string): boolean => pieces.some((p) => p.geometry.hasAttribute(name));
  const colour = has('color');
  const uv = has('uv');
  for (const { geometry } of pieces) {
    const { count } = geometry.getAttribute('position');
    if (colour && !geometry.hasAttribute('color'))
      geometry.setAttribute('color', new BufferAttribute(new Float32Array(count * 3).fill(1), 3));
    if (uv && !geometry.hasAttribute('uv'))
      geometry.setAttribute('uv', new Float32BufferAttribute(new Float32Array(count * 2), 2));
  }
  return pieces;
}

export function buildPlayFabric(floor: MallLevelId, hour: number): PlayFabric {
  const shell = new MallBuilder<MallMaterialKey>();
  const roof = new MallBuilder<MallMaterialKey>();
  const fittings = new MallBuilder<MallMaterialKey>();
  const rails = new MallBuilder<HandrailKey>();
  buildMallShell(shell, { roof, lobby: false });
  buildMallFloor(shell);
  buildMallPlanting(fittings);
  buildConcourse(fittings, floor);
  buildShopFronts(fittings, hour, { fitted: () => false });
  for (const escalator of MALL_ESCALATORS) buildEscalator(fittings, rails, escalator);

  const casters = new Map<string, { key: MallMaterialKey; geometry: BufferGeometry }>();
  const pieces = new Map<MallMaterialKey, FabricPiece[]>();
  const lay = (key: MallMaterialKey, geometry: BufferGeometry, of: object, tileM: number): void => {
    const list = pieces.get(key) ?? [];
    for (const tile of tileGeometry(geometry, tileM, MALL_TILES.wholeUnder))
      list.push({ geometry: tile, ...of });
    pieces.set(key, list);
  };
  for (const [key, geometry] of shell.build()) {
    if (CASTS.has(key)) casters.set(key, { key, geometry });
    else lay(key, geometry, {}, MALL_TILES.tileM);
  }
  for (const [key, geometry] of roof.build()) {
    if (key === 'darkMetal' || key === 'plaster') casters.set(`roof-${key}`, { key, geometry });
    else lay(key, geometry, {}, MALL_TILES.tileM);
  }
  for (const [key, geometry] of fittings.build()) lay(key, geometry, {}, MALL_TILES.tileM);

  const shops: PlanRect[] = [];
  MALL_UNITS.forEach((unit, index) => {
    const brand = unit.brandId === null ? undefined : mallTenantById(unit.brandId);
    if (unit.level !== floor || brand === undefined) return;
    const contract = unitContract(unit);
    const shop = shops.push(contract.plan) - 1;
    for (const full of [true, false]) {
      const b = new MallBuilder<MallMaterialKey>();
      const fit = (): void => {
        fitOut(b, contract, brand, index * 7);
      };
      if (full) fit();
      else b.plainly(fit, contract.front);
      /* A shop is shown or not as a whole: never cut. */
      for (const [key, geometry] of b.build()) lay(key, geometry, { shop, full }, 1000);
    }
  });
  return {
    casters,
    pieces: new Map([...pieces].map(([key, list]) => [key, alike(list)])),
    rails: rails.build(),
    shops,
  };
}

export function disposeFabric(fabric: PlayFabric): void {
  for (const { geometry } of fabric.casters.values()) geometry.dispose();
  for (const list of fabric.pieces.values()) for (const { geometry } of list) geometry.dispose();
  for (const geometry of fabric.rails.values()) geometry.dispose();
}
