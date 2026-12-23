/**
 * Nobody is left sitting round nothing. At Number 4 the supper guests stayed
 * in their seats while the table between them was cleared for the lens.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FLAT_3B, HOME_INTERIORS, type InteriorObjectDef } from '@roomate/content';
import {
  keepSeatOf,
  seeThroughWalls,
  shownOf,
  stepForegroundFade,
  watchForeground,
} from './foregroundFade.ts';
import { standingOf } from './standing.ts';

const HOMES = { flat: FLAT_3B, ...HOME_INTERIORS };
const SEATS = new Set(['chair', 'stool', 'sofa', 'armchair', 'bed']);
const reach = (o: InteriorObjectDef): number => Math.hypot(o.width, o.depth) / 2;

describe.each(Object.entries(HOMES))('with company in %s', (_, home) => {
  const seats = home.objects.filter((o) => SEATS.has(o.kind) && (o.restAt?.length ?? 0) > 0);
  const tables = home.objects.filter((o) => o.kind === 'table');
  let stops: (() => void)[] = [];
  beforeAll(() => {
    stops = home.objects.map((o) => watchForeground(standingOf(o), () => undefined));
    stops.push(seeThroughWalls(home.walls.filter((wall) => wall.kind !== 'low')));
  });
  afterAll(() => {
    for (const stop of stops) stop();
  });

  it('keeps every seat somebody is on, and the table he sits at', () => {
    const cleared = new Set<string>();
    const guest = {};
    for (const seat of seats)
      for (const spot of seat.restAt ?? []) {
        keepSeatOf(guest, spot);
        const table = tables.find((o) => Math.hypot(o.x - spot.x, o.z - spot.z) < reach(o) + 0.35);
        const stays = [seat, ...(table === undefined ? [] : [table])];
        /* The player all round them, and the lens where it rests over him. */
        for (const [dx, dz] of [
          [-2, -2],
          [-1.2, -1.2],
          [-0.8, 0],
          [0, -0.8],
          [-2, -0.5],
          [-0.5, -2],
        ] as const) {
          const him = [spot.x + dx, 0, spot.z + dz] as const;
          const eye = [him[0] + 3.5, 2.6, him[2] + 3.5] as const;
          for (let i = 0; i < 40; i += 1) stepForegroundFade(eye, him, 1, 0.1);
          for (const one of stays) if ((shownOf(one.id) ?? 0) < 1) cleared.add(one.id);
        }
      }
    keepSeatOf(guest, null);
    expect([...cleared]).toEqual([]);
  });
});

it('sits somebody down at a table somewhere', () => {
  const at = Object.values(HOMES).flatMap((home) =>
    home.objects.filter(
      (o) =>
        SEATS.has(o.kind) &&
        (o.restAt ?? []).some((spot) =>
          home.objects.some(
            (t) => t.kind === 'table' && Math.hypot(t.x - spot.x, t.z - spot.z) < reach(t) + 0.35,
          ),
        ),
    ),
  );
  expect(at.length).toBeGreaterThan(6);
});
