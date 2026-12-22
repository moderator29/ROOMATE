/**
 * The whole city, assembled once, the first time it is asked for: every shape any of our maps paints.
 *
 * The one export another lane needs is `cityDrawing()`
 * (`docs/team/t23/map-contract.md`). Order inside each list is paint order.
 * Importing this file builds nothing.
 */

import {
  RIVER_LINE,
  onRiver,
  RIVERSIDE_DISTRICTS,
  SEED_CITY,
  TAILWAY_LINES,
  TAILWAY_STOPS,
} from '@roomate/content';
import { openStateAt } from '@roomate/sim';
import { MARKET_ROW_LAYOUT } from '../../world/marketRowLayout.ts';
import { closedWords } from '../closed.ts';
import { districtEntry } from '../entry.ts';
import { REGISTRY } from '../registry.ts';
import { DISTRICT_ACCENT } from './colours.ts';
import { HERO_AREAS, HERO_ROADS, HERO_SOLIDS, heroTrees, landmarksIn, placeAt } from './heroes.ts';
import { inPark, parkAreas, parkPaths, parkSolids, parkTrees } from './greenPark.ts';
import { KIT_DISTRICTS } from './kitDistricts.ts';
import { DECKS, WATERS, countryside } from './land.ts';
import { sketchOf, type Clear } from './planned.ts';
import { smallsRound } from './smalls.ts';
import { cityness, suburbs } from './suburbs.ts';
import { cityRoads } from './roads.ts';
import { boxOf, clearOf, inRing, rollFrom, roundedBox } from './shapes.ts';
import type {
  CityDrawing,
  DrawnArea,
  DrawnDistrict,
  DrawnRail,
  DrawnSolid,
  DrawnTree,
  DrawState,
} from './types.ts';

const kitOf = (id: string) => KIT_DISTRICTS.find((entry) => entry.id === id);

function build(): CityDrawing {
  const ROADS = cityRoads();

  const openPlaces = REGISTRY.records.filter(
    (record) => record.source === 'place' && record.stage === 'open' && record.kind !== 'district',
  );
  /* Open is what a player can go into, ground or rooms: a park has no rooms. */
  const stateOf = (id: string): 'open' | 'planned' =>
    districtEntry(id) !== 'shut' && closedWords(`${SEED_CITY}/${id}`) === null ? 'open' : 'planned';
  /** What was built from a kit is on the plan with the rest until its district opens. */
  const asItsDistrict = <T extends { readonly district: string | null; readonly state: DrawState }>(
    drawn: T,
  ): T =>
    drawn.state === 'open' && drawn.district !== null && stateOf(drawn.district) !== 'open'
      ? { ...drawn, state: 'planned' as const }
      : drawn;

  /** Every district the place tree has in this city, open or listed. */
  const DISTRICTS: readonly DrawnDistrict[] = REGISTRY.records
    .filter((record) => record.kind === 'district' && record.city === SEED_CITY)
    .flatMap((record): DrawnDistrict[] => {
      const place = REGISTRY.places.get(record.place);
      if (place === undefined) return [];
      const id = record.place.slice(SEED_CITY.length + 1);
      const kit = kitOf(id);
      const size = { width: place.size.width, depth: place.size.depth };
      return [
        {
          id,
          place: record.place,
          name: record.name,
          line: record.line,
          accent: kit?.kit.accent ?? DISTRICT_ACCENT[id] ?? '#7f8ca6',
          centre: record.point,
          size,
          ring: roundedBox(boxOf(record.point.x, record.point.z, size.width, size.depth), 24),
          /* Open if any door in it is: Larkhill has homes to visit and no street yet. */
          state: stateOf(id),
          source: kit === undefined ? 'layout' : 'kit',
        },
      ];
    });

  /* ---------- What a sketch must keep clear of ---------- */

  const clearFor =
    (own: string | null): Clear =>
    (x, z, margin) =>
      !onRiver(x, z, margin + 3) &&
      !inPark(x, z, margin) &&
      ROADS.every((road) => clearOf(road.points, x, z, road.width / 2 + road.pavement + margin)) &&
      HERO_SOLIDS.every(
        (solid) =>
          Math.abs(solid.x - x) > solid.width / 2 + margin + 3 ||
          Math.abs(solid.z - z) > solid.depth / 2 + margin + 3,
      ) &&
      openPlaces.every(
        (record) => Math.hypot(record.point.x - x, record.point.z - z) > margin + 12,
      ) &&
      (own !== null ||
        DISTRICTS.every(
          (district) =>
            Math.abs(district.centre.x - x) > district.size.width / 2 + margin * 0.7 ||
            Math.abs(district.centre.z - z) > district.size.depth / 2 + margin * 0.7,
        ));

  const SKETCHES = RIVERSIDE_DISTRICTS.filter(
    (plot) => plot.status === 'listed' && kitOf(plot.id) === undefined,
  ).map((plot) => sketchOf(plot, clearFor(plot.id)));

  /* ---------- Built districts ---------- */

  const KIT_SOLIDS: readonly DrawnSolid[] = KIT_DISTRICTS.flatMap((entry) => {
    const origin = placeAt(`${SEED_CITY}/${entry.id}`) ?? { x: 0, z: 0 };
    return entry.solids().map((solid) => ({
      ...solid,
      x: solid.x + origin.x,
      z: solid.z + origin.z,
      district: entry.id,
      state: 'open' as const,
    }));
  });

  const ROW = MARKET_ROW_LAYOUT;
  const ROW_AREAS: readonly DrawnArea[] = [
    ...ROW.blocks.map((block): DrawnArea => ({
      id: `market-row/${block.id}`,
      kind: 'yard',
      ring: roundedBox(
        {
          minX: block.x - 1.8,
          maxX: block.x + block.width + 1.8,
          minZ: block.z - 1.8,
          maxZ: block.z + block.depth + 1.8,
        },
        3,
      ),
      state: 'open',
      district: 'market-row',
    })),
    ...(ROW.square === null
      ? []
      : [
          {
            id: 'market-row/fairlight-square',
            kind: 'park' as const,
            ring: roundedBox(
              {
                minX: ROW.square.x,
                maxX: ROW.square.x + ROW.square.width,
                minZ: ROW.square.z,
                maxZ: ROW.square.z + ROW.square.depth,
              },
              5,
            ),
            state: 'open' as const,
            district: 'market-row',
          },
        ]),
  ];

  /* ---------- Scenery ---------- */

  const COUNTRY = countryside(clearFor(null), cityness);

  function countryTrees(): readonly DrawnTree[] {
    const roll = rollFrom('riverside-woods');
    const trees: DrawnTree[] = [];
    for (const wood of COUNTRY.filter((area) => area.kind === 'wood')) {
      /* One wood is a shade lighter or darker than the next, as woods are. */
      const shade = roll();
      const xs = wood.ring.map((p) => p.x);
      const zs = wood.ring.map((p) => p.z);
      const box = {
        minX: Math.min(...xs),
        maxX: Math.max(...xs),
        minZ: Math.min(...zs),
        maxZ: Math.max(...zs),
      };
      for (let x = box.minX; x < box.maxX; x += 12) {
        for (let z = box.minZ; z < box.maxZ; z += 12) {
          const at = { x: x + roll() * 9, z: z + roll() * 9 };
          if (!inRing(wood.ring, at.x, at.z)) continue;
          trees.push({
            ...at,
            r: 4.6 + roll() * 2.6,
            kind: roll() < 0.35 ? 'tall' : 'round',
            tone: shade * 0.7 + roll() * 0.3,
            state: 'scenery',
          });
        }
      }
    }
    return trees;
  }

  /** Trees standing alone or in twos and threes across the meadows. */
  function meadowTrees(): readonly DrawnTree[] {
    const roll = rollFrom('riverside-meadow');
    const clear = clearFor(null);
    const woods = COUNTRY.filter((area) => area.kind === 'wood' || area.kind === 'field');
    const trees: DrawnTree[] = [];
    for (let k = 0; k < 520; k += 1) {
      const at = { x: -900 + roll() * 2000, z: -1250 + roll() * 2150 };
      const near = woods.some((area) => inRing(area.ring, at.x, at.z));
      if (near || cityness(at.x, at.z) > 0.2 || !clear(at.x, at.z, 8)) continue;
      const count = 1 + Math.floor(roll() * 3);
      for (let i = 0; i < count; i += 1)
        trees.push({
          x: at.x + (roll() - 0.5) * 20,
          z: at.z + (roll() - 0.5) * 16,
          r: 3.8 + roll() * 2.6,
          kind: roll() < 0.3 ? 'tall' : 'round',
          tone: roll(),
          state: 'scenery',
        });
    }
    return trees;
  }

  /** Willows along the river, wherever nothing else stands on the bank. */
  function bankTrees(): readonly DrawnTree[] {
    const roll = rollFrom('riverside-bank');
    const clear = clearFor(null);
    return RIVER_LINE.flatMap((point, k): DrawnTree[] => {
      if (k % 2 === 1) return [];
      return ([-1, 1] as const).flatMap((side): DrawnTree[] => {
        const at = {
          x: point.x + roll() * 10,
          z: point.z + side * (point.width / 2 + 9 + roll() * 10),
        };
        return clear(at.x, at.z, 1)
          ? [{ ...at, r: 3.6 + roll() * 1.8, kind: 'round', tone: roll(), state: 'scenery' }]
          : [];
      });
    });
  }

  /* ---------- Between the districts ---------- */

  const SUBURBS = suburbs({
    avenues: ROADS.filter((road) => road.rank === 'avenue'),
    plots: RIVERSIDE_DISTRICTS,
    solids: [...KIT_SOLIDS, ...HERO_SOLIDS, ...SKETCHES.flatMap((sketch) => sketch.solids)],
    roads: [
      ...SKETCHES.flatMap((sketch) => sketch.roads),
      ...ROADS.filter((road) => road.drivable),
    ],
    /* A house may stand right up to a district, on nothing already there. */
    clear: clearFor('suburbs'),
  });

  /* ---------- Rail ---------- */

  const RAILS: readonly DrawnRail[] = TAILWAY_LINES.flatMap((line): DrawnRail[] =>
    line.mode === 'metro' || line.mode === 'glide' || line.mode === 'intercity'
      ? [
          {
            id: line.id,
            name: line.name,
            mode: line.mode,
            colour: line.colour,
            points: line.path.map((p) => ({ x: p.x, z: p.z, y: p.y ?? 0 })),
          },
        ]
      : [],
  );

  const SOLIDS: readonly DrawnSolid[] = [
    ...KIT_SOLIDS,
    ...HERO_SOLIDS,
    ...parkSolids(),
    ...SKETCHES.flatMap((sketch) => sketch.solids),
    ...SUBURBS.solids,
  ];

  /* A building with an open room in it stands, mist or no mist; the rest is a plan and no place. */
  const standing = new Set(openPlaces.map((record) => record.place));
  const allNight = new Set(
    openPlaces
      .filter((record) => record.purpose !== 'home' && openStateAt(record.hours, 3 * 60).open)
      .map((record) => record.place),
  );
  const STANDING = SOLIDS.map((solid) => {
    if (solid.place !== null && standing.has(solid.place))
      return allNight.has(solid.place) ? { ...solid, allNight: true } : solid;
    const drawn = asItsDistrict(solid);
    return drawn === solid ? solid : { ...drawn, place: null };
  });

  const TREES: readonly DrawnTree[] = [
    ...countryTrees(),
    ...meadowTrees(),
    ...bankTrees(),
    ...heroTrees(ROW.square),
    ...parkTrees(),
    ...SKETCHES.flatMap((sketch) => sketch.trees),
    ...SUBURBS.trees,
  ];

  return {
    districts: DISTRICTS,
    areas: [
      ...COUNTRY,
      ...SUBURBS.areas,
      ...SKETCHES.flatMap((sketch) => sketch.areas),
      ...WATERS,
      ...DECKS,
      ...ROW_AREAS,
      ...HERO_AREAS,
      ...parkAreas(),
    ].map(asItsDistrict),
    roads: [
      ...SUBURBS.roads,
      ...SKETCHES.flatMap((sketch) => sketch.roads),
      ...ROADS,
      ...HERO_ROADS,
      ...parkPaths(),
    ]
      .map(asItsDistrict)
      /* A road on the plan has no name to follow and carries nobody. */
      .map((road) => (road.state === 'planned' ? { ...road, name: null, drivable: false } : road)),
    rails: RAILS,
    stations: TAILWAY_STOPS.filter(
      (stop) => stop.kind === 'station' && stop.district !== 'saltmere',
    ).map((stop) => ({
      id: stop.id,
      name: stop.name,
      at: stop.at,
      lines: RAILS.filter((rail) =>
        TAILWAY_LINES.some((line) => line.id === rail.id && line.stops.includes(stop.id)),
      ).map((rail) => rail.id),
      /* A station stands open when a rider can step off into a place that is. */
      state: REGISTRY.byId.get(`stop:${stop.id}`)?.stage === 'open' ? 'open' : 'planned',
    })),
    solids: STANDING,
    landmarks: landmarksIn(STANDING),
    trees: TREES,
    smalls: smallsRound({
      blocks: ROW.blocks,
      roads: [...SUBURBS.roads, ...SKETCHES.flatMap((sketch) => sketch.roads), ...ROADS],
      solids: STANDING,
      trees: TREES,
    }),
  };
}

let built: CityDrawing | null = null;

/** The city's drawing: built on the first call, the same object ever after. */
export function cityDrawing(): CityDrawing {
  built ??= build();
  return built;
}
