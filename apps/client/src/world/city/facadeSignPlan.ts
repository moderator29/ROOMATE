/**
 * Where the signs above the shops go: a blade standing off the wall at one
 * end of each shop, and the upstairs trades across the floors over it
 * (`FACADE_SIGNS` in content, the founder's 16 December street recordings).
 *
 * Pure and seeded by building id, so every device hangs the same street
 * and a test can read every sign. The fascia over the door keeps its brand
 * (`signPlan.ts`); these carry plain trades and level numbers.
 */

import {
  DINING_FRONTAGE,
  FACADE_SIGNS,
  FACADE_TRADES,
  SHOP_BRANDS,
  STREET_WALL,
} from '@roomate/content';
import type { Fascia } from '@roomate/world';

/** Which atlas cell a face shows. */
export type FacadeSignCell =
  | { readonly kind: 'blade'; readonly trade: number }
  /** The shop's own brand (`SHOP_BRANDS`): its fascia, its blade, its awning. */
  | { readonly kind: 'brand'; readonly part: 'fascia' | 'blade' | 'awning'; readonly brand: number }
  | { readonly kind: 'upstairs'; readonly trade: number; readonly level: number };

export interface FacadeSign {
  readonly buildingId: string;
  readonly cell: FacadeSignCell;
  /** Centre of the panel, district metres. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Which way the printed face looks, radians about Y; 0 faces +Z. */
  readonly rotationY: number;
  readonly width: number;
  readonly height: number;
  readonly thick: number;
  /** A blade is read from both sides and hangs on two arms from the wall. */
  readonly twoSided: boolean;
  /**
   * An awning: `width` along the wall, `thick` how far it reaches out,
   * `height` how far it drops from wall to front edge; `y` is its top at
   * the wall.
   */
  readonly awning: boolean;
}

/**
 * Hands out trades along a street so no trade repeats within the last few
 * signs hung: two pharmacies side by side read as a stamp, not a street.
 */
class TradeWalk {
  private readonly recent: number[] = [];

  constructor(
    private readonly count: number,
    private readonly window: number,
  ) {}

  next(id: string, salt: number): number {
    let pick = Math.floor(roll(id, salt) * this.count) % this.count;
    for (let i = 0; i < this.count && this.recent.includes(pick); i += 1) {
      pick = (pick + 7) % this.count;
    }
    this.recent.push(pick);
    if (this.recent.length > this.window) this.recent.shift();
    return pick;
  }
}

/** How many shops back a brand may not repeat. */
const BRAND_RECENT = 14;

/** How many signs back a trade may not repeat. */
const RECENT = 9;

/** The levels upstairs signs are numbered from: the podium is level 1. */
const FIRST_UPSTAIRS_LEVEL = 2;

function roll(id: string, salt: number): number {
  let h = 2_166_136_261 ^ salt;
  for (let i = 0; i < id.length; i += 1) h = Math.imul(h ^ id.charCodeAt(i), 16_777_619);
  return ((h >>> 0) % 10_000) / 10_000;
}

/** Whether a street brand (`SHOP_BRANDS` index) serves food at tables. */
export function servesFood(brand: number): boolean {
  const trade = SHOP_BRANDS[brand]?.trade;
  return trade !== undefined && (DINING_FRONTAGE.trades as readonly string[]).includes(trade);
}

/** The buildings whose own brand serves food: they put out a terrace. */
export function diningFronts(signs: readonly FacadeSign[]): ReadonlySet<string> {
  const out = new Set<string>();
  for (const sign of signs)
    if (sign.cell.kind === 'brand' && sign.cell.part === 'fascia' && servesFood(sign.cell.brand))
      out.add(sign.buildingId);
  return out;
}

/** The blades, upstairs trades and awnings over every redrawn shop on a street wall. */
export function facadeSigns(fascias: readonly Fascia[]): readonly FacadeSign[] {
  const out: FacadeSign[] = [];
  const blade = FACADE_SIGNS.blade;
  const up = FACADE_SIGNS.upstairs;
  const awning = FACADE_SIGNS.awning;
  const walk = new TradeWalk(FACADE_TRADES.length, RECENT);
  const brands = new TradeWalk(SHOP_BRANDS.length, BRAND_RECENT);
  for (const fascia of fascias) {
    const id = fascia.buildingId;
    /* The fascia spans 0.7 of the front (`streetWall`). */
    const front = fascia.span / 0.7;
    const cos = Math.cos(fascia.rotationY);
    const sin = Math.sin(fascia.rotationY);
    /* Along the wall, and out from it, as `CitySigns` lays its quads. */
    const at = (u: number, out: number, y: number): { x: number; y: number; z: number } => ({
      x: fascia.x + u * cos + out * sin,
      y,
      z: fascia.z - u * sin + out * cos,
    });
    const side = roll(id, 3) < 0.5 ? -1 : 1;
    const brand = brands.next(id, 41);
    /* The shop's own name over its glass. */
    const fasciaWide = Math.min(fascia.span, FACADE_SIGNS.fascia.widest);
    out.push({
      buildingId: id,
      cell: { kind: 'brand', part: 'fascia', brand },
      ...at(0, FACADE_SIGNS.fascia.proud, fascia.y),
      rotationY: fascia.rotationY,
      width: fasciaWide,
      height: Math.min(FACADE_SIGNS.fascia.tallest, fasciaWide / 5.3),
      thick: 0.12,
      twoSided: false,
      awning: false,
    });
    if (roll(id, 7) < blade.share) {
      const ends = front >= blade.pairFrom ? [side, -side] : [side];
      ends.forEach((end, n) => {
        const tall = blade.minTall + roll(id, 11 + n) * (blade.maxTall - blade.minTall);
        const u = end * (front / 2 - blade.inset);
        const y = STREET_WALL.podium + blade.lift + tall / 2;
        out.push({
          buildingId: id,
          /* The near blade is the shop's own; a far one, an upstairs trade's. */
          cell:
            n === 0
              ? { kind: 'brand', part: 'blade', brand }
              : { kind: 'blade', trade: walk.next(id, 5 + n * 31) },
          ...at(u, blade.gap + blade.reach / 2, y),
          /* Face across the street's length, so it reads from up and down the pavement. */
          rotationY: fascia.rotationY + Math.PI / 2,
          width: blade.reach,
          height: tall,
          thick: blade.thick,
          twoSided: true,
          awning: false,
        });
      });
    }
    const floors = [
      { share: up.first, level: FIRST_UPSTAIRS_LEVEL, salt: 13 },
      { share: up.second, level: FIRST_UPSTAIRS_LEVEL + 1, salt: 17 },
    ];
    for (const floor of floors) {
      if (roll(id, floor.salt) >= floor.share) continue;
      const width = Math.min(up.wide, front * 0.42);
      const height = Math.min(up.tall, width / 4);
      const slab = STREET_WALL.podium + (floor.level - FIRST_UPSTAIRS_LEVEL) * STREET_WALL.storey;
      /* Away from the blade and staggered floor to floor; a wide front lets two trades share a floor. */
      const spots =
        front >= up.pairFrom
          ? [-side * front * 0.2, side * front * 0.12]
          : [-side * front * (floor.level === FIRST_UPSTAIRS_LEVEL ? 0.16 : 0.02)];
      spots.forEach((u, n) => {
        const small = n > 0 ? 0.78 : 1;
        out.push({
          buildingId: id,
          cell: {
            kind: 'upstairs',
            trade: walk.next(id, floor.salt + 1 + n * 37),
            level: floor.level,
          },
          ...at(u, up.proud, slab + up.lift + (n > 0 ? 0.35 : 0)),
          rotationY: fascia.rotationY,
          width: width * small,
          height: height * small,
          thick: 0.06,
          twoSided: false,
          awning: false,
        });
      });
    }
    /*
     * An awning over part of the shop glass, striped or plain. A place that
     * serves food runs its awning across the front and out over its terrace
     * (`DINING_FRONTAGE`, `frontage/plan.ts`).
     */
    if (servesFood(brand)) {
      const d = DINING_FRONTAGE;
      out.push({
        buildingId: id,
        cell: { kind: 'brand', part: 'awning', brand },
        ...at(0, 0, awning.top),
        rotationY: fascia.rotationY,
        width: Math.min(awning.widest, front * d.awningShare),
        height: d.awningDrop,
        thick: d.awningReach,
        twoSided: false,
        awning: true,
      });
    } else if (roll(id, 23) < awning.share) {
      const width = Math.min(awning.widest, front * 0.5);
      const u = -side * front * 0.18;
      out.push({
        buildingId: id,
        cell: { kind: 'brand', part: 'awning', brand },
        ...at(u, 0, awning.top),
        rotationY: fascia.rotationY,
        width,
        height: awning.drop,
        thick: awning.reach,
        twoSided: false,
        awning: true,
      });
    }
  }
  return out;
}
