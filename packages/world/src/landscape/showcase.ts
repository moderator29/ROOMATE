/**
 * The five showcase homes' planting (`docs/LANES.md`, "The residential
 * showcase, first"): one recipe per home, so each reads as its own place.
 *
 * Lane 10 (shells and estates) and Lane 26 (the homes, `content/homes/`)
 * describe a site — its plots, doors, drives, gardens, terraces, pool and
 * roof — and `showcasePlanting` plants it through the same rules every
 * street uses, so nothing grows in a road, on a door, on a drive, inside a
 * building or across a lift lobby. Recipes follow `docs/design/LANDSCAPE.md`
 * §8:
 *
 * - **Bungalow neighbourhood (Larkhill):** young residential trees in the
 *   verge, a tidy verge border, a low clipped box hedge on every frontage, a
 *   lawn, one young tree per garden, a bed under the windows, a pot by the door.
 * - **Duplex estate (Larkhill):** fewer, larger street trees, a low front
 *   hedge and tall laurel on the side boundaries, clipped balls flanking the
 *   door, planters on the terrace over the garage.
 * - **Luxury compound (Hillcrest):** tall laurel inside the boundary, mature
 *   estate trees that may scatter naturally, a lawn, pool planting on three
 *   sides, a green wall on the garden flank.
 * - **High-rise development (Tower Quay):** avenue trees in pits on the
 *   boulevard, big raised planters on the podium plaza in an even rhythm,
 *   balcony boxes, and a roof park clear of the lift lobby.
 * - **Penthouse (Tower Quay):** deck planters in rhythm round the terrace,
 *   planting round the plunge pool at roof level, clear of the lift.
 */

import {
  speciesOf,
  type ClimateBand,
  type PlantingSetting,
  type ShowcaseId,
} from '@roomate/content';
import type { Bounds } from '../district/types.js';
import { NO_KEEPOUTS } from './types.js';
import type { Keepouts, LawnRecord, PlantRecord, PlantingContext, Point } from './types.js';
import {
  fitContainer,
  grow,
  hedgeAlong,
  lawn,
  plantAlong,
  plantSlot,
  plantersAt,
  poolPlanting,
  scatterIn,
  vergeAlong,
  chooseSpecies,
  type Side,
} from './rules.js';
import { clearOf } from './keepout.js';

/** A run from one point to another: a kerb, a boundary, a bed line. */
export interface Run {
  readonly from: Point;
  readonly to: Point;
}

/** One home's plot, as Lane 10 or Lane 26 lays it out. */
export interface ShowcasePlot {
  readonly id: string;
  readonly footprint: Bounds;
  readonly door: Point;
  /** The front garden, where its lawn and its tree go. */
  readonly garden: Bounds;
  /** The front boundary, broken by the drive and the path. */
  readonly boundary?: Run;
  /** Side boundaries, for a tall hedge between neighbours. */
  readonly sides?: readonly Run[];
  /** The bed under the front windows. */
  readonly bed?: Run;
  /** Terraces and balconies, each at its storey. */
  /** A balcony takes boxes; a deck (a roof terrace) takes long planters. */
  readonly terraces?: readonly {
    readonly run: Run;
    readonly y: number;
    readonly kind?: 'balcony' | 'deck';
  }[];
  readonly pool?: { readonly bounds: Bounds; readonly sides: readonly Side[]; readonly y?: number };
  /** A blank flank wall that takes a green wall. */
  readonly greenWall?: Run;
}

export interface ShowcaseSite {
  readonly id: ShowcaseId;
  readonly band: ClimateBand;
  /** Street-level keepouts: roads, footprints, doors and lobbies, drives and paths. */
  readonly keepouts: Keepouts;
  /** Street-tree lines (the verge or pit line along each kerb). */
  readonly kerbs?: readonly Run[];
  /** Verge borders along the kerbs, and their width. */
  readonly verges?: readonly { readonly run: Run; readonly width: number }[];
  readonly plots: readonly ShowcasePlot[];
  /** A podium plaza and the points its raised planters stand on. */
  readonly plaza?: { readonly planters: readonly Point[] };
  /** A roof: its area, level, and the lift lobby and stair head kept clear. */
  readonly roof?: { readonly bounds: Bounds; readonly y: number; readonly lobby: Bounds };
}

export interface ShowcasePlanting {
  readonly plants: readonly PlantRecord[];
  readonly lawns: readonly LawnRecord[];
}

interface Recipe {
  /** Street trees: setting and centre-to-centre spacing, or none. */
  readonly street: { readonly setting: PlantingSetting; readonly spacing: number } | null;
  readonly frontHedge: 'low' | 'tall' | null;
  readonly sideHedge: 'low' | 'tall' | null;
  readonly lawn: boolean;
  /** Garden trees: setting, and the spacing on the garden's centre line. */
  readonly gardenTrees: { readonly setting: PlantingSetting; readonly spacing: number } | null;
  readonly doorPots: 'one' | 'pair' | null;
}

const RECIPES: Readonly<Record<ShowcaseId, Recipe>> = {
  bungalow: {
    street: { setting: 'residential', spacing: 9.5 },
    frontHedge: 'low',
    sideHedge: null,
    lawn: true,
    gardenTrees: { setting: 'front-garden', spacing: 9 },
    doorPots: 'one',
  },
  'duplex-estate': {
    street: { setting: 'residential', spacing: 12 },
    frontHedge: 'low',
    sideHedge: 'tall',
    lawn: true,
    gardenTrees: { setting: 'front-garden', spacing: 14 },
    doorPots: 'pair',
  },
  'luxury-compound': {
    street: null,
    frontHedge: 'tall',
    sideHedge: 'tall',
    lawn: true,
    gardenTrees: { setting: 'estate', spacing: 7 },
    doorPots: 'pair',
  },
  'high-rise': {
    street: { setting: 'street', spacing: 9 },
    frontHedge: null,
    sideHedge: null,
    lawn: false,
    gardenTrees: null,
    doorPots: null,
  },
  penthouse: {
    street: null,
    frontHedge: null,
    sideHedge: null,
    lawn: false,
    gardenTrees: null,
    doorPots: null,
  },
};

/** The keepouts of a roof: its lift lobby, nothing else of the street's. */
function roofKeepouts(lobby: Bounds): Keepouts {
  return { ...NO_KEEPOUTS, openings: [lobby] };
}

/** Plant one showcase site by its recipe. Pure and deterministic. */
export function showcasePlanting(site: ShowcaseSite): ShowcasePlanting {
  const recipe = RECIPES[site.id];
  const { band, keepouts } = site;
  const plants: PlantRecord[] = [];
  const lawns: LawnRecord[] = [];
  const ctx = (id: string, setting: PlantingSetting, k: Keepouts = keepouts): PlantingContext => ({
    id: `${site.id}-${id}`,
    band,
    setting,
    keepouts: k,
  });

  if (recipe.street !== null) {
    (site.kerbs ?? []).forEach((kerb, i) => {
      const street = recipe.street;
      if (street === null) return;
      plants.push(
        ...plantAlong(ctx(`kerb${i}`, street.setting), kerb.from, kerb.to, {
          spacing: street.spacing,
          ...(street.setting === 'street' ? { container: 'pit' as const } : {}),
        }),
      );
    });
  }
  (site.verges ?? []).forEach((verge, i) => {
    plants.push(
      ...vergeAlong(ctx(`verge${i}`, 'verge'), verge.run.from, verge.run.to, verge.width).filter(
        (low) =>
          !plants.some(
            (tree) => tree.height > 3 && Math.hypot(tree.x - low.x, tree.z - low.z) < 1.6,
          ),
      ),
    );
  });

  for (const plot of site.plots) {
    if (recipe.lawn) lawns.push(lawn(`${site.id}-${plot.id}-lawn`, plot.garden));
    if (recipe.frontHedge !== null && plot.boundary !== undefined) {
      plants.push(
        ...hedgeAlong(
          ctx(`${plot.id}-front`, 'front-garden'),
          plot.boundary.from,
          plot.boundary.to,
          {
            height: recipe.frontHedge,
          },
        ),
      );
    }
    if (recipe.sideHedge !== null) {
      (plot.sides ?? []).forEach((side, i) => {
        plants.push(
          ...hedgeAlong(ctx(`${plot.id}-side${i}`, 'front-garden'), side.from, side.to, {
            height: recipe.sideHedge ?? 'low',
          }),
        );
      });
    }
    if (recipe.gardenTrees !== null) {
      const g = plot.garden;
      const mid = (g.minZ + g.maxZ) / 2;
      plants.push(
        ...(recipe.gardenTrees.setting === 'estate'
          ? scatterIn(ctx(`${plot.id}-trees`, 'estate'), g, {
              density: 1 / (recipe.gardenTrees.spacing * recipe.gardenTrees.spacing),
              minGap: recipe.gardenTrees.spacing * 0.8,
              forms: ['broadleaf', 'conifer', 'palm'],
            })
          : plantAlong(
              ctx(`${plot.id}-trees`, recipe.gardenTrees.setting),
              { x: g.minX, z: mid },
              { x: g.maxX, z: mid },
              { spacing: recipe.gardenTrees.spacing },
            )),
      );
    }
    if (plot.bed !== undefined) {
      plants.push(
        ...vergeAlong(ctx(`${plot.id}-bed`, 'front-garden'), plot.bed.from, plot.bed.to, 0.9),
      );
    }
    if (recipe.doorPots !== null) {
      const offsets = recipe.doorPots === 'pair' ? [-1.3, 1.3] : [1.3];
      offsets.forEach((dx, i) => {
        const id = `${site.id}-${plot.id}-pot${i}`;
        const species = chooseSpecies(band, 'balcony', id, ['shrub']) ?? 'round-box';
        /* A pot stands beside the door, not on its step: the door's own
           clear circle is what keeps it off the threshold. */
        const pot = fitContainer(
          grow(
            id,
            species,
            { x: plot.door.x + dx, z: plot.door.z },
            { container: 'pot', soil: 0.5 },
          ),
        );
        plants.push(pot);
      });
    }
    (plot.terraces ?? []).forEach((terrace, i) => {
      const run = terrace.run;
      const length = Math.hypot(run.to.x - run.from.x, run.to.z - run.from.z);
      const deck = terrace.kind === 'deck';
      const count = Math.max(2, Math.floor(length / (deck ? 3.4 : 2.4)));
      const points = Array.from({ length: count }, (_, k) => {
        const t = (k + 0.5) / count;
        return {
          x: run.from.x + (run.to.x - run.from.x) * t,
          z: run.from.z + (run.to.z - run.from.z) * t,
          y: terrace.y,
        };
      });
      if (deck) {
        /* Long planters in a rhythm along the deck's edge, each turned to run with it. */
        const alongX = Math.abs(run.to.x - run.from.x) >= Math.abs(run.to.z - run.from.z);
        points.forEach((point, k) => {
          plants.push(
            ...plantSlot(
              'planter',
              {
                id: `${site.id}-${plot.id}-deck${i}-${k}`,
                ...point,
                width: 2.2,
                depth: 1,
                rotationY: alongX ? 0 : Math.PI / 2,
              },
              band,
            ).plants,
          );
        });
      } else {
        plants.push(...plantersAt(ctx(`${plot.id}-terrace${i}`, 'balcony', NO_KEEPOUTS), points));
      }
    });
    if (plot.pool !== undefined) {
      const y = plot.pool.y ?? 0;
      const k = y === 0 ? keepouts : NO_KEEPOUTS;
      const ring = poolPlanting(
        ctx(`${plot.id}-pool`, 'pool', k),
        plot.pool.bounds,
        plot.pool.sides,
        1.2,
      );
      /* On a roof deck the pool's planting stands in one long raised bed
         per side of the pool, drawn once, the plants on its soil. */
      if (y === 0) {
        plants.push(...ring);
      } else {
        const bySide = new Map<string, PlantRecord[]>();
        for (const p of ring) {
          const side = plot.pool.sides.find((name) => p.id.includes(`-${name}`)) ?? 'minX';
          bySide.set(side, [...(bySide.get(side) ?? []), p]);
        }
        for (const group of bySide.values()) {
          const xs = group.map((p) => p.x);
          const zs = group.map((p) => p.z);
          const box = {
            x: (Math.min(...xs) + Math.max(...xs)) / 2,
            z: (Math.min(...zs) + Math.max(...zs)) / 2,
            width: Math.max(...xs) - Math.min(...xs) + 1.1,
            depth: Math.max(...zs) - Math.min(...zs) + 1.1,
          };
          /* The bed itself is a full planter (rows and trailing edges); the
             corner palms stand in it on its soil. */
          const bed = plantSlot(
            'planter',
            {
              id: `${group[0]?.id ?? 'pool'}-bed`,
              x: box.x,
              z: box.z,
              y,
              width: box.width,
              depth: box.depth,
            },
            band,
          ).plants.filter(
            (p) => speciesOf(p.species).form !== 'palm' || p.planterBox !== undefined,
          );
          plants.push(...bed);
          for (const palm of group.filter((p) => speciesOf(p.species).form === 'palm')) {
            plants.push({ ...palm, y, soil: 0.62 });
          }
        }
      }
    }
    if (plot.greenWall !== undefined) {
      const run = plot.greenWall;
      const width = Math.hypot(run.to.x - run.from.x, run.to.z - run.from.z);
      plants.push(
        ...plantSlot(
          'green-wall',
          {
            id: `${site.id}-${plot.id}-wall`,
            x: (run.from.x + run.to.x) / 2,
            z: (run.from.z + run.to.z) / 2,
            width,
            depth: 0.3,
            rotationY: Math.atan2(-(run.to.z - run.from.z), run.to.x - run.from.x),
          },
          band,
        ).plants,
      );
    }
  }

  if (site.plaza !== undefined) {
    site.plaza.planters.forEach((at, i) => {
      const slot = plantSlot(
        'planter',
        { id: `${site.id}-plaza${i}`, x: at.x, z: at.z, width: 2.4, depth: 1.2 },
        band,
        keepouts,
      );
      plants.push(...slot.plants);
    });
  }
  if (site.roof !== undefined) {
    const roof = site.roof;
    const park = plantSlot(
      'roof-park',
      {
        id: `${site.id}-roof`,
        x: (roof.bounds.minX + roof.bounds.maxX) / 2,
        z: (roof.bounds.minZ + roof.bounds.maxZ) / 2,
        y: roof.y,
        width: roof.bounds.maxX - roof.bounds.minX,
        depth: roof.bounds.maxZ - roof.bounds.minZ,
      },
      band,
      roofKeepouts(roof.lobby),
    );
    plants.push(...park.plants.filter((p) => clearOf(p, roofKeepouts(roof.lobby))));
    lawns.push(...park.lawns);
  }
  return { plants, lawns };
}
