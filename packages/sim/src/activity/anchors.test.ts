import { describe, expect, it } from 'vitest';
import { SPORTS_CENTRE_STAND_IN as HALL, anchorKind, venueAnchors } from '@roomate/content';
import { aisleRoute, alongRoute, freeAnchor, routeLength } from './anchors.js';

describe('the stand-in sports centre', () => {
  it('is marked as the stand-in, for the place Lane 27 will provide', () => {
    expect(HALL.standIn).toBe(true);
    expect(HALL.placeRef).toBe('tower-quay/sports-centre');
  });

  it('provides every anchor the gym and the pool ask for', () => {
    const kinds = new Set(HALL.anchors.map((a) => anchorKind(a.id)));
    for (const kind of venueAnchors('sports-centre')) expect(kinds.has(kind), kind).toBe(true);
  });

  it('keeps every anchor inside the hall, with unique ids and no two on one spot', () => {
    const ids = HALL.anchors.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    const half = { x: HALL.hall.width / 2, z: HALL.hall.depth / 2 };
    for (const a of HALL.anchors) {
      for (const p of [a.approach, a.use]) {
        expect(Math.abs(p.x), a.id).toBeLessThan(half.x);
        expect(Math.abs(p.z), a.id).toBeLessThan(half.z);
      }
      for (const b of HALL.anchors) {
        if (a === b) continue;
        expect(Math.hypot(a.use.x - b.use.x, a.use.z - b.use.z), `${a.id} ${b.id}`).toBeGreaterThan(
          0.6,
        );
      }
    }
  });
});

describe('taking a station', () => {
  it('takes the first free one of a kind, and waits when all are taken', () => {
    const first = freeAnchor(HALL.anchors, 'treadmill', new Set());
    expect(first?.id).toBe('treadmill-1');
    const second = freeAnchor(HALL.anchors, 'treadmill', new Set(['treadmill-1']));
    expect(second?.id).toBe('treadmill-2');
    const none = freeAnchor(
      HALL.anchors,
      'treadmill',
      new Set(['treadmill-1', 'treadmill-2', 'treadmill-3']),
    );
    expect(none).toBeNull();
  });
});

describe('walking between stations', () => {
  it('goes out to an aisle, along, across the spine, and in', () => {
    const from = { x: -16, z: 6.4 };
    const to = { x: -12, z: -6.8 };
    const route = aisleRoute(HALL.aisles, HALL.spineX, from, to);
    expect(route[0]).toEqual(from);
    expect(route[route.length - 1]).toEqual(to);
    expect(route.some((p) => p.x === HALL.spineX)).toBe(true);
    /* Every leg runs along x or along z: no diagonal through the equipment. */
    for (let i = 1; i < route.length; i += 1) {
      const a = route[i - 1];
      const b = route[i];
      if (a === undefined || b === undefined) continue;
      expect(a.x === b.x || a.z === b.z).toBe(true);
    }
  });

  it('walks a path to its end and reports arriving', () => {
    const route = aisleRoute(HALL.aisles, HALL.spineX, { x: -9.6, z: 6.4 }, { x: -14.4, z: 6.4 });
    const length = routeLength(route);
    expect(alongRoute(route, length / 2).done).toBe(false);
    const end = alongRoute(route, length + 1);
    expect(end.done).toBe(true);
    expect(end.x).toBeCloseTo(-14.4);
  });
});
