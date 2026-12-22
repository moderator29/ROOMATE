/**
 * A run of kit buildings, drawn: one draw call for each material, each
 * building in full near the player and in outline past that
 * (`plotBatches.ts`).
 */

import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  AdditiveBlending,
  type BufferGeometry,
  Color,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Material,
} from 'three';
import type { DistrictKit } from '@roomate/content';
import { projectedMaterial, surfaceMaterial } from '../districts/surfaceMaterial.ts';
import { useReleased } from '../landscape/useReleased.ts';
import { KIT_KEYS, type KitKey, type KitPlot } from './kitBuilding.ts';
import type { KitCounterSpot } from './kitCounter.ts';
import {
  BRICK_TILE_M,
  brickMaps,
  paneMaps,
  signSheet,
  type Banner,
  type SignBoard,
} from './kitTextures.ts';
import { PlotBatches } from './plotBatches.ts';

export interface KitStreetProps {
  readonly kit: DistrictKit;
  readonly plots: readonly KitPlot[];
  /** The names on the district's sign sheet, in slot order. */
  readonly signs: readonly SignBoard[];
  /** Banners on the same sheet (`KitShop.banner`), six at most. */
  readonly banners?: readonly Banner[];
  readonly counters?: readonly KitCounterSpot[];
  /** How far up the night is, 0 to 1. */
  readonly night: number;
  /** A moving viewer. Without one every building is drawn in full. */
  readonly viewerRef?: { readonly current: { readonly x: number; readonly z: number } };
  readonly shadows?: boolean;
  /** What lies on the pavement and takes the light of the windows: the snow outside a door. */
  readonly lying?: BufferGeometry | undefined;
}

interface KitMaterials extends Record<KitKey, Material> {
  readonly panes: MeshStandardMaterial;
  readonly signs: MeshStandardMaterial;
  readonly glow: MeshBasicMaterial;
  readonly room: MeshBasicMaterial;
  readonly glass: MeshBasicMaterial;
  readonly spill: MeshBasicMaterial;
}

const NO_BANNERS: readonly Banner[] = [];

const NO_COUNTERS: readonly KitCounterSpot[] = [];

export function KitStreet({
  kit,
  plots,
  signs,
  banners = NO_BANNERS,
  counters = NO_COUNTERS,
  night,
  viewerRef,
  shadows = false,
  lying,
}: KitStreetProps): React.JSX.Element {
  const materials = useMemo((): KitMaterials => {
    const bricks = brickMaps();
    const glass = paneMaps();
    const sheet = signSheet(signs, banners);
    const brick =
      bricks === null
        ? new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })
        : projectedMaterial(bricks, BRICK_TILE_M, {
            vertexColors: true,
            roughness: 0.94,
            normalScale: 0.9,
            macro: 0.5,
          });
    const panes = new MeshStandardMaterial({
      color: new Color('#ffffff'),
      roughness: 0.16,
      metalness: 0,
      emissive: new Color('#ffffff'),
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    });
    if (glass !== null) {
      panes.map = glass.color;
      panes.emissiveMap = glass.glow;
    }
    const board = new MeshStandardMaterial({
      color: new Color('#ffffff'),
      roughness: 0.7,
      emissive: new Color('#ffffff'),
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    });
    if (sheet !== null) {
      board.map = sheet;
      board.emissiveMap = sheet;
    }
    return {
      brick,
      render: surfaceMaterial('plaster', { vertexColors: true, macro: 0.45, normalScale: 0.8 }),
      stone: surfaceMaterial('tiles', { vertexColors: true, macro: 0.35, scale: 0.7 }),
      trim: new MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.02 }),
      panes,
      signs: board,
      glow: new MeshBasicMaterial({ vertexColors: true }),
      room: new MeshBasicMaterial({ vertexColors: true }),
      glass: new MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
      spill: new MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      }),
    };
  }, [signs, banners]);

  useEffect(
    () => () => {
      /* The sign sheet is this street's own; the panes and the brick are shared and kept. */
      materials.signs.map?.dispose();
      for (const key of KIT_KEYS) materials[key].dispose();
    },
    [materials],
  );

  const lit = Math.min(1, Math.max(0, night));
  materials.panes.emissiveIntensity = 0.1 + lit * 1.25;
  materials.signs.emissiveIntensity = lit * 0.5;
  materials.glow.color.setScalar(0.55 + lit * 1.6);
  /* A shop is a little dimmer than the street by day and the brightest, warmest thing on it by night. */
  materials.room.color.setRGB(0.95 + lit * 0.45, 0.95 + lit * 0.17, 0.95 - lit * 0.13);
  materials.glass.color.setScalar(1 - lit * 0.8);
  materials.spill.color.setScalar(lit);

  const tiered = viewerRef !== undefined;
  const street = useMemo(
    () => new PlotBatches(plots, counters, kit, materials, shadows, tiered, lying),
    [plots, counters, kit, materials, shadows, tiered, lying],
  );
  useReleased(street, (gone) => {
    gone.dispose();
  });
  street.setVisible('spill', lit >= 0.01);
  useFrame(({ camera }) => {
    street.look(viewerRef?.current, camera.position);
  });
  return <primitive key={street.group.uuid} object={street.group} />;
}
