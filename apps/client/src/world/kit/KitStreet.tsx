/**
 * A run of kit buildings, drawn: one merged mesh per material for each
 * tile of the district, in full near the player and in outline past that.
 *
 * A tile is built the first time it is wanted and kept, so walking down a
 * street builds a tile every sixty metres and standing still builds
 * nothing. A tile out of view is culled by its own bounding sphere.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  AdditiveBlending,
  Color,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type BufferGeometry,
  type Material,
} from 'three';
import type { DistrictKit } from '@roomate/content';
import { projectedMaterial, surfaceMaterial } from '../districts/surfaceMaterial.ts';
import {
  addKitBuilding,
  KIT_KEYS,
  kitBatches,
  kitRoomLevels,
  type KitKey,
  type KitPlot,
} from './kitBuilding.ts';
import { LevelTileBatch } from '../../render/LevelTileBatch.tsx';
import type { LevelTile } from '../../render/levelTiles.ts';
import { stillCaster } from '../../render/stillCasters.ts';
import { addKitCounter, type KitCounterSpot } from './kitCounter.ts';
import {
  BRICK_TILE_M,
  brickMaps,
  paneMaps,
  signSheet,
  type Banner,
  type SignBoard,
} from './kitTextures.ts';

/** Metres. Plots are grouped by the tile their centre falls in. */
export const KIT_TILE_M = 64;

/** How far past a boundary a tile keeps the detail it has, so an edge never flickers. */
const SLACK_M = 12;

type Geometries = Partial<Record<KitKey, BufferGeometry>>;

/** The rooms of a tile's shops, each as built beside the camera and plain across the road. */
function roomsOf(tile: Tile): readonly LevelTile[] {
  return tile.plots.flatMap((plot) => kitRoomLevels(plot) ?? []);
}

interface Tile {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly plots: readonly KitPlot[];
  readonly counters: readonly KitCounterSpot[];
}

function tilesOf(plots: readonly KitPlot[], counters: readonly KitCounterSpot[]): readonly Tile[] {
  const byId = new Map<
    string,
    { plots: KitPlot[]; counters: KitCounterSpot[]; tx: number; tz: number }
  >();
  const at = (x: number, z: number) => {
    const tx = Math.floor(x / KIT_TILE_M);
    const tz = Math.floor(z / KIT_TILE_M);
    const id = `${String(tx)}:${String(tz)}`;
    let tile = byId.get(id);
    if (tile === undefined) {
      tile = { plots: [], counters: [], tx, tz };
      byId.set(id, tile);
    }
    return tile;
  };
  for (const plot of plots) at(plot.x, plot.z).plots.push(plot);
  for (const counter of counters) at(counter.x, counter.z).counters.push(counter);
  return [...byId.entries()].map(([id, tile]) => ({
    id,
    x: (tile.tx + 0.5) * KIT_TILE_M,
    z: (tile.tz + 0.5) * KIT_TILE_M,
    plots: tile.plots,
    counters: tile.counters,
  }));
}

function build(tile: Tile, kit: DistrictKit, full: boolean): Geometries {
  const batches = kitBatches();
  for (const plot of tile.plots) addKitBuilding(batches, plot, kit, full, false);
  if (full) for (const counter of tile.counters) addKitCounter(batches, counter);
  const out: Geometries = {};
  for (const key of KIT_KEYS) {
    const made = batches[key].build();
    if (made !== null) out[key] = made;
  }
  return out;
}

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
  /** A moving viewer. Without one every tile is drawn in full. */
  readonly viewerRef?: { readonly current: { readonly x: number; readonly z: number } };
  readonly shadows?: boolean;
}

type Level = 'full' | 'far' | 'none';

interface KitMaterials extends Record<KitKey, Material> {
  readonly panes: MeshStandardMaterial;
  readonly signs: MeshStandardMaterial;
  readonly glow: MeshBasicMaterial;
  readonly room: MeshBasicMaterial;
  readonly glass: MeshBasicMaterial;
  readonly spill: MeshBasicMaterial;
}

const NO_BANNERS: readonly Banner[] = [];

/** What only shows, and never stands in the sun: no shadow from it or on it. */
const UNLIT: ReadonlySet<KitKey> = new Set(['glow', 'room', 'glass', 'spill']);

export function KitStreet({
  kit,
  plots,
  signs,
  banners = NO_BANNERS,
  counters,
  night,
  viewerRef,
  shadows = false,
}: KitStreetProps): React.JSX.Element {
  const tiles = useMemo(() => tilesOf(plots, counters ?? []), [plots, counters]);
  /* Built tiles, kept for as long as these plots are the street. */
  const cache = useMemo(() => {
    void tiles;
    void kit;
    return new Map<string, Geometries>();
  }, [tiles, kit]);
  const rooms = useMemo(() => {
    void tiles;
    return new Map<string, readonly LevelTile[]>();
  }, [tiles]);
  const [levels, setLevels] = useState<ReadonlyMap<string, Level>>(() => new Map());
  const levelsRef = useRef(levels);

  useEffect(
    () => () => {
      for (const set of cache.values()) for (const g of Object.values(set)) g.dispose();
      cache.clear();
      for (const levels of rooms.values())
        for (const { near, far } of levels) {
          near.dispose();
          far.dispose();
        }
      rooms.clear();
    },
    [cache, rooms],
  );

  useFrame(() => {
    const viewer = viewerRef?.current;
    let changed = false;
    const next = new Map<string, Level>();
    for (const tile of tiles) {
      const was = levelsRef.current.get(tile.id);
      let level: Level = 'full';
      if (viewer !== undefined) {
        /* From the tile's nearest edge, so a tile he stands in is always full. */
        const d = Math.hypot(
          Math.max(0, Math.abs(viewer.x - tile.x) - KIT_TILE_M / 2),
          Math.max(0, Math.abs(viewer.z - tile.z) - KIT_TILE_M / 2),
        );
        const near = kit.budget.nearM + (was === 'full' ? SLACK_M : 0);
        const far = kit.budget.farM + (was === 'none' ? 0 : SLACK_M);
        level = d <= near ? 'full' : d <= far ? 'far' : 'none';
      }
      if (level !== was) changed = true;
      next.set(tile.id, level);
    }
    if (!changed) return;
    levelsRef.current = next;
    setLevels(next);
  });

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

  const drawn: React.JSX.Element[] = [];
  for (const tile of tiles) {
    const level = levels.get(tile.id) ?? (viewerRef === undefined ? 'full' : 'none');
    if (level === 'none') continue;
    const cacheKey = `${tile.id}:${level}`;
    let set = cache.get(cacheKey);
    if (set === undefined) {
      set = build(tile, kit, level === 'full');
      cache.set(cacheKey, set);
    }
    if (level === 'full') {
      const shops = rooms.get(tile.id) ?? roomsOf(tile);
      rooms.set(tile.id, shops);
      drawn.push(
        <LevelTileBatch
          key={`${cacheKey}:rooms`}
          tiles={shops}
          material={materials.room}
          castShadow={false}
          receiveShadow={false}
        />,
      );
    }
    for (const key of KIT_KEYS) {
      const geometry = set[key];
      if (geometry === undefined || (key === 'spill' && lit < 0.01)) continue;
      const solid = !UNLIT.has(key) && key !== 'panes' && key !== 'signs';
      drawn.push(
        <mesh
          key={`${cacheKey}:${key}`}
          ref={stillCaster}
          geometry={geometry}
          material={materials[key]}
          castShadow={shadows && solid}
          receiveShadow={shadows && !UNLIT.has(key)}
        />,
      );
    }
  }
  return <group name="kit-street">{drawn}</group>;
}
