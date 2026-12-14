import { describe, expect, it } from 'vitest';
import { FLAT_3B } from '../apartment/flat-3b.js';
import { INTERIORS } from '../building/index.js';
import {
  KIND_POINTS,
  KINDS_WITH_A_SEAT,
  POINT_TUNING,
  PROPOSED_POINTS,
  pointsOfKind,
} from './kindPoints.js';

describe('interaction points by furniture kind', () => {
  it('EVERY KIND WITH A SEAT HAS A SEAT POINT', () => {
    for (const kind of KINDS_WITH_A_SEAT) {
      const seats = pointsOfKind(kind).filter((point) => point.use === 'seat');
      expect(seats.length, `${kind} is something to sit on and declares no seat`).toBeGreaterThan(
        0,
      );
    }
  });

  it('every kind somebody has already sat on by hand is in the list', () => {
    const interiors = [FLAT_3B, ...Object.values(INTERIORS)];
    for (const interior of interiors) {
      for (const object of interior.objects) {
        const sat = object.restAt?.some((anchor) => anchor.pose === 'sit') ?? false;
        if (sat)
          expect(KINDS_WITH_A_SEAT, `${object.kind} in ${interior.id}`).toContain(object.kind);
        const lain = object.restAt?.some((anchor) => anchor.pose === 'lie') ?? false;
        if (lain) {
          expect(
            pointsOfKind(object.kind).some((point) => point.use === 'lie'),
            `${object.kind} in ${interior.id} is lain on and declares no lie point`,
          ).toBe(true);
        }
      }
    }
  });

  it('every seat in the table is in the list the test reads', () => {
    for (const [kind, points] of Object.entries(KIND_POINTS)) {
      if (points.some((point) => point.use === 'seat')) {
        expect(KINDS_WITH_A_SEAT.map(String), kind).toContain(kind);
      }
    }
  });

  it('a held point has a surface, and a row leaves room for a body', () => {
    for (const [kind, points] of [
      ...Object.entries(KIND_POINTS),
      ...Object.entries(PROPOSED_POINTS),
    ]) {
      for (const point of points) {
        if (point.use === 'seat' || point.use === 'lie') {
          const surface = point.surfaceOfHeight ?? point.surfaceY;
          expect(surface, `${kind} ${point.use}`).toBeDefined();
          expect(surface ?? 0, `${kind} ${point.use}`).toBeGreaterThan(0);
        }
        if (point.row !== undefined) {
          expect(point.row.pitch, kind).toBeGreaterThanOrEqual(POINT_TUNING.minSeatSpacing);
        }
        expect(Math.abs(point.u), kind).toBeLessThanOrEqual(1);
        expect(Math.abs(point.v), kind).toBeLessThanOrEqual(1);
      }
    }
  });

  it('keys the game’s table to the one list of kinds, and proposes the rest', () => {
    for (const piece of Object.keys(PROPOSED_POINTS)) {
      expect(Object.keys(KIND_POINTS), `${piece} is proposed and already a kind`).not.toContain(
        piece,
      );
    }
  });

  it('covers every use the directive names', () => {
    const uses = new Set(
      [...Object.values(KIND_POINTS), ...Object.values(PROPOSED_POINTS)].flatMap((points) =>
        points.map((p) => p.use),
      ),
    );
    expect([...uses].sort()).toEqual(
      ['cook', 'lean', 'lie', 'seat', 'swim-entry', 'wash', 'watch'].sort(),
    );
  });
});
