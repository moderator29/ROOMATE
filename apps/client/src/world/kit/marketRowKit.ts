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
  venueAt,
  type DistrictKit,
  type KitBuildingStyle,
} from '@roomate/content';
import type { BuildingRecord, DistrictLayout } from '@roomate/world';
import { hash2 } from '../districts/noise.ts';
import { streetCounters } from '../venue/stands.ts';
import type { KitPlot } from './kitBuilding.ts';
import { KIT_COUNTER, type KitCounterSpot } from './kitCounter.ts';
import { BANNER_SLOTS, DISPLAYS, type Banner, type SignBoard } from './kitTextures.ts';

/** The buildings the kit draws, by the generator's own ids. */
export const MARKET_ROW_REBUILT: ReadonlySet<string> = new Set([
  'b-block-1-1-s0-l0',
  'second-thread',
  'late-shelf',
  'number-14',
  /* Across the road, where the painted street wall stood. */
  'b-block-1-2-s2-l1',
  'b-block-1-2-s2-l2',
  'b-block-1-2-s2-l3',
]);

/**
 * The generator's shops were single-storey sheds beside a six-storey block, a
 * gap in the street with sky over it. A high street has flats over its shops:
 * two or three storeys in all, so the parade closes the view.
 */
const FLATS_OVER_SHOPS = 2;

/** What each place sells, and so what stands behind its glass. */
const SHOP_DISPLAY: Readonly<Record<string, number>> = {
  'second-thread': DISPLAYS.clothes,
  'late-shelf': DISPLAYS.grocer,
};
const TRADE_OF: Readonly<Record<string, number>> = {
  'Penny Loaf': DISPLAYS.cafe,
  'Thimble and Twine': DISPLAYS.clothes,
  'The Copper Kettle': DISPLAYS.cafe,
  'Half Moon Books': DISPLAYS.books,
  'The Button Jar': DISPLAYS.clothes,
  'Fig and Flour': DISPLAYS.grocer,
  'Odd Sock Laundry': DISPLAYS.clothes,
  Marigold: DISPLAYS.grocer,
  'Paper Lantern': DISPLAYS.books,
  'Tin Whistle Records': DISPLAYS.books,
  'Brine and Rye': DISPLAYS.grocer,
  'Little Anchor': DISPLAYS.books,
};

/** The line on a shop's awning, by what it sells. One board each on the sign sheet. */
const SLOGANS: Readonly<Record<number, string>> = {
  [DISPLAYS.clothes]: 'Worn once, loved twice',
  [DISPLAYS.grocer]: 'Fruit, only slightly dropped',
  [DISPLAYS.cafe]: 'Strong coffee, weak chairs',
  [DISPLAYS.books]: 'Read it before you chew it',
};
/** The same line cut to be read down a banner, from along the street. */
const BANNER_WORDS: Readonly<Record<number, readonly string[]>> = {
  [DISPLAYS.clothes]: ['WORN', 'ONCE', 'LOVED', 'TWICE'],
  [DISPLAYS.grocer]: ['FRUIT', 'ONLY', 'SLIGHTLY', 'DROPPED'],
  [DISPLAYS.cafe]: ['STRONG', 'COFFEE', 'WEAK', 'CHAIRS'],
  [DISPLAYS.books]: ['READ IT', 'BEFORE', 'YOU', 'CHEW IT'],
};
const SLOGAN_BOARD = { ground: '#efe6d2', ink: '#4a2c22' } as const;

/** The front each building wears, chosen by eye so no two neighbours match. */
const STYLE_OF: Readonly<Record<string, string>> = {
  'b-block-1-1-s0-l0': 'painted-render',
  'second-thread': 'red-brick-walk-up',
  'late-shelf': 'buff-brick-walk-up',
  'number-14': 'red-brick-walk-up',
  'b-block-1-2-s2-l1': 'buff-brick-walk-up',
  'b-block-1-2-s2-l2': 'painted-render',
  'b-block-1-2-s2-l3': 'red-brick-walk-up',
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
  readonly banners: readonly Banner[];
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
  const banners: Banner[] = [];
  const boards = kit.signage.boards;
  const slogans = new Map<number, number>();
  const sloganSlot = (display: number): number | undefined => {
    const line = SLOGANS[display];
    if (line === undefined) return undefined;
    const held = slogans.get(display);
    if (held !== undefined) return held;
    signs.push({ name: line, ...SLOGAN_BOARD, style: 'letters' });
    slogans.set(display, signs.length - 1);
    return signs.length - 1;
  };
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
    const style = styleNamed(
      kit,
      STYLE_OF[building.id] ??
        (home
          ? 'red-brick-walk-up'
          : hash2(seed, 3.3) > 0.5
            ? 'painted-render'
            : 'buff-brick-walk-up'),
    );
    const board = boards[seed % Math.max(1, boards.length)] ?? {
      ground: '#22413b',
      ink: '#f1e3c4',
    };
    const slot = signs.length;
    const name = building.name ?? names[spare++ % Math.max(1, names.length)] ?? kit.name;
    signs.push({ name, ground: board.ground, ink: board.ink, style: kit.signage.style });
    const display = SHOP_DISPLAY[building.id] ?? TRADE_OF[name] ?? seed % 4;
    const slogan = home ? undefined : sloganSlot(display);
    const words = home ? undefined : BANNER_WORDS[display];
    const bannerSlot = words === undefined ? -1 : banners.length;
    if (words !== undefined) banners.push({ words, ground: board.ground, ink: board.ink });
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
      storeys: home ? building.floors : Math.max(building.floors, FLATS_OVER_SHOPS + (seed % 2)),
      style,
      seed,
      shop: home
        ? null
        : {
            name,
            signSlot: slot,
            display,
            ...(building.place !== null && venueAt(building.place)?.hatch === true
              ? { hatch: true }
              : {}),
            ...(slogan === undefined ? {} : { sloganSlot: slogan }),
            /* At the end nearer Number 14, where the first view of the Row comes from. */
            ...(bannerSlot < 0 || bannerSlot >= BANNER_SLOTS
              ? {}
              : { banner: { slot: bannerSlot, side: cos >= 0 ? 1 : -1 } as const }),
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
    if (plot === undefined || counter.kind !== 'hatch') continue;
    counterPlaces.add(counter.venue.place);
    counters.push({
      x: counter.x,
      z: counter.z,
      facing: counter.facing,
      width: KIT_COUNTER.width,
      paint: plot.shop?.ground ?? '#22413b',
      display: plot.shop?.display ?? DISPLAYS.grocer,
    });
  }
  return { plots, signs, banners, counters, counterPlaces };
}
