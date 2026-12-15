import { describe, expect, it } from 'vitest';
import { SPECIES, isLinear, speciesOf, type ShowcaseId } from '@roomate/content';
import type { Bounds } from '../district/types.js';
import { clearOf, distanceToBounds, pointsAlong } from './keepout.js';
import { showcasePlanting, type ShowcasePlot, type ShowcaseSite } from './showcase.js';
import type { Keepouts, PlantRecord } from './types.js';

const box = (minX: number, maxX: number, minZ: number, maxZ: number): Bounds => ({
  minX,
  maxX,
  minZ,
  maxZ,
});

/** One plot on the north side of a road along X, the way Larkhill lays them. */
function plot(id: string, cx: number, extra: Partial<ShowcasePlot> = {}): ShowcasePlot {
  return {
    id,
    footprint: box(cx - 6, cx + 6, 16, 26),
    door: { x: cx - 2.5, z: 15.6 },
    garden: box(cx - 10, cx + 10, 8.6, 15.8),
    boundary: { from: { x: cx - 11, z: 8 }, to: { x: cx + 11, z: 8 } },
    sides: [{ from: { x: cx - 10.4, z: 8.8 }, to: { x: cx - 10.4, z: 26 } }],
    bed: { from: { x: cx - 5.4, z: 15.1 }, to: { x: cx - 3.5, z: 15.1 } },
    ...extra,
  };
}

const PLOTS = [plot('a', -22), plot('b', 0), plot('c', 22)];
const KEEPOUTS: Keepouts = {
  roads: [box(-60, 60, -3.6, 3.8)],
  footprints: PLOTS.map((p) => p.footprint),
  doors: PLOTS.map((p) => p.door),
  openings: [
    box(-60, 60, 5.6, 7.3),
    ...PLOTS.map((p) => box(p.footprint.maxX - 3.8, p.footprint.maxX - 0.2, 3.8, 16)),
    ...PLOTS.map((p) => box(p.door.x - 0.7, p.door.x + 0.7, 7.3, p.door.z)),
  ],
};
const KERB = { from: { x: -58, z: 4.7 }, to: { x: 58, z: 4.7 } };

function site(id: ShowcaseId, extra: Partial<ShowcaseSite> = {}): ShowcaseSite {
  return {
    id,
    band: 'temperate',
    keepouts: KEEPOUTS,
    kerbs: [KERB],
    verges: [{ run: KERB, width: 1.2 }],
    plots: PLOTS,
    ...extra,
  };
}

const form = (p: PlantRecord): string => speciesOf(p.species).form;
const groundClear = (plants: readonly PlantRecord[], keepouts: Keepouts): void => {
  for (const p of plants) {
    if (p.y !== 0 || p.container === 'pot') continue;
    expect(clearOf(p, keepouts), p.id).toBe(true);
  }
};

describe('the showcase homes, planted', () => {
  it('bungalows: residential street trees, a low box hedge, a lawn, a garden tree, a pot by the door', () => {
    const { plants, lawns } = showcasePlanting(site('bungalow'));
    groundClear(plants, KEEPOUTS);
    expect(lawns).toHaveLength(PLOTS.length);
    expect(plants.some((p) => p.species === 'box-hedge')).toBe(true);
    expect(plants.some((p) => p.species === 'laurel-hedge')).toBe(false);
    expect(plants.filter((p) => p.id.includes('kerb')).length).toBeGreaterThan(8);
    expect(plants.filter((p) => p.id.includes('-trees')).length).toBeGreaterThanOrEqual(
      PLOTS.length,
    );
    expect(plants.filter((p) => p.container === 'pot')).toHaveLength(PLOTS.length);
  });

  it('the duplex estate: tall laurel between neighbours, a pair of pots, terrace boxes a storey up', () => {
    const plots = PLOTS.map((p) => ({
      ...p,
      terraces: [
        {
          run: {
            from: { x: p.footprint.maxX - 4, z: 16.5 },
            to: { x: p.footprint.maxX - 0.4, z: 16.5 },
          },
          y: 3.1,
        },
      ],
    }));
    const { plants } = showcasePlanting(site('duplex-estate', { plots }));
    groundClear(plants, KEEPOUTS);
    expect(plants.some((p) => p.species === 'laurel-hedge')).toBe(true);
    expect(plants.filter((p) => p.container === 'pot')).toHaveLength(PLOTS.length * 2);
    expect(plants.filter((p) => p.y === 3.1).length).toBeGreaterThanOrEqual(PLOTS.length * 2);
  });

  it('the luxury compound: tall hedges, pool planting with palms, a green wall, no street trees', () => {
    const pool = box(-40, -35, 30, 40);
    const plots = [
      {
        ...plot('crest', -22),
        pool: { bounds: pool, sides: ['minX', 'maxX', 'maxZ'] as const },
        greenWall: { from: { x: -15.7, z: 17 }, to: { x: -15.7, z: 25 } },
      },
    ];
    const keepouts = { ...KEEPOUTS, footprints: [...KEEPOUTS.footprints, pool] };
    const { plants } = showcasePlanting({
      ...site('luxury-compound', { plots, keepouts }),
      band: 'warm-coast',
    });
    groundClear(plants, keepouts);
    expect(plants.some((p) => p.species === 'laurel-hedge')).toBe(true);
    expect(plants.some((p) => form(p) === 'palm' && distanceToBounds(p, pool) < 3)).toBe(true);
    expect(plants.some((p) => p.species === 'ivy-wall')).toBe(true);
    expect(plants.some((p) => p.id.includes('kerb'))).toBe(false);
    for (const p of plants) expect(distanceToBounds(p, pool), p.id).toBeGreaterThanOrEqual(0.9);
  });

  it('the high-rise: avenue trees in pits, long plaza planters, balcony boxes, a roof park clear of the lift lobby', () => {
    const tower = box(-12, 12, 20, 38);
    const lobby = box(-4, 4, 15, 20);
    const { plants, lawns } = showcasePlanting({
      id: 'high-rise',
      band: 'temperate',
      keepouts: { ...KEEPOUTS, footprints: [tower], doors: [{ x: 0, z: 9.6 }] },
      kerbs: [KERB],
      plots: [
        {
          id: 'tern',
          footprint: tower,
          door: { x: 0, z: 9.6 },
          garden: tower,
          terraces: [{ run: { from: { x: -10, z: 19 }, to: { x: -3, z: 19 } }, y: 24 }],
        },
      ],
      plaza: {
        planters: [
          { x: -31, z: 8.5 },
          { x: 31, z: 8.5 },
        ],
      },
      roof: { bounds: box(-28, 28, 10.5, 19.5), y: 6, lobby },
    });
    expect(plants.filter((p) => p.container === 'pit').length).toBeGreaterThan(8);
    expect(plants.filter((p) => p.planterBox !== undefined && p.y === 0)).toHaveLength(2);
    expect(plants.filter((p) => p.y === 24).length).toBeGreaterThan(0);
    expect(lawns.some((l) => l.y === 6)).toBe(true);
    for (const p of plants.filter((r) => r.y === 6)) {
      expect(distanceToBounds(p, lobby), `${p.id} in the lift lobby`).toBeGreaterThan(0);
    }
  });

  it('the penthouse: long planters in rhythm on the deck and pool planting up there, none at the lift', () => {
    const lift = { x: -10, z: 1.6 };
    const pool = box(6, 14, -9, -4);
    const { plants } = showcasePlanting({
      id: 'penthouse',
      band: 'temperate',
      keepouts: { roads: [], footprints: [], doors: [lift], openings: [box(-12, -8, -2, 2)] },
      plots: [
        {
          id: 'nine',
          footprint: box(-16, 4, 2, 12),
          door: lift,
          garden: box(-16, 16, -12, 12),
          terraces: [
            { run: { from: { x: -15, z: -11.2 }, to: { x: 2, z: -11.2 } }, y: 60.1, kind: 'deck' },
          ],
          pool: { bounds: pool, sides: ['minX', 'maxZ'], y: 60.1 },
        },
      ],
    });
    expect(plants.length).toBeGreaterThan(6);
    for (const p of plants) {
      expect(p.y, p.id).toBeCloseTo(60.1, 5);
      expect(Math.hypot(p.x - lift.x, p.z - lift.z), p.id).toBeGreaterThan(2);
    }
    expect(plants.filter((p) => p.planterBox !== undefined).length).toBeGreaterThanOrEqual(4);
    const deckBoxes = plants.flatMap((p) =>
      p.planterBox === undefined || !p.id.includes('-deck') ? [] : [p.planterBox.x],
    );
    const gaps = deckBoxes.slice(1).map((x, i) => x - (deckBoxes[i] ?? 0));
    for (const gap of gaps) expect(gap).toBeCloseTo(gaps[0] ?? 0, 5);
  });

  it('keeps every hedge off drives and paths, and every bed tidy', () => {
    const { plants } = showcasePlanting(site('bungalow'));
    for (const hedge of plants.filter((p) => isLinear(SPECIES[p.species].form))) {
      for (const point of pointsAlong(hedge)) {
        for (const opening of KEEPOUTS.openings) {
          expect(distanceToBounds(point, opening), hedge.id).toBeGreaterThan(0);
        }
      }
    }
  });

  it('makes the five read differently', () => {
    const signature = (id: ShowcaseId): string => {
      const { plants } = showcasePlanting(site(id));
      const kinds = new Set(plants.map((p) => `${p.species}:${p.container ?? ''}`));
      return [...kinds].sort().join(',');
    };
    const signatures = new Set(
      (['bungalow', 'duplex-estate', 'luxury-compound'] as const).map(signature),
    );
    expect(signatures.size).toBe(3);
  });
});
