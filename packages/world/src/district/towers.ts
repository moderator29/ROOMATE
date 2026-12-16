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
  DOWNTOWN_TOWERS,
  SKYLINE_TOWERS,
  TOWER_NIGHT,
  TOWER_RULES,
  TOWER_FACADES,
  type TowerCrown,
  type TowerFacade,
  type TowerRule,
} from '@roomate/content';
import { createRng, nextRandom, seedFromString, type RngState } from '@roomate/sim';
import { grown } from './outline.js';
import type { Bounds, DistrictLayout } from './types.js';

/** One stage of a tower: an upright box, district metres. */
export interface TowerTier {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly base: number;
  readonly top: number;
  /** Metres cut off each corner of the plan; absent or 0 for square corners. */
  readonly chamfer?: number;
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
  /**
   * `facade` is painted glass and wall; `frame` is plain metal; `glow` lights
   * after dark; `garden` is a planted roof.
   */
  readonly kind: 'facade' | 'frame' | 'glow' | 'garden';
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
  cut: number,
): TowerTier[] {
  /* `cut` is a share of each stage's narrow side, so the chamfer steps in with the setbacks. */
  const box = (w: number, d: number, base: number, top: number, ox = 0, oz = 0): TowerTier => ({
    minX: centre.x + ox - w / 2,
    maxX: centre.x + ox + w / 2,
    minZ: centre.z + oz - d / 2,
    maxZ: centre.z + oz + d / 2,
    base,
    top,
    chamfer: Math.min(w, d) * cut,
  });
  const shape = dice.next();
  /* One in ten a plain shaft (a quarter until 16 December: the skyline read as one box repeated). */
  if (shape < 0.1 || height < storey * 14) return [box(width, depth, 0, height)];
  if (shape < 0.6) {
    const step = onStorey(height * dice.between(0.62, 0.82), storey);
    const inset = dice.between(0.14, 0.24);
    /* The upper shaft slides toward one corner, so the setback is a different
       ledge on every face and the silhouette is not a stacked pair of boxes. */
    const ox = dice.between(-0.8, 0.8) * inset * width;
    const oz = dice.between(-0.8, 0.8) * inset * depth;
    return [
      box(width, depth, 0, step),
      box(width * (1 - inset * 2), depth * (1 - inset * 2), step, height, ox, oz),
    ];
  }
  if (shape < 0.76) {
    /* Tapered: a podium, then a shaft that narrows a little at every few floors. */
    const podium = onStorey(height * dice.between(0.1, 0.16), storey);
    const steps = 4;
    const narrow = dice.between(0.05, 0.08);
    const tiers = [box(width, depth, 0, podium)];
    for (let i = 0; i < steps; i += 1) {
      const from = i === 0 ? podium : onStorey(podium + ((height - podium) * i) / steps, storey);
      const to =
        i === steps - 1 ? height : onStorey(podium + ((height - podium) * (i + 1)) / steps, storey);
      const k = 1 - narrow * (i + 1);
      if (to > from) tiers.push(box(width * k, depth * k, from, to));
    }
    return tiers;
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
    const crown = dice.weighted(rule.crowns.map((c) => ({ weight: c.weight, value: c.crown })));
    const cut =
      dice.next() < rule.chamfer.share ? dice.between(rule.chamfer.min, rule.chamfer.max) : 0;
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
      tiers: tiersOf(shape, centre, width, depth, height, rule.storey, cut),
      crown,
      shift,
      near: true,
      storey: rule.storey,
    });
  }
  return heroed(towers, rule);
}

/**
 * The tallest tower of the district becomes its hero (ref 08): the hero
 * family, one clean chamfered shaft to the top, a lit lantern for a crown.
 */
function heroed(towers: readonly CityTower[], rule: TowerRule): readonly CityTower[] {
  const tallest = towers.reduce<CityTower | null>((best, tower) => {
    const top = tower.tiers[tower.tiers.length - 1]?.top ?? 0;
    const bestTop = best?.tiers[best.tiers.length - 1]?.top ?? -1;
    return top > bestTop ? tower : best;
  }, null);
  if (tallest === null) return towers;
  const ground = tallest.tiers[0];
  const top = tallest.tiers[tallest.tiers.length - 1];
  if (ground === undefined || top === undefined) return towers;
  const side = Math.min(ground.maxX - ground.minX, ground.maxZ - ground.minZ);
  const hero: CityTower = {
    ...tallest,
    facade: rule.hero,
    crown: 'lantern',
    tiers: [{ ...ground, top: top.top, chamfer: side * rule.chamfer.max }],
  };
  return towers.map((tower) => (tower === tallest ? hero : tower));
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
/**
 * The roads that carry a district's streets on past its edge, as footprints
 * (street width, from the edge out `metres`): the skyline keeps off them,
 * so a street seen to its end runs away between towers instead of into one.
 */
export function streetRunOuts(layout: DistrictLayout, metres: number): readonly Bounds[] {
  const { minX, maxX, minZ, maxZ } = layout.bounds;
  const out: Bounds[] = [];
  for (const street of layout.streets) {
    const half = street.width / 2;
    if (street.axis === 'z') {
      const x = street.from.x;
      out.push({ minX: x - half, maxX: x + half, minZ: minZ - metres, maxZ: minZ });
      out.push({ minX: x - half, maxX: x + half, minZ: maxZ, maxZ: maxZ + metres });
    } else {
      const z = street.from.z;
      out.push({ minX: minX - metres, maxX: minX, minZ: z - half, maxZ: z + half });
      out.push({ minX: maxX, maxX: maxX + metres, minZ: z - half, maxZ: z + half });
    }
  }
  return out;
}

export function skylineRing(
  bounds: Bounds,
  seed: string = SKYLINE_TOWERS.seed,
  keepClear: readonly Bounds[] = [],
): readonly CityTower[] {
  const ring = SKYLINE_TOWERS;
  const dice = new Dice(seed);
  const towers: CityTower[] = [];
  const taken: Bounds[] = [];
  const families: readonly { weight: number; value: TowerFacade }[] = ring.facades.map((f) => ({
    weight: f.weight,
    value: f.facade,
  }));
  const crowns = DOWNTOWN_TOWERS.crowns.map((c) => ({ weight: c.weight, value: c.crown }));
  const corner = DOWNTOWN_TOWERS.chamfer;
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
    const crown = dice.weighted(crowns);
    const shift = Math.floor(dice.next() * 8);
    const cut = dice.next() < corner.share ? dice.between(corner.min, corner.max) : 0;
    if (away < ring.inner || away > ring.outer) continue;
    const foot: Bounds = {
      minX: x - width / 2,
      maxX: x + width / 2,
      minZ: z - depth / 2,
      maxZ: z + depth / 2,
    };
    if (taken.some((other) => overlaps(foot, other, 6))) continue;
    if (keepClear.some((road) => overlaps(foot, road, 4))) continue;
    taken.push(foot);
    towers.push({
      id: `skyline-${towers.length}`,
      facade,
      tint,
      tiers:
        facade === 'diagrid'
          ? tiersOf(dice, { x, z }, width, width, onStorey(height, ring.storey), ring.storey, 0)
              .slice(0, 1)
              .map((tier) => ({ ...tier, top: onStorey(height, ring.storey) }))
          : tiersOf(dice, { x, z }, width, depth, onStorey(height, ring.storey), ring.storey, cut),
      crown,
      shift,
      near: false,
      storey: ring.storey,
    });
  }
  return towers;
}

/**
 * The boxes of a tower: a lit lobby at the pavement for the near ones, its
 * stages, a coping on each, a garden on a podium roof, and its crown. The
 * crowns are a spire, a lit lantern, art-deco steps, a lit band, a parapet
 * of fins, a plant room or a mast, so no two neighbours finish the same.
 */
export function towerBoxes(tower: CityTower): readonly TowerBox[] {
  const out: TowerBox[] = [];
  const add = (
    kind: TowerBox['kind'],
    tier: TowerTier,
    extra: Partial<Pick<TowerBox, 'facade' | 'storey' | 'floorFrom'>> = {},
  ): void => {
    out.push({
      ...tier,
      kind,
      facade: tower.facade,
      tint: tower.tint,
      shift: tower.shift,
      storey: tower.storey,
      floorFrom: 0,
      ...extra,
    });
  };
  const lobby = tower.near ? DOWNTOWN_TOWERS.lobby : 0;
  tower.tiers.forEach((tier, index) => {
    if (index === 0 && lobby > 0 && tier.top <= lobby + tower.storey) {
      /* A podium too short to stand floors on: all of it is the lit lobby. */
      add('facade', tier, { facade: 'shopfront', storey: tier.top });
    } else if (index === 0 && lobby > 0) {
      /* A double-height lobby, lit day and night, under the first slab. */
      add('facade', { ...tier, top: lobby }, { facade: 'shopfront', storey: lobby });
      add('frame', { ...grown(tier, 0.35), base: lobby, top: lobby + 0.7 });
      add('facade', { ...tier, base: lobby }, { floorFrom: lobby });
    } else {
      add('facade', tier);
    }
    /* The coping: a thin metal lip where each stage stops. */
    add('frame', { ...grown(tier, 0.25), base: tier.top, top: tier.top + 0.6 });
    const next = tower.tiers[index + 1];
    if (next !== undefined && tier.maxX - tier.minX - (next.maxX - next.minX) > 5) {
      /* A podium roof is planted: a garden round the foot of the shaft. */
      add('garden', { ...grown(tier, -0.9), base: tier.top + 0.6, top: tier.top + 1.2 });
    }
  });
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
    chamfer: (top.chamfer ?? 0) * (Math.min(sw, sd) / Math.max(1, Math.min(w, d))),
  });
  const band = (tier: TowerTier, low: number, high: number): void =>
    add('glow', { ...grown(tier, 0.08), base: low, top: high });
  switch (tower.crown) {
    case 'plant':
      add('frame', centred(w * 0.55, d * 0.5, roof, 4.2));
      add('frame', centred(w * 0.2, d * 0.2, roof + 4.2, 2.4));
      break;
    case 'mast': {
      const mast = Math.min(40, Math.max(14, top.top * 0.16));
      add('frame', centred(w * 0.4, d * 0.4, roof, 3.6));
      add('frame', centred(0.7, 0.7, roof + 3.6, mast));
      add('glow', centred(0.9, 0.9, roof + 3.6 + mast, 0.9));
      break;
    }
    case 'band':
      /* A lit band under the coping: the crown the founder's corner frames carry. */
      band(top, top.top - 1.6, top.top - 0.5);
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
    case 'spire': {
      /* Two glass steps, each lit at the top, and a needle with a light on it (ref 12). */
      const step = tower.storey * 3;
      const first = centred(w * 0.72, d * 0.72, roof, step);
      const second = centred(w * 0.46, d * 0.46, roof + step + 0.5, step);
      add('facade', first);
      band(first, first.top - 0.9, first.top - 0.2);
      add('frame', { ...grown(first, 0.2), base: first.top, top: first.top + 0.5 });
      add('facade', second);
      band(second, second.top - 0.9, second.top - 0.2);
      add('frame', { ...grown(second, 0.2), base: second.top, top: second.top + 0.5 });
      const needle = Math.min(48, Math.max(18, top.top * 0.22));
      add('frame', centred(1.1, 1.1, second.top + 0.5, needle));
      add('glow', centred(0.8, 0.8, second.top + 0.5 + needle, 1.2));
      break;
    }
    case 'lantern': {
      /* A glass lantern over the roof, lit from inside: the tower's lit top (ref 08). */
      const lantern = centred(w * 0.86, d * 0.86, roof, tower.storey * 2.4);
      add('facade', lantern);
      band(lantern, lantern.base + 0.3, lantern.top - 0.3);
      add('frame', { ...grown(lantern, 0.3), base: lantern.top, top: lantern.top + 0.8 });
      break;
    }
    case 'stepped': {
      /* Art-deco steps in stone, a lit band under each (ref 12's ornate tops). */
      let at = roof;
      for (const [share, high] of [
        [0.8, 4.2],
        [0.6, 4.2],
        [0.38, 6],
      ] as const) {
        const stage = centred(w * share, d * share, at, high);
        add('frame', stage);
        band(stage, stage.top - 1, stage.top - 0.35);
        at = stage.top;
      }
      add('frame', centred(0.6, 0.6, at, 9));
      break;
    }
  }
  /* Aviation lights on the roof corners of a tall tower whose crown has no lit tip of its own. */
  const beacon = TOWER_NIGHT.beacon;
  if (top.top >= beacon.fromHeight && tower.crown !== 'mast' && tower.crown !== 'spire') {
    const ox = w / 2 - beacon.inset;
    const oz = d / 2 - beacon.inset;
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const) {
      const x = cx + sx * ox;
      const z = cz + sz * oz;
      const half = beacon.size / 2;
      add('glow', {
        minX: x - half,
        maxX: x + half,
        minZ: z - half,
        maxZ: z + half,
        base: roof,
        top: roof + beacon.size,
      });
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
