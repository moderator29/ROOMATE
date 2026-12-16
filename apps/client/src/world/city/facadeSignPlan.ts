/**
 * Where the signs above the shops go: a blade standing off the wall at one
 * end of each shop, and the upstairs trades across the floors over it
 * (`FACADE_SIGNS` in content, the founder's 16 December street recordings).
 *
 * Pure and seeded by building id, so every device hangs the same street
 * and a test can read every sign. The fascia over the door keeps its brand
 * (`signPlan.ts`); these carry plain trades and level numbers.
 */

import { FACADE_SIGNS, FACADE_TRADES, STREET_WALL } from '@roomate/content';
import type { Fascia } from '@roomate/world';

/** Which atlas cell a face shows. */
export type FacadeSignCell =
  | { readonly kind: 'blade'; readonly trade: number }
  | { readonly kind: 'awning'; readonly style: number }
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

  next(id: string, salt: number): number {
    let trade = tradeOf(id, salt);
    for (let i = 0; i < FACADE_TRADES.length && this.recent.includes(trade); i += 1) {
      trade = (trade + 7) % FACADE_TRADES.length;
    }
    this.recent.push(trade);
    if (this.recent.length > RECENT) this.recent.shift();
    return trade;
  }
}

/** How many signs back a trade may not repeat. */
const RECENT = 9;

/** The levels upstairs signs are numbered from: the podium is level 1. */
const FIRST_UPSTAIRS_LEVEL = 2;

function roll(id: string, salt: number): number {
  let h = 2_166_136_261 ^ salt;
  for (let i = 0; i < id.length; i += 1) h = Math.imul(h ^ id.charCodeAt(i), 16_777_619);
  return ((h >>> 0) % 10_000) / 10_000;
}

function tradeOf(id: string, salt: number): number {
  return Math.floor(roll(id, salt) * FACADE_TRADES.length) % FACADE_TRADES.length;
}

/** The blades, upstairs trades and awnings over every redrawn shop on a street wall. */
export function facadeSigns(fascias: readonly Fascia[]): readonly FacadeSign[] {
  const out: FacadeSign[] = [];
  const blade = FACADE_SIGNS.blade;
  const up = FACADE_SIGNS.upstairs;
  const awning = FACADE_SIGNS.awning;
  const walk = new TradeWalk();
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
    if (roll(id, 7) < blade.share) {
      const ends = front >= blade.pairFrom ? [side, -side] : [side];
      ends.forEach((end, n) => {
        const tall = blade.minTall + roll(id, 11 + n) * (blade.maxTall - blade.minTall);
        const u = end * (front / 2 - blade.inset);
        const y = STREET_WALL.podium + blade.lift + tall / 2;
        out.push({
          buildingId: id,
          cell: { kind: 'blade', trade: walk.next(id, 5 + n * 31) },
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
    /* An awning over part of the shop glass, striped or plain. */
    if (roll(id, 23) < awning.share) {
      const width = Math.min(awning.widest, front * 0.5);
      const u = -side * front * 0.18;
      out.push({
        buildingId: id,
        cell: { kind: 'awning', style: Math.floor(roll(id, 29) * awning.styles) % awning.styles },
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
