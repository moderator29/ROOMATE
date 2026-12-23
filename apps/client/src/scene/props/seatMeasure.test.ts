/**
 * What `seatMeasure` says of a seat is what is drawn, and new seats are cut
 * for a raccoon.
 *
 * Ruled on 22 December, after the founder's picture of a sitter on a sofa's
 * lip with his feet in the air: the cushion about 0.30 m high and 0.35 m
 * deep. The homes and public places built before that are listed here until
 * they are recut; a place that is not on the list may not ship a seat cut
 * for a person, and one that has been recut must come off it.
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
  'beanbag',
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

/** Place and kind, built before the ruling and still to be recut by whoever owns the place. */
const TO_RECUT: readonly string[] = [
  'block-a/tern-house sofa',
  'f12/12a armchair',
  'f12/12a chair',
  'f12/12a sofa',
  'f3/flat-3b chair',
  'f3/flat-3b sofa',
  'fern-close/glasshouse armchair',
  'fern-close/glasshouse chair',
  'fern-close/number-9 chair',
  'number-4/f0 armchair',
  'number-4/f0 chair',
  'number-4/f0 sofa',
  'number-4/f1 chair',
  'number-4/f1 sofa',
  'block-a/tern-house armchair',
  'f3/flat-3b armchair',
  'f3/flat-3b pouf',
  'fairlight-square/the-long-night armchair',
  'fern-close/number-9 armchair',
  'fern-close/number-9 sofa',
  'number-4/f1 armchair',
  'tower-quay/keyhole-lettings office-chair',
  'block-a/tern-house waiting-bench',
  'block-i/the-mend exam-stool',
  'fairlight-square/the-deep-end banquette',
  'fairlight-square/the-long-night banquette',
  'fairlight-square/the-long-night beanbag',
  'number-4/f1 beanbag',
  'tower-quay/keyhole-lettings waiting-bench',
];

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
      while (ahead > -1 && (drawnAt(drawn, at, ahead) ?? 0) < anchor.surfaceY + 0.15) ahead -= 0.01;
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
  it('is nowhere but on the pieces still waiting to be recut', () => {
    const pieces = new Set(
      SEATS.filter(
        ({ object, measure }) => !cut.except.includes(object.kind) && personSized(measure),
      ).map(({ place, object }) => `${place.split('/').slice(-2).join('/')} ${object.kind}`),
    );
    expect([...pieces].sort()).toEqual([...TO_RECUT].sort());
  });
});
