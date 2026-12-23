import { describe, expect, it } from 'vitest';
import {
  AIRPORT_CROWD,
  CHARACTERS,
  GREEN_CRATE_CROWD,
  LONG_NIGHT_CROWD,
  MARKET_HALL_CROWD,
  MEND_CROWD,
  PEOPLE_PLACEMENT,
  isFlatmate,
  strangerFor,
  type PlaceCrowdDef,
} from '@roomate/content';
import { insideObject, placeVisitors } from './crowdPlan.ts';

const CROWDS: readonly [string, PlaceCrowdDef][] = [
  ['the Mend', MEND_CROWD],
  ['the airport', AIRPORT_CROWD],
  ['the market hall', MARKET_HALL_CROWD],
  ['the Green Crate', GREEN_CRATE_CROWD],
  ['the Long Night', LONG_NIGHT_CROWD],
];

describe.each(CROWDS)('the people in %s', (_, crowd) => {
  const placed = placeVisitors(crowd);

  it('never puts two visitors on one seat', () => {
    const seats = placed.flatMap((p) => (p.kind === 'seat' ? [`${p.objectId}#${p.seat}`] : []));
    expect(new Set(seats).size).toBe(seats.length);
  });

  it('only stands a visitor when every seat they would take is full', () => {
    const objects = new Map(crowd.interior.objects.map((o) => [o.id, o] as const));
    const taken = new Set(
      placed.flatMap((p) => (p.kind === 'seat' ? [`${p.objectId}#${p.seat}`] : [])),
    );
    for (const p of placed) {
      if (p.kind !== 'stand') continue;
      for (const id of p.visitor.seats) {
        const anchors = objects.get(id)?.restAt ?? [];
        anchors.forEach((_, i) => expect(taken.has(`${id}#${i}`)).toBe(true));
      }
    }
  });

  it('keeps standing visitors spaced, and out of the furniture', () => {
    const standing = [
      ...crowd.posted.map((p) => ({ x: p.x, z: p.z })),
      ...placed.flatMap((p) => (p.kind === 'stand' ? [{ x: p.x, z: p.z }] : [])),
    ];
    for (const p of placed) {
      if (p.kind !== 'stand') continue;
      const others = standing.filter((o) => o.x !== p.x || o.z !== p.z);
      const near = others.filter(
        (o) => Math.hypot(o.x - p.x, o.z - p.z) < PEOPLE_PLACEMENT.indoor.radius,
      );
      expect(near.length).toBeLessThan(PEOPLE_PLACEMENT.indoor.maxNear + 1);
      for (const o of crowd.interior.objects) {
        if (o.solid) expect(insideObject(o, p.x, p.z, 0), `${p.visitor.id} in ${o.id}`).toBe(false);
      }
    }
  });

  it('seats every visitor that names a seat object which exists', () => {
    const ids = new Set(crowd.interior.objects.map((o) => o.id));
    for (const v of crowd.visitors) for (const id of v.seats) expect(ids.has(id), id).toBe(true);
  });
});

describe('a seat before standing', () => {
  it('leaves a seat between strangers while it can, then fills in', () => {
    const bench = MEND_CROWD.interior.objects.find((o) => o.id === 'mend-bench-front');
    const anchors = bench?.restAt ?? [];
    const crowd: PlaceCrowdDef = {
      ...MEND_CROWD,
      walkers: [],
      visitors: anchors.map((_, i) => ({
        id: `v${i}`,
        model: 'student',
        seats: ['mend-bench-front'],
      })),
    };
    const seats = placeVisitors(crowd).flatMap((p) => (p.kind === 'seat' ? [p.seat] : []));
    expect(seats.length).toBe(anchors.length);
    /* The first two never sit side by side. */
    expect(Math.abs((seats[0] ?? 0) - (seats[1] ?? 0))).toBeGreaterThan(1);
  });

  it('puts the gate passengers in seats, at least eight of them', () => {
    const seated = placeVisitors(AIRPORT_CROWD).filter(
      (p) => p.kind === 'seat' && p.objectId.startsWith('air-gate-row'),
    );
    expect(seated.length).toBeGreaterThanOrEqual(8);
  });
});

describe('nobody meets their twin', () => {
  it('keeps a crowd model that is not the player', () => {
    expect(strangerFor('caretaker', 'boss')).toBe('caretaker');
  });
  it('stands someone else in for the player’s own raccoon', () => {
    expect(strangerFor('cook', 'cook')).toBe('caretaker');
    expect(strangerFor('caretaker', 'caretaker')).toBe('student');
  });
  it('never gives a stranger the face of somebody he lives with, nor his own', () => {
    for (const { id: model } of CHARACTERS) {
      for (const { id: player } of CHARACTERS) {
        const drawn = strangerFor(model, player);
        expect(isFlatmate(drawn), `${model} drawn as ${drawn}`).toBe(false);
        expect(drawn).not.toBe(player);
      }
    }
  });
});
