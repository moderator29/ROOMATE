/**
 * Every unit dressed for its tenant, or shuttered.
 *
 * A let unit gets its brand's sign on the fascia (Lane 11's sign atlas, day
 * and night), a portal in its brand's `signage.finish` inside the mall's
 * pilasters, the same sign again on its back wall, and a fit-out for its
 * category (`shopFit.ts`). A shuttered unit gets a roller shutter behind the
 * glass and Glasswharf's hoarding. Each let doorway is a target: pressing it
 * opens the shop's sheet, where browsing and buying go through the wallet.
 *
 * Geometry is merged by level and material, so a floor out of view costs
 * nothing, and the signs of the whole mall are one mesh per level.
 */

import { useEffect, useMemo } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import {
  BufferGeometry,
  DoubleSide,
  type Material,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  BRANDS,
  MALL_FRONT,
  MALL_PUBLIC_LEVELS,
  MALL_UNITS,
  brandById,
  unitContract,
  type Brand,
  type FrontFinish,
  type MallLevelId,
  type SignAtlas,
  type UnitContract,
} from '@roomate/content';
import { MallBuilder } from './mallGeometry.ts';
import { mallMaterials, type MallMaterialKey } from './mallMaterials.ts';
import { hoardingTexture } from './mallTextures.ts';
import { fitOut, fitter, rgb } from './shopFit.ts';
import { mallSigns } from './signTextures.ts';

const FINISH: Readonly<Record<FrontFinish, MallMaterialKey>> = {
  timber: 'timber',
  brass: 'brass',
  'black-steel': 'darkMetal',
  'white-stone': 'stone',
  'dark-stone': 'inlay',
  brick: 'brick',
  tile: 'tile',
  glass: 'steel',
  painted: 'goods',
};

/** The portal round the glass, in the brand's finish, and a threshold to match. */
function frame(b: MallBuilder<MallMaterialKey>, contract: UnitContract, brand: Brand): void {
  const f = fitter(b, contract, brand);
  const key = FINISH[brand.signage.finish];
  const colour = brand.signage.finish === 'painted' ? rgb(brand.palette.primary) : undefined;
  const edge = f.w / 2 - MALL_FRONT.pier - 0.09;
  for (const u of [-edge, edge])
    f.put(key, u, MALL_FRONT.glazingTo / 2, -0.07, 0.18, MALL_FRONT.glazingTo, 0.14, colour);
  f.put(key, 0, MALL_FRONT.glazingTo - 0.08, -0.07, edge * 2 + 0.18, 0.16, 0.14, colour);
  f.put(key, 0, 0.006, -0.3, edge * 2, 0.012, 0.6, colour);
}

/** A roller shutter down behind the glass of a unit that is not let. */
function shutter(b: MallBuilder<MallMaterialKey>, contract: UnitContract): void {
  const f = fitter(b, contract);
  const width = f.w - MALL_FRONT.pier * 2 - 0.2;
  for (let y = 0.05; y < MALL_FRONT.glazingTo - 0.1; y += 0.12) {
    f.put('steel', 0, y + 0.05, 0.35, width, 0.1, 0.04);
  }
  f.put('darkMetal', 0, MALL_FRONT.glazingTo - 0.12, 0.35, width + 0.1, 0.24, 0.3);
}

/** One quad per sign, its UVs on the brand's atlas cell, facing out of the unit. */
function signQuads(contracts: readonly UnitContract[], atlas: SignAtlas): BufferGeometry | null {
  const quads: BufferGeometry[] = [];
  for (const contract of contracts) {
    const id = contract.unit.brandId;
    const cell = atlas.cells.find((entry) => entry.brandId === id);
    if (cell === undefined) continue;
    const { sign, front } = contract;
    const facing = Math.atan2(front.nx, front.nz);
    const place = (
      width: number,
      height: number,
      x: number,
      y: number,
      z: number,
      turn: number,
    ): void => {
      const quad = new PlaneGeometry(width, height);
      const uv = quad.getAttribute('uv');
      for (let i = 0; i < uv.count; i += 1) {
        uv.setXY(i, uv.getX(i) === 0 ? cell.u0 : cell.u1, uv.getY(i) === 0 ? cell.v0 : cell.v1);
      }
      quad.rotateY(turn);
      quad.translate(x, y, z);
      quads.push(quad);
    };
    const height = sign.height * 0.78;
    place(
      Math.min(sign.width - 0.3, height * 4),
      height,
      sign.x + front.nx * 0.02,
      sign.y,
      sign.z + front.nz * 0.02,
      facing,
    );
    /* The same sign on the back wall, read through the glass from the gallery. */
    const back = contract.depth - 0.25;
    const inner = Math.min(contract.frontage - 1.6, 2.4);
    place(
      inner,
      inner / 4,
      front.x - front.nx * back,
      contract.floorY + 3.75,
      front.z - front.nz * back,
      facing,
    );
  }
  if (quads.length === 0) return null;
  const merged = mergeGeometries(quads, false);
  for (const quad of quads) quad.dispose();
  return merged;
}

interface LevelParts {
  readonly level: MallLevelId;
  readonly parts: Map<MallMaterialKey, BufferGeometry>;
  readonly shutters: BufferGeometry | null;
  readonly signs: BufferGeometry | null;
}

interface ShopFrontsProps {
  /** Night swaps the sign atlas and turns the signs' light up. */
  readonly night: boolean;
  /** Pressing a let doorway. */
  readonly onEnter?: (unitId: string) => void;
}

export function ShopFronts({ night, onEnter }: ShopFrontsProps): React.JSX.Element {
  const materials = mallMaterials();
  const tenants = useMemo(() => {
    const ids = new Set(
      MALL_UNITS.map((unit) => unit.brandId).filter((id): id is string => id !== null),
    );
    return BRANDS.filter((brand) => ids.has(brand.id));
  }, []);
  const signs = useMemo(() => mallSigns(tenants), [tenants]);
  const signMaterial = useMemo(
    () =>
      new MeshStandardMaterial({
        map: signs.day,
        emissiveMap: signs.day,
        emissive: 0xffffff,
        emissiveIntensity: 0.35,
        roughness: 0.4,
      }),
    [signs],
  );
  const hoarding = useMemo(() => {
    const texture = hoardingTexture();
    return new MeshStandardMaterial({ map: texture, roughness: 0.6, side: DoubleSide });
  }, []);
  const target = useMemo(
    () => new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    [],
  );

  useEffect(() => {
    const texture = night ? signs.night : signs.day;
    signMaterial.map = texture;
    signMaterial.emissiveMap = texture;
    signMaterial.emissiveIntensity = night ? 1.1 : 0.35;
    signMaterial.needsUpdate = true;
  }, [night, signs, signMaterial]);

  const levels = useMemo<LevelParts[]>(
    () =>
      MALL_PUBLIC_LEVELS.map((level) => {
        const b = new MallBuilder<MallMaterialKey>();
        const shutterQuads: BufferGeometry[] = [];
        const lets: UnitContract[] = [];
        MALL_UNITS.filter((unit) => unit.level === level).forEach((unit, index) => {
          const contract = unitContract(unit);
          const brand = unit.brandId === null ? undefined : brandById(unit.brandId);
          if (brand === undefined) {
            shutter(b, contract);
            const { front, frontage } = contract;
            const panel = new PlaneGeometry(
              Math.min(frontage - 1.4, 5),
              Math.min(frontage - 1.4, 5) / 2,
            );
            panel.rotateY(Math.atan2(front.nx, front.nz));
            panel.translate(front.x - front.nx * 0.3, front.y + 1.7, front.z - front.nz * 0.3);
            shutterQuads.push(panel);
            return;
          }
          frame(b, contract, brand);
          fitOut(b, contract, brand, index * 7 + level.length);
          lets.push(contract);
        });
        const shutters = shutterQuads.length === 0 ? null : mergeGeometries(shutterQuads, false);
        for (const quad of shutterQuads) quad.dispose();
        return { level, parts: b.build(), shutters, signs: signQuads(lets, signs.atlas) };
      }),
    [signs],
  );

  const doorways = useMemo(
    () =>
      MALL_UNITS.filter((unit) => unit.brandId !== null).map((unit) => {
        const contract = unitContract(unit);
        const { front, door } = contract;
        const alongX = front.nz !== 0;
        return {
          id: unit.id,
          position: [
            front.x + front.nx * 0.4,
            front.y + door.height / 2,
            front.z + front.nz * 0.4,
          ] as const,
          size: (alongX ? [door.width, door.height, 0.8] : [0.8, door.height, door.width]) as [
            number,
            number,
            number,
          ],
        };
      }),
    [],
  );

  useEffect(
    () => () => {
      for (const level of levels) {
        for (const geometry of level.parts.values()) geometry.dispose();
        level.shutters?.dispose();
        level.signs?.dispose();
      }
      signs.day.dispose();
      signs.night.dispose();
      signMaterial.dispose();
      hoarding.map?.dispose();
      hoarding.dispose();
      target.dispose();
    },
    [levels, signs, signMaterial, hoarding, target],
  );

  const materialOf = (key: MallMaterialKey): Material => materials.byKey[key];
  return (
    <group>
      {levels.map((level) => (
        <group key={level.level}>
          {[...level.parts.entries()].map(([key, geometry]) => (
            <mesh
              key={key}
              geometry={geometry}
              material={materialOf(key)}
              receiveShadow
            />
          ))}
          {level.shutters === null ? null : <mesh geometry={level.shutters} material={hoarding} />}
          {level.signs === null ? null : <mesh geometry={level.signs} material={signMaterial} />}
        </group>
      ))}
      {onEnter === undefined
        ? null
        : doorways.map((doorway) => (
            <mesh
              key={doorway.id}
              position={[...doorway.position]}
              material={target}
              onClick={(event: ThreeEvent<MouseEvent>) => {
                event.stopPropagation();
                onEnter(doorway.id);
              }}
            >
              <boxGeometry args={doorway.size} />
            </mesh>
          ))}
    </group>
  );
}
