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
  type BufferGeometry,
  DoubleSide,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  brandOpenAt,
  mallLetBrands,
  MALL_FRONT,
  MALL_KIOSKS,
  MALL_KIOSK_SIZE,
  MALL_UNITS,
  signAtlas,
  mallTenantById,
  unitContract,
  type Brand,
  type FrontFinish,
  type SignAtlas,
  type UnitContract,
} from '@roomate/content';
import { type MallBuilder } from './mallGeometry.ts';
import type { MallMaterialKey } from './mallMaterials.ts';
import { hoardingTexture } from './mallTextures.ts';
import { fitOut, fitter, rgb } from './shopFit.ts';
import { paintSigns } from './signTextures.ts';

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
    const height = sign.height * 0.96;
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
  /* The kiosks' sign boxes, a face either side. */
  for (const kiosk of MALL_KIOSKS) {
    const cell = atlas.cells.find((entry) => entry.brandId === kiosk.brandId);
    if (cell === undefined) continue;
    for (const side of [-1, 1]) {
      const width = MALL_KIOSK_SIZE.width - 0.2;
      const quad = new PlaneGeometry(width, width / 4);
      const uv = quad.getAttribute('uv');
      for (let i = 0; i < uv.count; i += 1)
        uv.setXY(i, uv.getX(i) === 0 ? cell.u0 : cell.u1, uv.getY(i) === 0 ? cell.v0 : cell.v1);
      quad.rotateY(side > 0 ? 0 : Math.PI);
      quad.translate(kiosk.x, MALL_KIOSK_SIZE.canopy + 0.38, kiosk.z + side * 0.16);
      quads.push(quad);
    }
  }
  if (quads.length === 0) return null;
  const merged = mergeGeometries(quads, false);
  for (const quad of quads) quad.dispose();
  return merged;
}

/**
 * Lay every unit's front frame, fit-out and shutter into the mall's one
 * static builder (`MallShell.tsx`), so the shops add no draw call of their
 * own: they share the shell's meshes, one per material.
 */
export function buildShopFronts(b: MallBuilder<MallMaterialKey>, hour: number): void {
  MALL_UNITS.forEach((unit, index) => {
    const contract = unitContract(unit);
    const brand = unit.brandId === null ? undefined : mallTenantById(unit.brandId);
    if (brand === undefined) {
      shutter(b, contract);
      return;
    }
    frame(b, contract, brand);
    /* Not trading at all: nothing behind the shutter to light or to see. */
    if (brand.shut === undefined) fitOut(b, contract, brand, index * 7);
    /* Shut outside the brand's own hours: the shutter comes down behind the glass. */
    if (!brandOpenAt(brand, hour * 60)) shutter(b, contract);
  });
}

/** The words on every shut shop's shutter, in the order their panels are painted. */
const SHUT_WORDS = MALL_UNITS.flatMap(({ brandId }) => {
  const words = brandId === null ? undefined : mallTenantById(brandId)?.shut;
  return words === undefined ? [] : [words];
});

/** The panels of every shuttered unit, one geometry: the building's own on one not let, the shop's words on one shut. */
function hoardingQuads(): BufferGeometry | null {
  const quads: BufferGeometry[] = [];
  const rows = SHUT_WORDS.length + 1;
  let shut = 0;
  for (const unit of MALL_UNITS) {
    const words = unit.brandId === null ? undefined : mallTenantById(unit.brandId)?.shut;
    if (unit.brandId !== null && words === undefined) continue;
    const row = words === undefined ? 0 : (shut += 1);
    const { front, frontage } = unitContract(unit);
    const width = Math.min(frontage - 1.4, 5);
    const panel = new PlaneGeometry(width, width / 2);
    const uv = panel.getAttribute('uv');
    for (let i = 0; i < uv.count; i += 1) uv.setY(i, (rows - 1 - row + uv.getY(i)) / rows);
    panel.rotateY(Math.atan2(front.nx, front.nz));
    panel.translate(front.x - front.nx * 0.3, front.y + 1.7, front.z - front.nz * 0.3);
    quads.push(panel);
  }
  if (quads.length === 0) return null;
  const merged = mergeGeometries(quads, false);
  for (const quad of quads) quad.dispose();
  return merged;
}

interface ShopFrontsProps {
  /** Night swaps the sign atlas and turns the signs' light up. */
  readonly night: boolean;
  /** Pressing a let doorway. */
  readonly onEnter?: (unitId: string) => void;
}

export function ShopFronts({ night, onEnter }: ShopFrontsProps): React.JSX.Element {
  const tenants = useMemo(() => {
    return mallLetBrands([...MALL_UNITS, ...MALL_KIOSKS]);
  }, []);
  const atlas = useMemo(() => signAtlas(tenants), [tenants]);
  const signTexture = useMemo(
    () => paintSigns(tenants, atlas, night ? 'night' : 'day'),
    [tenants, atlas, night],
  );
  const signMaterial = useMemo(
    () => new MeshStandardMaterial({ emissive: 0xffffff, roughness: 0.4 }),
    [],
  );
  const hoarding = useMemo(() => {
    const texture = hoardingTexture(SHUT_WORDS);
    return new MeshStandardMaterial({ map: texture, roughness: 0.6, side: DoubleSide });
  }, []);
  const target = useMemo(
    () => new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    [],
  );

  useEffect(() => {
    signMaterial.map = signTexture;
    signMaterial.emissiveMap = signTexture;
    signMaterial.emissiveIntensity = night ? 1.1 : 0.35;
    signMaterial.needsUpdate = true;
    return () => signTexture.dispose();
  }, [night, signTexture, signMaterial]);

  const geometry = useMemo(
    () => ({
      signs: signQuads(MALL_UNITS.filter((unit) => unit.brandId !== null).map(unitContract), atlas),
      hoardings: hoardingQuads(),
    }),
    [atlas],
  );

  const doorways = useMemo(
    () =>
      MALL_UNITS.filter(
        ({ brandId }) => brandId !== null && mallTenantById(brandId)?.shut === undefined,
      ).map((unit) => {
        const contract = unitContract(unit);
        const { front, door } = contract;
        const alongX = front.nz !== 0;
        const size: [number, number, number] = alongX
          ? [door.width, door.height, 0.8]
          : [0.8, door.height, door.width];
        return {
          id: unit.id,
          position: [
            front.x + front.nx * 0.4,
            front.y + door.height / 2,
            front.z + front.nz * 0.4,
          ] as const,
          size,
        };
      }),
    [],
  );

  useEffect(
    () => () => {
      geometry.signs?.dispose();
      geometry.hoardings?.dispose();
      signMaterial.dispose();
      hoarding.map?.dispose();
      hoarding.dispose();
      target.dispose();
    },
    [geometry, signMaterial, hoarding, target],
  );

  return (
    <group>
      {geometry.hoardings === null ? null : (
        <mesh geometry={geometry.hoardings} material={hoarding} />
      )}
      {geometry.signs === null ? null : <mesh geometry={geometry.signs} material={signMaterial} />}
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
