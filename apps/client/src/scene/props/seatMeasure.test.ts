/**
 * What `seatMeasure` says of a seat is what is drawn, and new seats are cut
 * for a raccoon.
 *
 * Ruled on 22 December, after the founder's picture of a sitter on a sofa's
 * lip with his feet in the air, and cut again on 23 December for the smaller
 * raccoons (`REST.seat.cut`). Every place goes through `cutToSize`, so none
 * ships a seat cut for a person.
 */

import { describe, expect, it } from 'vitest';
import { GLASSHOUSE, INTERIORS, REST, type InteriorObjectDef } from '@roomate/content';
import { restAnchorsFor, seatMeasure, type SeatMeasure } from '@roomate/sim';
import { seatGeometry, type SeatGeometry } from './seatGeometry.testkit.ts';

const DEG = Math.PI / 180;
const NEAR_M = 0.06;
/** He may sink this far into a cushion, and be held this far over a dip in one, metres. */
const UNDER_M = 0.06;
const OVER_M = 0.05;
const { cut } = REST.seat;

/** Kinds with nothing behind the sitter. */
const BACKLESS = [
  /* A lid and a cistern, which nobody leans on. */
  'toilet',
  'stool',
  'bar-stool',
  'ottoman',
  'exam-bed',
  'lounger',
  'deck-steps',
  'pouf',
  'exam-stool',
];

const SEATS = Object.entries(INTERIORS).flatMap(([place, { objects }]) =>
  objects.flatMap((object) =>
    restAnchorsFor(object, 'sit').flatMap((anchor, seat) => {
      const measure = seatMeasure(object, seat);
      return measure === undefined ? [] : [{ place, object, anchor, measure }];
    }),
  ),
);

/** The drawn height in line with the seat, `ahead` of its anchor; a slatted seat has gaps, so a little across. */
function drawnAt(
  drawn: SeatGeometry,
  { object, anchor }: (typeof SEATS)[number],
  ahead: number,
): number | null {
  const [sin, cos] = [Math.sin(anchor.facing * DEG), Math.cos(anchor.facing * DEG)];
  const tops = [-0.03, 0, 0.03].flatMap(
    (d) => drawn.topAt(anchor.x + sin * ahead + cos * d, anchor.z + cos * ahead - sin * d, 3) ?? [],
  );
  return tops.length === 0 ? null : Math.max(...tops) + (object.elevation ?? 0);
}

const personSized = ({ cushionM, backM, lipM }: SeatMeasure): boolean =>
  cushionM > cut.mostCushionM || (backM !== null && lipM !== null && backM + lipM > cut.mostDepthM);

describe('the measure of a seat', () => {
  it('knows, for every kind anybody sits on, whether there is a back to lean on', () => {
    const unknown = SEATS.filter(
      ({ object, measure }) => (measure.backM === null) !== BACKLESS.includes(object.kind),
    ).map(({ place, object }) => `${place}/${object.id}`);
    expect([...new Set(unknown)]).toEqual([]);
  });

  it('has something drawn under every seat there is, at its height', async () => {
    const wrong: string[] = [];
    for (const at of SEATS) {
      const drawn = await seatGeometry(at.object);
      /* Under his thighs: at the anchor itself a sofa has its back pillow, and a toilet its bowl. */
      const tops = [0.4, 0.5, 0.6, 0.7].flatMap(
        (share) => drawnAt(drawn, at, (at.measure.lipM ?? 0) * share) ?? [],
      );
      const off = tops.length === 0 ? null : Math.max(...tops) - at.anchor.surfaceY;
      if (off === null || off > UNDER_M || off < -OVER_M)
        wrong.push(`${at.place}/${at.object.id}: ${off?.toFixed(2) ?? 'nothing there'}`);
    }
    expect([...new Set(wrong)]).toEqual([]);
  }, 60_000);

  it('puts the backrest where it is drawn', async () => {
    const wrong: string[] = [];
    const seen = new Set<string>();
    for (const at of SEATS) {
      const { place, object, anchor, measure } = at;
      const { kind, kit, width, depth, height } = object;
      const key = [kind, kit, width, depth, height, anchor.surfaceY].join('/');
      if (measure.backM === null || seen.has(key)) continue;
      seen.add(key);
      const drawn = await seatGeometry(object);
      let ahead = (measure.lipM ?? 0) - 0.05;
      while (
        ahead > -1 &&
        (drawnAt(drawn, at, ahead) ?? 0) < anchor.surfaceY + REST.seat.backReadAtM
      )
        ahead -= 0.01;
      if (Math.abs(-ahead - measure.backM) > NEAR_M)
        wrong.push(
          `${place}/${object.id}: drawn ${(-ahead).toFixed(2)}, said ${measure.backM.toFixed(2)}`,
        );
    }
    expect(wrong).toEqual([]);
  });

  it('has both sofas of the glass house cut for a raccoon', () => {
    const sofas = GLASSHOUSE.objects.filter((o: InteriorObjectDef) => o.kind === 'sofa');
    expect(sofas.length).toBe(2);
    for (const sofa of sofas) {
      for (const seat of [0, 1]) {
        const measure = seatMeasure(sofa, seat);
        expect(measure !== undefined && !personSized(measure), sofa.id).toBe(true);
        expect(measure?.cushionM).toBeCloseTo(cut.cushionM, 2);
      }
    }
  });
});

describe('a seat cut for a person', () => {
  it('is nowhere', () => {
    const pieces = SEATS.filter(
      ({ object, measure }) => !cut.except.includes(object.kind) && personSized(measure),
    ).map(({ place, object }) => `${place}/${object.id}`);
    expect([...new Set(pieces)]).toEqual([]);
  });
});

describe('a stool drawn up to a counter', () => {
  /* On 24 December the longest legs had their shoes inside the kitchen island. */
  it('leaves room for his feet on its step', () => {
    const { on, roomM } = REST.seat.step;
    const tight: string[] = [];
    let atOne = 0;
    for (const { place, object, anchor } of SEATS) {
      if (!on.includes(object.kind)) continue;
      const [sin, cos] = [Math.sin(anchor.facing * DEG), Math.cos(anchor.facing * DEG)];
      for (const other of INTERIORS[place]?.objects ?? []) {
        if (other.kind !== 'counter' && other.kind !== 'bar-counter') continue;
        const turned = Math.round(other.rotation / 90) % 2 !== 0;
        const [halfX, halfZ] = turned
          ? [other.depth / 2, other.width / 2]
          : [other.width / 2, other.depth / 2];
        const [dx, dz] = [other.x - anchor.x, other.z - anchor.z];
        const reach = Math.abs(sin) * halfX + Math.abs(cos) * halfZ;
        const beside = Math.abs(dx * cos - dz * sin);
        const gap = dx * sin + dz * cos - reach;
        if (beside > Math.abs(cos) * halfX + Math.abs(sin) * halfZ || gap < 0 || gap > 1) continue;
        atOne += 1;
        if (gap < roomM - 1e-6) tight.push(`${place}/${object.id}: ${gap.toFixed(2)}`);
      }
    }
    expect(atOne).toBeGreaterThan(8);
    expect(tight).toEqual([]);
  });
});
