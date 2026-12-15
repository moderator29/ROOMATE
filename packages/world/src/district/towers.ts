/**
 * Towers out of the blocks, and a skyline of them past the district.
 *
 * A district used to stop at the sixth storey, which is a small town, and
 * the founder's references are cities (`docs/design/CITY-LEVEL.md`). This
 * grows a tower from the core of a street block, set back behind the
 * frontage so the shops become its podium, and rolls a ring of skyscrapers
 * beyond the district's edge. Pure data: boxes in district metres. The
 * client paints the facades and draws every tower of one family in one call.
 *
 * Seeded on its own stream, never the district's, so adding towers moves no
 * shop, no lot and no lamp that is already on the street.
 */

import {
  SKYLINE_TOWERS,
  TOWER_RULES,
  TOWER_FACADES,
  type TowerCrown,
  type TowerFacade,
  type TowerRule,
} from '@roomate/content';
import { createRng, nextRandom, seedFromString, type RngState } from '@roomate/sim';
import type { Bounds, DistrictLayout } from './types.js';

/** One stage of a tower: an upright box, district metres. */
export interface TowerTier {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly base: number;
  readonly top: number;
}

export interface CityTower {
  readonly id: string;
  readonly facade: TowerFacade;
  /** Multiplied over the facade family's colours. */
  readonly tint: string;
  /** Bottom first. Each one stands on the last, set back or not. */
  readonly tiers: readonly TowerTier[];
  readonly crown: TowerCrown;
  /** Shifts the painted tile, in tiles, so no two towers light the same rooms. */
  readonly shift: number;
  /** In the district (near, casting shadows) or in the ring beyond. */
  readonly near: boolean;
  /** One storey, metres: the painted tile is this many storeys tall. */
  readonly storey: number;
}

/** One box of a tower, as the renderer draws it. */
export interface TowerBox extends TowerTier {
  /** `facade` is painted glass and wall; `frame` is plain metal; `glow` lights after dark. */
  readonly kind: 'facade' | 'frame' | 'glow';
  readonly facade: TowerFacade;
  readonly tint: string;
  readonly shift: number;
  readonly storey: number;
  /** Where the painted storeys start counting from, metres up: 0, or a podium's top. */
  readonly floorFrom: number;
}

export class Dice {
  private state: RngState;
  constructor(seed: string) {
    this.state = createRng(seedFromString(seed));
  }
  next(): number {
    const roll = nextRandom(this.state);
    this.state = roll.state;
    return roll.value;
  }
  between(min: number, max: number): number {
    return min + (max - min) * this.next();
  }
  pick<T>(items: readonly T[]): T {
    const item = items[Math.floor(this.next() * items.length) % items.length];
    if (item === undefined) throw new Error('pick from an empty list');
    return item;
  }
  weighted<T>(items: readonly { readonly weight: number; readonly value: T }[]): T {
    const total = items.reduce((sum, item) => sum + item.weight, 0);
    let at = this.next() * total;
    for (const item of items) {
      at -= item.weight;
      if (at <= 0) return item.value;
    }
    const last = items[items.length - 1];
    if (last === undefined) throw new Error('weighted pick from an empty list');
    return last.value;
  }
}

const CROWNS: readonly TowerCrown[] = ['plant', 'mast', 'band', 'fins'];

/** Rounds a height to whole storeys, so a setback lands on a slab. */
function onStorey(height: number, storey: number): number {
  return Math.max(storey, Math.round(height / storey) * storey);
}

/**
 * The stages of one tower over a footprint: a plain shaft, one setback, or
 * a podium, a shaft and a setback crown. Never a plain box from top to
 * bottom on the tall ones, because a silhouette is what reads from a phone.
 */
function tiersOf(
  dice: Dice,
  centre: { readonly x: number; readonly z: number },
  width: number,
  depth: number,
  height: number,
  storey: number,
): TowerTier[] {
  const box = (w: number, d: number, base: number, top: number): TowerTier => ({
    minX: centre.x - w / 2,
    maxX: centre.x + w / 2,
    minZ: centre.z - d / 2,
    maxZ: centre.z + d / 2,
    base,
    top,
  });
  const shape = dice.next();
  if (shape < 0.3 || height < storey * 14) return [box(width, depth, 0, height)];
  if (shape < 0.7) {
    const step = onStorey(height * dice.between(0.62, 0.82), storey);
    const inset = dice.between(0.14, 0.24);
    return [
      box(width, depth, 0, step),
      box(width * (1 - inset * 2), depth * (1 - inset * 2), step, height),
    ];
  }
  const first = onStorey(height * dice.between(0.12, 0.2), storey);
  const second = onStorey(height * dice.between(0.72, 0.86), storey);
  const shaft = dice.between(0.12, 0.18);
  const crown = dice.between(0.3, 0.38);
  return [
    box(width, depth, 0, first),
    box(width * (1 - shaft * 2), depth * (1 - shaft * 2), first, second),
    box(width * (1 - crown * 2), depth * (1 - crown * 2), second, height),
  ];
}

/**
 * Downtown's towers: one out of the core of each block the dice give one,
 * standing `setback` metres behind every street edge of the block. The
 * square's block is left open to the sky.
 */
export function districtTowers(layout: DistrictLayout): readonly CityTower[] {
  if (layout.def.towers === undefined) return [];
  const rule: TowerRule = TOWER_RULES[layout.def.towers];
  const dice = new Dice(`${layout.def.id}:${layout.def.seed}:towers`);
  const towers: CityTower[] = [];
  for (const block of layout.blocks) {
    /* Rolled for every block, built or not, so one block's change moves no other. */
    const wants = dice.next() < rule.share;
    const fillX = dice.between(0.78, 1);
    const fillZ = dice.between(0.78, 1);
    const floors = Math.round(dice.between(rule.minFloors, rule.maxFloors + 0.999) - 0.5);
    const facade = dice.weighted(rule.facades.map((f) => ({ weight: f.weight, value: f.facade })));
    const tint = dice.pick(rule.tints);
    const shift = Math.floor(dice.next() * 8);
    const crown = dice.pick(CROWNS);
    const seedShape = dice.next();
    if (!wants) continue;
    if (layout.square !== null && block.id === layout.square.blockId) continue;
    const coreW = block.width - rule.setback * 2;
    const coreD = block.depth - rule.setback * 2;
    if (Math.min(coreW, coreD) < rule.minSide) continue;
    const width = coreW * fillX;
    const depth = coreD * fillZ;
    const centre = { x: block.x + block.width / 2, z: block.z + block.depth / 2 };
    const height = floors * rule.storey;
    const shape = new Dice(`${block.id}:${seedShape}`);
    towers.push({
      id: `${block.id}-tower`,
      facade,
      tint,
      tiers: tiersOf(shape, centre, width, depth, height, rule.storey),
      crown,
      shift,
      near: true,
      storey: rule.storey,
    });
  }
  return towers;
}

function overlaps(a: Bounds, b: Bounds, pad: number): boolean {
  return (
    a.minX - pad < b.maxX && a.maxX + pad > b.minX && a.minZ - pad < b.maxZ && a.maxZ + pad > b.minZ
  );
}

function distanceOutside(bounds: Bounds, x: number, z: number): number {
  const dx = Math.max(bounds.minX - x, 0, x - bounds.maxX);
  const dz = Math.max(bounds.minZ - z, 0, z - bounds.maxZ);
  return Math.hypot(dx, dz);
}

/**
 * The skyline: towers in a ring past the district's edge, taller the
 * further out, the tallest few landmark-high. Footprints never overlap, so
 * no two towers share a wall and flicker.
 */
export function skylineRing(
  bounds: Bounds,
  seed: string = SKYLINE_TOWERS.seed,
): readonly CityTower[] {
  const ring = SKYLINE_TOWERS;
  const dice = new Dice(seed);
  const towers: CityTower[] = [];
  const taken: Bounds[] = [];
  const families: readonly { weight: number; value: TowerFacade }[] = [
    { weight: 5, value: 'curtain' },
    { weight: 3, value: 'stone' },
    { weight: 3, value: 'residential' },
    { weight: 3, value: 'fins' },
  ];
  const tints = ['#ffffff', '#e8eef2', '#f3ebe0', '#dfe5e8', '#efe3d2'] as const;
  for (let tries = 0; towers.length < ring.count && tries < ring.count * 30; tries += 1) {
    const x = bounds.minX - ring.outer + dice.next() * (bounds.maxX - bounds.minX + ring.outer * 2);
    const z = bounds.minZ - ring.outer + dice.next() * (bounds.maxZ - bounds.minZ + ring.outer * 2);
    const away = distanceOutside(bounds, x, z);
    const width = dice.between(ring.minWidth, ring.maxWidth);
    const depth = width * dice.between(0.7, 1.25);
    const tall = dice.next() < ring.tallShare;
    const reach = (away - ring.inner) / (ring.outer - ring.inner);
    const height = tall
      ? dice.between(ring.maxHeight, ring.tallMax)
      : ring.minHeight +
        (ring.maxHeight - ring.minHeight) * (0.3 + 0.7 * reach) * dice.between(0.45, 1);
    const facade = dice.weighted(families);
    const tint = dice.pick(tints);
    const crown = dice.pick(CROWNS);
    const shift = Math.floor(dice.next() * 8);
    if (away < ring.inner || away > ring.outer) continue;
    const foot: Bounds = {
      minX: x - width / 2,
      maxX: x + width / 2,
      minZ: z - depth / 2,
      maxZ: z + depth / 2,
    };
    if (taken.some((other) => overlaps(foot, other, 6))) continue;
    taken.push(foot);
    towers.push({
      id: `skyline-${towers.length}`,
      facade,
      tint,
      tiers: tiersOf(dice, { x, z }, width, depth, onStorey(height, ring.storey), ring.storey),
      crown,
      shift,
      near: false,
      storey: ring.storey,
    });
  }
  return towers;
}

/**
 * The boxes of a tower: its stages, a coping on each, and its crown. The
 * crown is a plant room, a mast, a lit band or a ring of fins, so the top
 * of every tower is different from the one beside it.
 */
export function towerBoxes(tower: CityTower): readonly TowerBox[] {
  const out: TowerBox[] = [];
  const add = (kind: TowerBox['kind'], tier: TowerTier): void => {
    out.push({
      ...tier,
      kind,
      facade: tower.facade,
      tint: tower.tint,
      shift: tower.shift,
      storey: tower.storey,
      floorFrom: 0,
    });
  };
  for (const tier of tower.tiers) {
    add('facade', tier);
    /* The coping: a thin metal lip where each stage stops. */
    add('frame', {
      minX: tier.minX - 0.25,
      maxX: tier.maxX + 0.25,
      minZ: tier.minZ - 0.25,
      maxZ: tier.maxZ + 0.25,
      base: tier.top,
      top: tier.top + 0.6,
    });
  }
  const top = tower.tiers[tower.tiers.length - 1];
  if (top === undefined) return out;
  const w = top.maxX - top.minX;
  const d = top.maxZ - top.minZ;
  const cx = (top.minX + top.maxX) / 2;
  const cz = (top.minZ + top.maxZ) / 2;
  const roof = top.top + 0.6;
  const centred = (sw: number, sd: number, base: number, height: number): TowerTier => ({
    minX: cx - sw / 2,
    maxX: cx + sw / 2,
    minZ: cz - sd / 2,
    maxZ: cz + sd / 2,
    base,
    top: base + height,
  });
  switch (tower.crown) {
    case 'plant':
      add('frame', centred(w * 0.55, d * 0.5, roof, 4.2));
      add('frame', centred(w * 0.2, d * 0.2, roof + 4.2, 2.4));
      break;
    case 'mast':
      add('frame', centred(w * 0.4, d * 0.4, roof, 3.6));
      add('frame', centred(0.7, 0.7, roof + 3.6, Math.min(40, Math.max(14, top.top * 0.16))));
      add('glow', centred(0.9, 0.9, roof + 3.6 + Math.min(40, Math.max(14, top.top * 0.16)), 0.9));
      break;
    case 'band':
      /* A lit band under the coping: the crown the founder's corner frames carry. */
      add('glow', {
        minX: top.minX - 0.08,
        maxX: top.maxX + 0.08,
        minZ: top.minZ - 0.08,
        maxZ: top.maxZ + 0.08,
        base: top.top - 1.6,
        top: top.top - 0.5,
      });
      add('frame', centred(w * 0.6, d * 0.6, roof, 3.2));
      break;
    case 'fins': {
      /* A parapet of fins rising past the roof, open to the sky. */
      const fin = 0.5;
      const high = 5.5;
      add('frame', { ...centred(w, fin, roof, high), minZ: top.minZ, maxZ: top.minZ + fin });
      add('frame', { ...centred(w, fin, roof, high), minZ: top.maxZ - fin, maxZ: top.maxZ });
      add('frame', { ...centred(fin, d, roof, high), minX: top.minX, maxX: top.minX + fin });
      add('frame', { ...centred(fin, d, roof, high), minX: top.maxX - fin, maxX: top.maxX });
      break;
    }
  }
  return out;
}

/** Where a raccoon may not walk: the ground stage of each tower. */
export function towerObstacles(towers: readonly CityTower[]): readonly Bounds[] {
  return towers
    .filter((tower) => tower.near)
    .flatMap((tower) => {
      const ground = tower.tiers[0];
      return ground === undefined
        ? []
        : [{ minX: ground.minX, maxX: ground.maxX, minZ: ground.minZ, maxZ: ground.maxZ }];
    });
}

/** The painted tile's size for a facade family, metres across and up. */
export function facadeTile(facade: TowerFacade, storey: number): { width: number; height: number } {
  const def = TOWER_FACADES[facade];
  return { width: def.bay * def.bays, height: storey * def.storeys };
}
