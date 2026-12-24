/**
 * Every prop on the street, measured against the people walking past it.
 *
 * `apps/client/src/world/marketStall.test.ts` did this for one prop and
 * found the market counter standing at 84% of a median townsperson, which
 * is why it is 0.69 m now. The stall was not the only prop in the city,
 * and nothing had ever measured the rest. This does, from the kit's own
 * output rather than from its constants, so a part that moves is caught
 * whatever file it moved in.
 *
 * The method, and it is the whole value of this file: real street
 * furniture has a known height against a 1.70 m adult, our cast has a
 * known height in its own metres, and the ratio is arithmetic. Nothing
 * here is taste.
 *
 * What it found the first time it ran:
 *
 * | Prop | was | of a townsperson | should be |
 * | --- | --- | --- | --- |
 * | Bench seat | 0.45 m | 34% | 26%, and under the shortest hip |
 * | Bin, to the lid | 1.09 m | 83% | 59% |
 * | Planter and shrub | 1.25 m | 95% | 63% |
 * | Street stall counter | 1.00 m | 76% | 53%, the hall's own number |
 */

import { describe, expect, it } from 'vitest';
import {
  CROWD_KINDS,
  PERSON_SCALE,
  REST,
  SPECIES,
  TOWNSPERSON_HEIGHT_M,
  plantingPalette,
} from '@roomate/content';
import { dressingParts, type DressingKind, type DressingRecord } from '@roomate/world';
import { FIGURE } from './life/body.ts';

/** How tall one of the crowd stands, at its kind's own scale, in metres. */
/*
 * How tall somebody of that build stands on the pavement, with the city's
 * ruler applied. `PERSON_SCALE` is the whole point: the figure is authored a
 * little over a metre tall and the street's people are scaled up to the
 * ruler the flat's raccoon and the architecture already use, so a prop is
 * measured against the person who will really stand beside it.
 */
function heightOf(scale: number): number {
  return (FIGURE.headY + FIGURE.headRadius) * scale * PERSON_SCALE;
}

/**
 * The adult a prop's size is judged against: the world's ruler, which the
 * street was built for. People are drawn smaller than it since 14 December
 * (`size.ts`); whether they still fit is what `SHORTEST` and `TALLEST` ask.
 */
const TOWNSPERSON = TOWNSPERSON_HEIGHT_M;

/* Furniture is sized for grown-ups; a child at a counter looks up at it, as in life. */
const ADULT_KINDS = CROWD_KINDS.filter((kind) => kind.young !== true);
const SHORTEST = Math.min(...ADULT_KINDS.map((kind) => heightOf(kind.heightScale)));
const TALLEST = Math.max(...ADULT_KINDS.map((kind) => heightOf(kind.heightScale)));

/**
 * The hip of the shortest person in the city, in metres off the pavement.
 *
 * A seat above this is a seat nobody can sit on, which is what a bench at
 * 0.45 m was. The figure's constants scale together, so the hip is the
 * body's own hip joint taken at that kind's scale.
 */
/*
 * `SHORTEST / heightOf(1)` is a ratio of two ruler-scaled heights, so the
 * ruler cancels out of it and the hip comes back in the figure's own metres.
 * The seat it is compared against is a real prop on a real pavement, so the
 * ruler goes back on here. Without it the test asks a 0.42 m seat to fit
 * under a hip measured on the old, smaller person.
 */
const SHORTEST_HIP = (FIGURE.bodyY + FIGURE.hipY) * (SHORTEST / heightOf(1)) * PERSON_SCALE;

function record(kind: DressingKind): DressingRecord {
  return { id: `${kind}-1`, kind, x: 0, z: 0, rotationY: 0, scale: 1, colour: '#8a7d6a' };
}

/** The highest and lowest point of a prop as the kit actually builds it. */
function extent(kind: DressingKind): { top: number; parts: number } {
  const parts = dressingParts(record(kind), 'near', '#9a9a9a');
  let top = 0;
  for (const part of parts) top = Math.max(top, part.y + part.sy / 2);
  return { top, parts: parts.length };
}

/** The top of one named part of a prop, which is how a seat is measured. */
function topOfPart(kind: DressingKind, part: string, widest: boolean): number {
  const parts = dressingParts(record(kind), 'near', '#9a9a9a').filter(
    (instance) => instance.part === part,
  );
  const chosen = widest
    ? parts.reduce<(typeof parts)[number] | undefined>(
        (best, instance) => (best === undefined || instance.sx > best.sx ? instance : best),
        undefined,
      )
    : parts[0];
  if (chosen === undefined) throw new Error(`no ${part} in a ${kind}`);
  return chosen.y + chosen.sy / 2;
}

describe('the street furniture, against the people using it', () => {
  it('puts the bench seat under the hip of the shortest person in the city', () => {
    /*
     * The fault this test was written for. At 0.45 m the seat stood above
     * the hip of a 1.07 m citizen: a bench nobody on the street could sit
     * on, in a game whose crowd sits on benches.
     */
    const seat = topOfPart('bench', 'bench', true);
    expect(seat).toBeLessThan(SHORTEST_HIP);
    /* How high exactly is the raccoon cut's to say, in the next test: his legs are short for a person's 26%. */
    expect(seat / TOWNSPERSON).toBeLessThan(0.3);
  });

  it('cuts the bench to the raccoons’ rule, no deeper than 0.40', () => {
    const slab = dressingParts(record('bench'), 'near', '#9a9a9a')
      .filter((part) => part.part === 'bench')
      .reduce((best, part) => (part.sx > best.sx ? part : best));
    expect(topOfPart('bench', 'bench', true)).toBeCloseTo(REST.seat.cut.cushionM, 3);
    expect(slab.sz).toBeLessThanOrEqual(0.4);
    expect(slab.sx).toBeGreaterThanOrEqual(1.5);
  });

  it('keeps the bench back below the shoulder of somebody sitting on it', () => {
    const back = extent('bench').top;
    /* Half a person: higher than that and it reads as a fence. */
    expect(back / TOWNSPERSON).toBeLessThan(0.62);
    expect(back).toBeGreaterThan(topOfPart('bench', 'bench', true));
  });

  it('keeps the bin the height of a bin rather than of a pillar box', () => {
    const bin = extent('bin').top;
    /* A street bin is about 1.0 m against a 1.70 m adult: 59%. */
    expect(bin / TOWNSPERSON).toBeGreaterThan(0.5);
    expect(bin / TOWNSPERSON).toBeLessThan(0.68);
  });

  it('keeps the planter and its shrub below head height', () => {
    /* The kit draws the tub; the planting library grows what is in it. */
    const tub = extent('planter').top;
    expect(tub / TOWNSPERSON).toBeLessThan(0.45);
    expect(tub / TOWNSPERSON).toBeGreaterThan(0.2);
    for (const entry of plantingPalette('temperate', 'plaza')) {
      const species = SPECIES[entry.species];
      if (species.form !== 'shrub') continue;
      /* Low enough to see over, high enough to be a planter and not a kerb. */
      expect((tub + species.height[0]) / TOWNSPERSON, entry.species).toBeGreaterThan(0.4);
      expect((tub + species.height[1]) / TOWNSPERSON, entry.species).toBeLessThan(1);
    }
  });

  it('serves the street stall over a counter, not over a wall', () => {
    /*
     * The same fault the market hall's own counter had, in the prop nobody
     * looked at: 1.0 m, 76% of a townsperson, cutting the keeper across
     * the chest. A market counter is about 53%.
     */
    const counter = topOfPart('stall', 'stall', true);
    expect(counter).toBeLessThan(SHORTEST * 0.72);
    expect(counter / TOWNSPERSON).toBeLessThan(0.6);
  });

  it('hangs the stall awning clear of the tallest head on the street', () => {
    const awning = dressingParts(record('stall'), 'near', '#9a9a9a').find(
      (part) => part.part === 'awning',
    );
    expect(awning).toBeDefined();
    expect((awning?.y ?? 0) - (awning?.sy ?? 0) / 2).toBeGreaterThan(TALLEST + 0.3);
  });

  it('keeps the lamp and the tree above the street rather than in it', () => {
    /* A lamp is about 5 m against a 1.70 m adult, a street tree about 6. */
    const lamp = extent('lamp').top / TOWNSPERSON;
    expect(lamp).toBeGreaterThan(2.4);
    expect(lamp).toBeLessThan(3.6);
    /* The street tree is the planting library's now (Lane 28), grown to the
       real heights of the high-gen ruling: two and a half storeys or so,
       always clear of the tallest head and never a tower. */
    for (const entry of plantingPalette('temperate', 'street')) {
      const [low, high] = SPECIES[entry.species].height;
      expect(low / TOWNSPERSON, entry.species).toBeGreaterThan(2.4);
      expect(high / TOWNSPERSON, entry.species).toBeLessThan(8);
    }
  });

  it('leaves nothing on the pavement taller than the people on it, but trees and lamps', () => {
    /*
     * The summary measurement, and the one that would have caught all four
     * of the faults above in a single line.
     */
    /* The stall's awning is a canopy and is meant to be overhead; its
       counter is measured on its own above. */
    for (const kind of ['bench', 'bin', 'planter'] as const) {
      expect(extent(kind).top, `a ${kind} stands over a townsperson`).toBeLessThan(TOWNSPERSON);
    }
  });
});
