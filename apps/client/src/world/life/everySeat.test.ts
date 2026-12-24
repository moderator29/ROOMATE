/**
 * Every seat a place builds for itself is cut by the one rule (`REST`).
 *
 * A room's furniture goes through `cutToSize` and is held to it in
 * `seatMeasure.test.ts`. Benches, stations, the food hall, restaurants, the
 * harbour and the yacht are drawn and peopled in their own files, where a
 * chair a person's size can come back a number at a time. So everybody who is
 * put down somewhere is measured here, what is drawn under a restaurant's
 * sitters is read, and a height typed by hand is refused where it is written.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  COAST_TOWN_SEA,
  COAST_LAYOUT,
  GREEN_SEAT,
  MALL_BENCHES,
  MALL_BENCH_DEPTH,
  MALL_FOOD_COURT,
  MARKET_ROW_MARKET,
  RAIL_SEAT,
  REST,
  RESTAURANT_LOOKS,
  SQUARE_SURFACE_Y,
  STREET_KIT,
} from '@roomate/content';
import { BENCH, crowdGroundFor } from '@roomate/world';
import { MARKET_ROW_LAYOUT } from '../marketRowLayout.ts';
import { coastPeople } from '../coast/coastPeople.ts';
import { beachLayout } from '../coast/beach/beachLayout.ts';
import { beachPeople } from '../coast/beach/beachPeople.ts';
import { fitter, type Builder, type FitMark } from '../mall/fitKit.ts';
import { restaurantFit } from '../mall/dining/restaurantFits.ts';
import { mallCast } from '../mall/people/mallCast.ts';
import { quarterLooks, quarterStanders } from '../nightlife/streetCast.ts';
import { seatPlaces } from '../rail/carriage/carriageKit.ts';
import { TRACKS } from '../rail/Platforms.tsx';
import { stationPeople } from '../rail/stationPeople.ts';
import { carCentres } from '../rail/Train.tsx';
import { trainRiders } from '../rail/trainRiders.ts';
import { harbourBerths } from '../sea/harbour/harbourLayout.ts';
import { harbourPeople } from '../sea/harbour/harbourPeople.ts';
import { greenPeople } from '../theGreen/greenPlan.ts';
import { footingM } from './seatFooting.ts';

const { cut } = REST.seat;
const { stoolM, footrestM } = REST.cutFor;

interface Sat {
  readonly seatY?: number | null;
  readonly legsAlong?: boolean;
}

/** Everybody sat in the places that seat their own people, by place. */
const SITTERS: Readonly<Record<string, readonly Sat[]>> = {
  'the park': greenPeople(),
  'the night street': quarterStanders(true, quarterLooks(80)),
  'the mall': [11, 13, 19].flatMap((hour) => mallCast(hour).still),
  'the station': stationPeople(false),
  'the coast halt': coastPeople().deck,
  'the beach': beachPeople(beachLayout()),
  'the harbour': harbourPeople(harbourBerths(), COAST_TOWN_SEA.level),
};

/** Sat on a cloth on the ground, or up on a lounger with his legs along it. */
const onNoSeat = ({ seatY, legsAlong }: Sat): boolean => (seatY ?? 0) < 0.1 || legsAlong === true;

describe('whoever is put down on a seat', () => {
  it.each(Object.entries(SITTERS))('in %s sits at a raccoon’s height', (_place, people) => {
    const heights = people
      .filter((him) => typeof him.seatY === 'number' && !onNoSeat(him))
      .map(({ seatY }) => Number((seatY ?? 0).toFixed(3)));
    expect(heights.length).toBeGreaterThan(0);
    const wrong = heights.filter((at) => at !== cut.cushionM && at !== stoolM);
    expect(wrong).toEqual([]);
  });

  it('has his knees over the front edge, so his shins do not go through the bench', () => {
    const { kneeM } = cut;
    const halt = coastPeople().deck.filter(({ activity }) => activity === 'sitting');
    expect(halt.length).toBeGreaterThan(0);
    /* The halt's benches face the sea, away from the back fence. */
    const haltFront = COAST_LAYOUT.platform.backZ - 0.75 - 0.22;
    for (const { z } of halt) expect(z - haltFront).toBeCloseTo(kneeM, 3);
    const onBenches = [11, 13, 19]
      .flatMap((hour) => mallCast(hour).still)
      .filter(({ id }) => id.startsWith('bench-'));
    expect(onBenches.length).toBeGreaterThan(0);
    for (const him of onBenches) {
      const bench = MALL_BENCHES[Number(him.id.split('-')[1])];
      if (bench === undefined) throw new Error(`${him.id} has no bench`);
      const front = bench.z + (bench.faces * MALL_BENCH_DEPTH) / 2;
      expect((front - him.z) * bench.faces).toBeCloseTo(kneeM, 3);
    }
  });

  it('on the street has the bench and the stool that are drawn there', () => {
    const { stations } = crowdGroundFor(MARKET_ROW_LAYOUT, MARKET_ROW_MARKET);
    const heights = stations.flatMap(({ seatY }) => seatY ?? []);
    expect(heights.length).toBeGreaterThan(0);
    for (const seatY of heights) {
      expect(seatY).toBeCloseTo(SQUARE_SURFACE_Y + stoolM, 5);
      expect(seatY - footingM(seatY, SQUARE_SURFACE_Y)).toBeCloseTo(cut.cushionM, 5);
    }
    for (const drawn of [BENCH.seatY, STREET_KIT.bench.seatY, GREEN_SEAT.top])
      expect(drawn).toBe(cut.cushionM);
  });

  it('on a train sits on its own seat, which is cut to the clip he sits it with', () => {
    const riders = trainRiders(false).filter(({ person }) => person.activity === 'sitting');
    expect(riders.length).toBeGreaterThan(0);
    for (const { person } of riders) expect(person.seatY).toBe(RAIL_SEAT.heightM);
    /* The first car's two, over the middle of a seat and not the gap between two. */
    const middle = carCentres(0, 1, 4)[0] ?? 0;
    const places = ([1, -1] as const).flatMap(seatPlaces);
    for (const { dx, person } of riders.slice(0, 2)) {
      const z = person.z - (TRACKS[0]?.z ?? 0);
      expect(places.some((at) => Math.hypot(at.x - dx + middle, at.z - z) < 0.01)).toBe(true);
    }
    expect(RAIL_SEAT.heightM).toBeLessThanOrEqual(cut.cushionM);
  });

  it('has a rail for his feet on a high stool, a chair’s height under him', () => {
    expect(stoolM - footingM(stoolM)).toBeCloseTo(cut.cushionM, 5);
    expect(footingM(stoolM)).toBe(footrestM);
    expect(footingM(cut.cushionM)).toBe(0);
  });
});

/** How far to his side a table may be: three on a wall seat share two. */
const ASIDE_M = 0.2;

/** One thing a restaurant has drawn: the top of it, and the floor it covers. */
interface Drawn {
  readonly top: number;
  readonly foot: number;
  readonly x: number;
  readonly z: number;
  readonly halfX: number;
  readonly halfZ: number;
}

/** A restaurant built without a renderer, with what it drew and who it seats. */
function built(look: (typeof RESTAURANT_LOOKS)[number]): {
  readonly drawn: readonly Drawn[];
  readonly marks: readonly FitMark[];
} {
  const drawn: Drawn[] = [];
  const marks: FitMark[] = [];
  const add = (x: number, y: number, z: number, sx: number, sy: number, sz: number): void => {
    drawn.push({ top: y + sy / 2, foot: y - sy / 2, x, z, halfX: sx / 2, halfZ: sz / 2 });
  };
  const nothing = (): void => undefined;
  const pen: Pick<Builder, 'box' | 'softBox' | 'cylinder' | 'blob' | 'ring' | 'card'> = {
    box: (_key, x, y, z, sx, sy, sz) => add(x, y, z, sx, sy, sz),
    softBox: (_key, x, y, z, sx, sy, sz) => add(x, y, z, sx, sy, sz),
    cylinder: (_key, x, y, z, radius, height) =>
      add(x, y + height / 2, z, radius * 1.8, height, radius * 1.8),
    blob: (_key, x, y, z, radius, squash = 1) =>
      add(x, y, z, radius * 1.4, radius * squash * 2, radius * 1.4),
    ring: nothing,
    card: nothing,
  };
  /* The unit stands with its front along x at the origin, so what is drawn at `u, d` is at `x, z`. */
  const contract = {
    front: { x: 0, z: 0, nx: 0, nz: -1 },
    frontage: 9,
    depth: 10,
    floorY: 0,
  } as Parameters<typeof fitter>[1];
  /* Only the six calls a fitter makes are in the pen. */
  const f = fitter(pen as Builder, contract, undefined, marks);
  restaurantFit(look)(f, undefined as never, 0);
  return { drawn, marks };
}

describe('a restaurant', () => {
  it.each(RESTAURANT_LOOKS.map((look) => [look.brandId, look] as const))(
    '%s has a seat drawn right under each of its sitters, and a top he can eat at',
    (_brand, look) => {
      const { drawn, marks } = built(look);
      const seats = marks.filter(({ kind }) => kind === 'seat');
      expect(seats.length).toBeGreaterThan(0);
      for (const { u, d, du, dd, seatY = 0 } of seats) {
        const high = Math.abs(seatY - stoolM) < 0.001;
        expect(high || Math.abs(seatY - cut.cushionM) < 0.001, String(seatY)).toBe(true);
        const over = (ahead: number, aside = 0): readonly Drawn[] =>
          drawn.filter(
            (one) =>
              Math.abs(u + du * ahead - one.x) <= one.halfX + aside &&
              Math.abs(d + dd * ahead - one.z) <= one.halfZ + aside,
          );
        const under = Math.max(...over(0).flatMap(({ top }) => (top < seatY + 0.1 ? top : [])));
        expect(Math.abs(under - seatY)).toBeLessThan(0.012);
        /* A hand's reach ahead of him there is a table, a ledge or a counter, clear of his thighs. */
        const tops = [0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65].flatMap((ahead) =>
          over(ahead, ASIDE_M)
            .filter(({ foot, top }) => top > seatY + 0.1 && top < 1 && foot < top)
            .map(({ top }) => top),
        );
        const wanted = high ? REST.cutFor.barM : REST.cutFor.tableM;
        expect(
          tops.some((top) => Math.abs(top - wanted) < 0.02),
          `${wanted}`,
        ).toBe(true);
      }
    },
  );

  it('shares its height with the food hall', () => {
    expect(MALL_FOOD_COURT.seatY).toBe(cut.cushionM);
    expect(MALL_FOOD_COURT.tableTop).toBe(REST.cutFor.tableM);
  });
});

const CLIENT = resolve(import.meta.dirname, '../..');

/** A sitter's or a seat's height typed as a number, where the rule should be named. */
const TYPED = /\b(?:seatY|seat|\w*SEAT(?:_Y|_M)?)\??\s*[:=]\s*(0\.\d+)/g;

/** Where one is right, and why. */
const ALLOWED: Readonly<Record<string, readonly string[]>> = {
  /* Loungers and a sunpad, lain along. */
  'world/coast/beach/beachGeometry.ts': ['0.3'],
  'world/coast/beach/beachPeople.ts': ['0.42', '0.03'],
  'world/lakeResort/LakeResort.tsx': ['0.3', '0.3'],
  'world/podiumPark/PodiumPark.tsx': ['0.29'],
  'world/sea/boats/Yachts.tsx': ['0.45'],
  /* On the picnic rug, and low in a tub of a boat. */
  'world/theGreen/greenPlan.ts': ['0.05'],
  'world/theGreen/parkPieces.ts': ['0.12'],
  /* The sill of an aeroplane's open door, and how near a spot is to a seat on plan. */
  'world/activity/JumpScene.tsx': ['0.05'],
  'world/room/RoomKey.tsx': ['0.45'],
  /* Shares of a body's height, not of a seat's. */
  'world/life/crowdBake.ts': ['0.3', '0.4'],
};

describe('a seat’s height', () => {
  it('is never typed by hand where people are put down', () => {
    const found: Record<string, string[]> = {};
    for (const entry of readdirSync(join(CLIENT, 'world'), { recursive: true, encoding: 'utf8' })) {
      if (!/\.tsx?$/.test(entry) || /\.test\.|vehicles?\//.test(entry)) continue;
      const path = join(CLIENT, 'world', entry);
      const typed = [...readFileSync(path, 'utf8').matchAll(TYPED)].flatMap(([, n]) => n ?? []);
      if (typed.length > 0) found[relative(CLIENT, path)] = typed;
    }
    expect(found).toEqual(ALLOWED);
  });
});
