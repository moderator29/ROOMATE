/**
 * Tower Quay's plan, turned into what the client draws and walks on: the
 * kit's plots and their boards, the towers as boxes, what a raccoon cannot
 * walk through, what the camera keeps out of, and where the townsfolk are.
 * Pure: the same on every device, and tested without a renderer.
 */

import {
  KIT_SHOP_NAMES,
  ROAD_CLASSES,
  QUAY_PLAN,
  TOWER_QUAY_KIT,
  TOWER_QUAY_PLOTS,
  TOWER_QUAY_TOWERS,
  type QuayPlot,
} from '@roomate/content';
import type { Bounds, Obstacles } from '@roomate/sim';
import { towerBoxes, type CameraBlocker, type CityTower, type TowerBox } from '@roomate/world';
import { hash2 } from '../districts/noise.ts';
import type { PersonSpot } from '../districts/people.ts';
import { kitPlotHeight, type KitPlot } from '../kit/kitBuilding.ts';
import type { SignBoard } from '../kit/kitTextures.ts';
import type { P2 } from '../road/geometry2d.ts';

const Q = QUAY_PLAN;
const KIT = TOWER_QUAY_KIT;

function styleOf(plot: QuayPlot): KitPlot['style'] {
  const style = KIT.styles.find((candidate) => candidate.id === plot.style) ?? KIT.styles[0];
  if (style === undefined) throw new Error('Tower Quay has no building styles.');
  return style;
}

/** The footprint of a plot on the ground, whichever way it faces. */
export function quayFootprint(plot: {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  readonly out: number;
}): Bounds {
  const sideways = Math.abs(Math.sin(plot.out)) > 0.5;
  const halfX = (sideways ? plot.depth : plot.width) / 2;
  const halfZ = (sideways ? plot.width : plot.depth) / 2;
  return {
    minX: plot.x - halfX,
    maxX: plot.x + halfX,
    minZ: plot.z - halfZ,
    maxZ: plot.z + halfZ,
  };
}

export interface QuayKitPlan {
  readonly plots: readonly KitPlot[];
  readonly signs: readonly SignBoard[];
}

export function quayKitPlan(): QuayKitPlan {
  const names = KIT_SHOP_NAMES[KIT.id] ?? [];
  const taken = new Set(
    TOWER_QUAY_PLOTS.flatMap((plot) => (plot.name === undefined ? [] : [plot.name])),
  );
  const spare = names.filter(
    (name) => !taken.has(name) && name !== 'Quay House' && name !== 'Ledger Coffee',
  );
  let next = 0;
  const signs: SignBoard[] = [];
  const plots = TOWER_QUAY_PLOTS.map((plot, index): KitPlot => {
    const board = KIT.signage.boards[index % KIT.signage.boards.length] ?? {
      ground: '#2b3238',
      ink: '#e9d9a8',
    };
    const name = plot.name ?? spare[next++ % Math.max(1, spare.length)] ?? KIT.name;
    signs.push({ name, ground: board.ground, ink: board.ink, style: KIT.signage.style });
    const seed = 101 + index * 37;
    return {
      id: plot.id,
      x: plot.x,
      z: plot.z,
      width: plot.width,
      depth: plot.depth,
      out: plot.out,
      storeys: plot.storeys,
      style: styleOf(plot),
      seed,
      shop: {
        name,
        signSlot: index,
        display: plot.display,
        ground: board.ground,
        ink: board.ink,
      },
      doorX: (hash2(seed, 5.5) - 0.5) * plot.width * 0.3,
      /* Lanes run behind and between them: every side is seen. */
      flanks: { left: true, right: true, back: true },
    };
  });
  return { plots, signs };
}

/** The towers as the tower renderer's boxes: one or two stages each, with a crown. */
export function quayTowerBoxes(): readonly TowerBox[] {
  const podiums = quayKitPlan().plots;
  const towers = TOWER_QUAY_TOWERS.map((placed, index): CityTower => {
    const storey = 3.5;
    /* A tower on a podium starts at the podium's own roof, whatever the kit made it. */
    const podium = placed.near
      ? podiums.find((plot) => {
          const f = quayFootprint(plot);
          return placed.x > f.minX && placed.x < f.maxX && placed.z > f.minZ && placed.z < f.maxZ;
        })
      : undefined;
    const tower = podium === undefined ? placed : { ...placed, base: kitPlotHeight(podium) - 0.6 };
    const top = tower.base + tower.floors * storey;
    const half = { x: tower.width / 2, z: tower.depth / 2 };
    const chamfer = tower.chamfer * Math.min(tower.width, tower.depth);
    const tiers = [
      {
        minX: tower.x - half.x,
        maxX: tower.x + half.x,
        minZ: tower.z - half.z,
        maxZ: tower.z + half.z,
        base: tower.base,
        top: tower.stepped ? tower.base + Math.round(tower.floors * 0.68) * storey : top,
        ...(chamfer > 0 ? { chamfer } : {}),
      },
    ];
    if (tower.stepped) {
      const inset = Math.min(tower.width, tower.depth) * 0.14;
      tiers.push({
        minX: tower.x - half.x + inset,
        maxX: tower.x + half.x - inset,
        minZ: tower.z - half.z + inset,
        maxZ: tower.z + half.z - inset,
        base: tower.base + Math.round(tower.floors * 0.68) * storey,
        top,
        ...(chamfer > 0 ? { chamfer: chamfer * 0.7 } : {}),
      });
    }
    return {
      id: tower.id,
      facade: tower.facade,
      tint: tower.tint,
      tiers,
      crown: tower.crown,
      shift: index * 3 + 1,
      near: tower.near,
      storey,
    };
  });
  return towers.flatMap(towerBoxes);
}

const box = (minX: number, maxX: number, minZ: number, maxZ: number): Bounds => ({
  minX,
  maxX,
  minZ,
  maxZ,
});

/** What stands on Meridian Square and the quay and cannot be walked through. */
export function quayFixtures(): readonly Bounds[] {
  const c = Q.clock;
  const k = Q.kiosk;
  return [
    box(c.x - 1.9, c.x + 1.9, c.z - 1.9, c.z + 1.9),
    box(k.x - 2.1, k.x + 2.1, k.z - 0.4, k.z + 2.6),
  ];
}

/** Everything solid, and the edge of the district: the quay wall is the north edge. */
export function quayObstacles(): Obstacles {
  return {
    boxes: [...TOWER_QUAY_PLOTS.map(quayFootprint), ...quayFixtures()],
    arena: box(Q.bounds.minX, Q.bounds.maxX, Q.quay.edgeZ + 0.7, Q.bounds.maxZ),
  };
}

/** What the camera keeps out of: every building to its parapet, every tower on a podium. */
export function quayCameraBlockers(plots: readonly KitPlot[]): readonly CameraBlocker[] {
  return plots.map((plot) => ({ ...quayFootprint(plot), top: kitPlotHeight(plot) }));
}

/** Half the width of a road with its pavements, by class. */
export function corridorHalf(classId: 'main' | 'commercial'): number {
  const cls = ROAD_CLASSES[classId];
  return cls.bands.reduce((total, band) => total + band.width, 0) / 2 + cls.pavement;
}

/** The doors along the kerbs, so the road's furniture leaves them clear. */
export function quayDoors(plots: readonly KitPlot[]): readonly P2[] {
  return plots.map((plot) => {
    const reach = plot.depth / 2 + 1.2;
    const cos = Math.cos(plot.out);
    const sin = Math.sin(plot.out);
    return {
      x: plot.x + plot.doorX * cos + reach * sin,
      z: plot.z - plot.doorX * sin + reach * cos,
    };
  });
}

/** A bench on the quay or the square: where it is and which way a sitter looks. */
export interface QuayBench {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
}

/** Seats cut for raccoons: the top a raccoon's knee from the ground. */
export const QUAY_SEAT = { top: 0.3, depth: 0.36, width: 1.7 } as const;

export function quayBenches(): readonly QuayBench[] {
  const out: QuayBench[] = [];
  /* Along the quay, facing the water. */
  for (let x = -138; x <= 138; x += 23) {
    if (Math.abs(x - Q.plumbLaneX) < 12 || Math.abs(x - Q.halyardStreetX) < 12) continue;
    out.push({ x, z: Q.quay.edgeZ + 3.4, facing: Math.PI });
  }
  /* Round the square, facing the clock. */
  const c = Q.clock;
  for (const [dx, dz] of [
    [-9, -6],
    [9, -6],
    [-9, 8],
    [0, -11],
    [11, 4],
  ] as const) {
    out.push({ x: c.x + dx, z: c.z + dz, facing: Math.atan2(-dx, -dz) });
  }
  return out;
}

/** The townsfolk: on the benches, at the kiosk, on the pavements and at the rail. */
export function quayPeople(): readonly PersonSpot[] {
  const out: PersonSpot[] = [];
  quayBenches().forEach((bench, index) => {
    if (hash2(index, 9.1) < 0.45) return;
    const side = hash2(index, 4.2) > 0.5 ? 0.42 : -0.42;
    out.push({
      x: bench.x + Math.cos(bench.facing) * side,
      z: bench.z - Math.sin(bench.facing) * side,
      facing: bench.facing,
      activity: 'sitting',
      seatY: QUAY_SEAT.top,
    });
  });
  /* The queue at Ledger Coffee, and its keeper. */
  const k = Q.kiosk;
  out.push({ x: k.x, z: k.z + 1.1, facing: Math.PI, activity: 'standing' });
  for (let i = 0; i < 3; i++) {
    out.push({ x: k.x + i * 0.12, z: k.z - 1.6 - i * 0.95, facing: 0, activity: 'queuing' });
  }
  /* At the rail, looking over the river, in ones and twos. */
  for (let x = -120; x <= 130; x += 31) {
    const r = hash2(x, 7.7);
    out.push({ x: x + r * 6, z: Q.quay.edgeZ + 1.1, facing: Math.PI, activity: 'standing' });
    if (r > 0.5) {
      out.push({
        x: x + r * 6 + 0.8,
        z: Q.quay.edgeZ + 1.25,
        facing: Math.PI * 0.82,
        activity: 'talking',
      });
    }
  }
  /* On the boulevard's pavements, outside the lobbies. */
  const kerb = corridorHalf('main');
  for (const side of [-1, 1] as const) {
    for (let x = -136; x <= 140; x += 17) {
      const r = hash2(x * 0.7, side * 3.1);
      if (r < 0.3) continue;
      if (Math.abs(x - Q.plumbLaneX) < 13 || Math.abs(x - Q.halyardStreetX) < 13) continue;
      out.push({
        x: x + r * 5,
        z: Q.boulevardZ + side * (kerb - 1 - r * 1.6),
        facing: r > 0.65 ? (side === 1 ? Math.PI : 0) : r > 0.45 ? Math.PI / 2 : -Math.PI / 2,
        activity: r > 0.8 ? 'talking' : 'standing',
      });
    }
  }
  return out;
}
