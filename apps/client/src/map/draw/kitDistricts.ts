/**
 * The districts that are built, as the map draws them: one entry each, read
 * from the same plots, towers and roads the 3D district stands on.
 *
 * A new district opens on the map by adding its entry here
 * (`docs/team/t23/map-contract.md`, "Opening a district"). Everything else on
 * the map (its colour, name, places, reach) follows from the kit and the
 * place tree.
 */

import {
  MARKET_ROW_KIT,
  TOWER_QUAY_KIT,
  TOWER_QUAY_PLOTS,
  TOWER_QUAY_ROADS,
  TOWER_QUAY_TOWERS,
  type DistrictKit,
  type KitBuildingStyle,
  type RoadNetwork,
} from '@roomate/content';
import { districtTowers, facingRadians } from '@roomate/world';
import { MARKET_ROW_LAYOUT } from '../../world/marketRowLayout.ts';
import { districtRoadNetwork } from '../../world/road/districtNetwork.ts';
import { pickFrom, rollFrom } from './shapes.ts';
import type { DrawnSolid, SolidFace, SolidShape } from './types.ts';

/** A building of a built district, still in the district's own metres. */
export type LocalSolid = Omit<DrawnSolid, 'district' | 'state'>;

export interface KitDistrict {
  /** The last part of its address: `mainland/riverside/<id>`. */
  readonly id: string;
  readonly kit: DistrictKit;
  /** Asked for, never held: laying a network out is work the first screen must not pay for. */
  readonly roads: () => RoadNetwork;
  /** What its streets are called, by the start of a segment's id. */
  readonly roadNames: readonly { readonly starts: string; readonly name: string }[];
  readonly solids: () => readonly LocalSolid[];
}

const styleOf = (kit: DistrictKit, id: string): KitBuildingStyle | undefined =>
  kit.styles.find((style) => style.id === id) ?? kit.styles[0];

const FACE_OF_FINISH: Readonly<Record<KitBuildingStyle['finish'], SolidFace>> = {
  brick: 'brick',
  render: 'house',
  stone: 'stone',
};

/** A kit plot: any built district's table of `x, z, width, depth, out, storeys, style`. */
export interface KitPlotLike {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  readonly out: number;
  readonly storeys: number;
  readonly style: string;
}

/** A district's plots as buildings, coloured from the kit's own styles. */
export function plotsAsSolids(
  kit: DistrictKit,
  plots: readonly KitPlotLike[],
  placeOf: Readonly<Record<string, string>> = {},
): readonly LocalSolid[] {
  return plots.map((plot) => {
    const style = styleOf(kit, plot.style);
    const roll = rollFrom(`${kit.id}:${plot.id}`);
    const wall = pickFrom(style?.walls ?? [], roll(), '#d9d4c8');
    const board = pickFrom(kit.signage.boards, roll(), { ground: '#22413b', ink: '#f1e3c4' });
    const awned = roll() < (style?.awnings ?? 0);
    const height = (style?.shopHeight ?? 4) + (style?.storey ?? 3.2) * (plot.storeys - 1);
    return {
      id: `${kit.id}/${plot.id}`,
      group: null,
      place: placeOf[plot.id] ?? null,
      x: plot.x,
      z: plot.z,
      width: plot.width,
      depth: plot.depth,
      out: plot.out,
      base: 0,
      height,
      floors: plot.storeys,
      shape: 'box',
      face: FACE_OF_FINISH[style?.finish ?? 'stone'],
      wall,
      roof: pickFrom(style?.trims ?? [], roll(), '#e6dccb'),
      shop: {
        board: board.ground,
        awning: awned ? pickFrom(style?.awningColours ?? [], roll(), '#2f6b56') : null,
      },
      rank: placeOf[plot.id] === undefined ? 'fill' : 'major',
    };
  });
}

const ROW_SHAPE: Readonly<Record<string, SolidShape>> = { hall: 'barrel' };

function marketRowSolids(): readonly LocalSolid[] {
  const kit = MARKET_ROW_KIT;
  const buildings = MARKET_ROW_LAYOUT.buildings.map((building): LocalSolid => {
    const roll = rollFrom(`row:${building.id}`);
    const named = building.landmarkId !== null;
    const style = pickFrom(
      kit.styles.flatMap((entry) => Array.from({ length: entry.weight }, () => entry)),
      roll(),
      kit.styles[0],
    );
    const board = pickFrom(kit.signage.boards, roll(), { ground: '#22413b', ink: '#f1e3c4' });
    const trades = building.archetype !== 'tenement' || named;
    return {
      id: `market-row/${building.id}`,
      group: building.landmarkId,
      place: building.place,
      x: building.x,
      z: building.z,
      width: building.width,
      depth: building.depth,
      out: facingRadians(building.facing),
      base: 0,
      height: building.floors * building.floorHeight,
      floors: building.floors,
      shape: named ? (ROW_SHAPE[building.archetype] ?? 'box') : 'box',
      face: FACE_OF_FINISH[style?.finish ?? 'brick'],
      /* The kit's own bricks and paints, which the street is being rebuilt in. */
      wall: named ? building.facade : pickFrom(style?.walls ?? [], roll(), building.facade),
      roof: named
        ? building.roof
        : pickFrom(['#8c7a68', '#a08a74', '#7f8a86', '#b09a80'], roll(), '#8c7a68'),
      shop: trades
        ? {
            board: building.sign ?? board.ground,
            awning: pickFrom(style?.awningColours ?? [], roll(), '#a8402f'),
          }
        : null,
      rank: building.place === null ? 'fill' : 'major',
    };
  });
  const towers = districtTowers(MARKET_ROW_LAYOUT).flatMap((tower) =>
    tower.tiers.map((tier, k): LocalSolid => ({
      id: `market-row/${tower.id}-${String(k)}`,
      group: tower.id,
      place: null,
      x: (tier.minX + tier.maxX) / 2,
      z: (tier.minZ + tier.maxZ) / 2,
      width: tier.maxX - tier.minX,
      depth: tier.maxZ - tier.minZ,
      out: 0,
      base: tier.base,
      height: tier.top - tier.base,
      floors: Math.round((tier.top - tier.base) / tower.storey),
      shape: 'box',
      face: 'glass',
      wall: mixTint(tower.tint),
      roof: tower.tint,
      shop: null,
      rank: 'fill',
    })),
  );
  return [...buildings, ...towers];
}

/** A glass tower's wall on the map: its tint over the sky it mirrors. */
const mixTint = (tint: string): string =>
  tint === '#ffffff' ? '#a9cbe0' : tint === '#f2ece2' ? '#b9cfd8' : '#9fc3d6';

function towerQuaySolids(): readonly LocalSolid[] {
  const towers = TOWER_QUAY_TOWERS.filter((tower) => tower.near).flatMap((tower): LocalSolid[] => {
    const full = tower.floors * 3.5;
    const lower = tower.stepped ? full * 0.67 : full;
    const part = (id: string, base: number, height: number, shrink: number): LocalSolid => ({
      id: `tower-quay/${tower.id}${id}`,
      group: tower.id,
      place: null,
      x: tower.x,
      z: tower.z,
      width: tower.width * shrink,
      depth: tower.depth * shrink,
      out: 0,
      base,
      height,
      floors: Math.round(height / 3.5),
      shape: 'box',
      face: 'glass',
      wall: tower.facade === 'stoneglass' ? '#c9d3d2' : '#93bfd6',
      roof: tower.tint,
      shop: null,
      rank: 'fill',
    });
    return tower.stepped
      ? [part('', tower.base, lower, 1), part('-top', tower.base + lower, full - lower, 0.74)]
      : [part('', tower.base, lower, 1)];
  });
  return [
    ...plotsAsSolids(TOWER_QUAY_KIT, TOWER_QUAY_PLOTS, {
      'quay-house': 'mainland/riverside/tower-quay/block-a/tern-house',
      keyhole: 'mainland/riverside/tower-quay/keyhole-lettings',
    }),
    ...towers,
  ];
}

export const KIT_DISTRICTS: readonly KitDistrict[] = [
  {
    id: 'market-row',
    kit: MARKET_ROW_KIT,
    roads: () => districtRoadNetwork(MARKET_ROW_LAYOUT),
    roadNames: [],
    solids: marketRowSolids,
  },
  {
    id: 'tower-quay',
    kit: TOWER_QUAY_KIT,
    roads: () => TOWER_QUAY_ROADS,
    roadNames: [
      { starts: 'quay-street', name: 'Quay Street' },
      { starts: 'plumb-lane', name: 'Plumb Lane' },
      { starts: 'halyard-street', name: 'Halyard Street' },
    ],
    solids: towerQuaySolids,
  },
];
