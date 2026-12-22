/**
 * Market Row's buildings, rebuilt with the district kit.
 *
 * The Row's first buildings were boxes: a wall colour, a slab for an
 * awning, a painted rectangle for a shop. The ones named here are taken out
 * of the box kit and the painted street wall and built by
 * `kitBuilding.ts` instead, on the same footprints, with the same doors,
 * so nothing a player walks into or the map measures to has moved.
 *
 * The list grows outward from the front door of Number 14: the first thirty
 * metres a player sees, then the parade, then the rest of the district.
 */

import {
  KIT_SHOP_NAMES,
  MARKET_ROW_KIT,
  type DistrictKit,
  type KitBuildingStyle,
} from '@roomate/content';
import type { BuildingRecord, DistrictLayout } from '@roomate/world';
import { hash2 } from '../districts/noise.ts';
import { streetCounters } from '../venue/stands.ts';
import type { KitPlot } from './kitBuilding.ts';
import type { KitCounterSpot } from './kitCounter.ts';
import { DISPLAYS, type SignBoard } from './kitTextures.ts';

/** The buildings the kit draws, by the generator's own ids. */
export const MARKET_ROW_REBUILT: ReadonlySet<string> = new Set([
  'b-block-1-1-s0-l0',
  'second-thread',
  'late-shelf',
  'number-14',
]);

/** What each named shop shows behind its glass. */
const SHOP_DISPLAY: Readonly<Record<string, number>> = {
  'second-thread': DISPLAYS.clothes,
  'late-shelf': DISPLAYS.grocer,
};

function styleNamed(kit: DistrictKit, id: string): KitBuildingStyle {
  const style = kit.styles.find((candidate) => candidate.id === id) ?? kit.styles[0];
  if (style === undefined) throw new Error(`District kit ${kit.id} has no building styles.`);
  return style;
}

/** A number from a building's id, the same on every device. */
function seedOf(id: string): number {
  let h = 7;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 9973;
  return h;
}

export interface MarketRowKitPlan {
  readonly plots: readonly KitPlot[];
  readonly signs: readonly SignBoard[];
  readonly counters: readonly KitCounterSpot[];
  /** The places whose pavement counter the kit draws, so nothing else does. */
  readonly counterPlaces: ReadonlySet<string>;
}

function touches(a: BuildingRecord, b: BuildingRecord): boolean {
  return (
    Math.abs(a.x - b.x) < (a.width + b.width) / 2 + 0.4 &&
    Math.abs(a.z - b.z) < (a.depth + b.depth) / 2 + 0.4
  );
}

export function marketRowKitPlan(layout: DistrictLayout): MarketRowKitPlan {
  const kit = MARKET_ROW_KIT;
  const names = KIT_SHOP_NAMES[kit.id] ?? [];
  const signs: SignBoard[] = [];
  const plots: KitPlot[] = [];
  const boards = kit.signage.boards;
  let spare = 0;
  for (const building of layout.buildings) {
    if (!MARKET_ROW_REBUILT.has(building.id)) continue;
    const seed = seedOf(building.id);
    /* The front looks from the middle of the footprint toward its own door. */
    const ex = building.entrance.x - building.x;
    const ez = building.entrance.z - building.z;
    const alongX = Math.abs(ex) / building.width > Math.abs(ez) / building.depth;
    const out = alongX ? (ex > 0 ? Math.PI / 2 : -Math.PI / 2) : ez > 0 ? 0 : Math.PI;
    const width = alongX ? building.depth : building.width;
    const depth = alongX ? building.width : building.depth;
    const cos = Math.cos(out);
    const sin = Math.sin(out);
    const doorX = ex * cos - ez * sin;
    const home = building.archetype === 'tenement';
    const style = home
      ? styleNamed(kit, 'red-brick-walk-up')
      : styleNamed(kit, hash2(seed, 3.3) > 0.5 ? 'painted-render' : 'buff-brick-walk-up');
    const board = boards[seed % Math.max(1, boards.length)] ?? {
      ground: '#22413b',
      ink: '#f1e3c4',
    };
    const slot = signs.length;
    const name = building.name ?? names[spare++ % Math.max(1, names.length)] ?? kit.name;
    signs.push({ name, ground: board.ground, ink: board.ink, style: kit.signage.style });
    /* A side is seen where no neighbour stands against it. */
    const side = (lx: number, lz: number): boolean => {
      const px = building.x + lx * cos + lz * sin;
      const pz = building.z - lx * sin + lz * cos;
      return !layout.buildings.some(
        (other) =>
          other.id !== building.id &&
          touches(building, other) &&
          Math.abs(px - other.x) < other.width / 2 + 0.3 &&
          Math.abs(pz - other.z) < other.depth / 2 + 0.3,
      );
    };
    plots.push({
      id: building.id,
      x: building.x,
      z: building.z,
      width,
      depth,
      out,
      storeys: building.floors,
      style,
      seed,
      shop: home
        ? null
        : {
            name,
            signSlot: slot,
            display: SHOP_DISPLAY[building.id] ?? seed % 4,
            ground: board.ground,
            ink: board.ink,
          },
      doorX,
      ...(home ? { plate: { signSlot: slot } } : {}),
      flanks: {
        left: side(-width / 2 - 0.6, 0),
        right: side(width / 2 + 0.6, 0),
        back: side(0, -depth / 2 - 0.6),
      },
    });
  }
  const rebuiltPlaces = new Map<string, KitPlot>();
  for (const building of layout.buildings) {
    const plot = plots.find((candidate) => candidate.id === building.id);
    if (plot !== undefined && building.place !== null) rebuiltPlaces.set(building.place, plot);
  }
  const counters: KitCounterSpot[] = [];
  const counterPlaces = new Set<string>();
  for (const counter of streetCounters(layout)) {
    const plot = rebuiltPlaces.get(counter.venue.place);
    if (plot === undefined || counter.venue.kind === 'market') continue;
    counterPlaces.add(counter.venue.place);
    counters.push({
      x: counter.x,
      z: counter.z,
      facing: counter.facing,
      width: 2.6,
      paint: plot.shop?.ground ?? '#22413b',
    });
  }
  return { plots, signs, counters, counterPlaces };
}
