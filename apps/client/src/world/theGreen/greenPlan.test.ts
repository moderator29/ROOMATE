import { BoxGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import {
  GREEN_BENCHES,
  GREEN_PATHS,
  GREEN_PLAN,
  GREEN_SEAT,
  GREEN_TUBS,
  greenPoint,
} from '@roomate/content';
import { isWalkable } from '@roomate/sim';
import { layTexture } from './build.ts';
import {
  ducksAt,
  floorAt,
  greenBeds,
  greenObstacles,
  greenPeople,
  greenTrees,
  groundAt,
  house,
  LOOP,
  patrolAt,
  pathDistance,
  shoreAt,
  tubAt,
  WALK,
  wetAt,
} from './greenPlan.ts';

const RADIUS = 0.3;
const TIMES = Array.from({ length: 160 }, (_, i) => i * 3.1);

describe('The Green', () => {
  const obstacles = greenObstacles();

  it('lands a raccoon on the rise, on dry ground, able to move', () => {
    const { x, z } = GREEN_PLAN.arrival;
    expect(isWalkable(x, z, RADIUS, obstacles)).toBe(true);
    expect(groundAt(x, z)).toBeGreaterThan(2.4);
  });

  it('can be walked from the arrival all the way round the lake', () => {
    const from = WALK.filter((p) => greenPoint([-3, 0]).x > p.x);
    expect(from.length).toBeGreaterThan(20);
    for (const p of [...from, ...LOOP]) {
      expect(isWalkable(p.x, p.z, RADIUS, obstacles), `${String(p.x)}, ${String(p.z)}`).toBe(true);
    }
  });

  it('keeps him out of the lake but lets him onto the deck', () => {
    const middle = greenPoint([80, 5]);
    expect(wetAt(middle.x, middle.z)).toBe(true);
    expect(isWalkable(middle.x, middle.z, RADIUS, obstacles)).toBe(false);
    const deck = house().world(0, 1.4);
    expect(isWalkable(deck.x, deck.z, RADIUS, obstacles)).toBe(true);
    expect(floorAt(deck.x, deck.z)).toBe(GREEN_PLAN.boathouse.floor);
  });

  it('keeps every tub and duck afloat and clear of the boathouse and its deck', () => {
    const b = GREEN_PLAN.boathouse;
    for (const t of TIMES) {
      const afloat = [
        ...GREEN_TUBS.map((_, i) => ({ ...tubAt(i, t), room: 1 })),
        ...ducksAt(t).map((d) => ({ ...d, room: 0.2 })),
      ];
      for (const at of afloat) {
        expect(shoreAt(at.x, at.z)).toBeLessThan(-0.7 - at.room);
        const l = house().local(at.x, at.z);
        const onDeck =
          Math.abs(l.x) < b.deck.width / 2 + at.room &&
          l.z < b.deck.depth + at.room &&
          l.z > -b.depth;
        expect(onDeck).toBe(false);
      }
    }
  });

  it('keeps the patrol on the path', () => {
    for (const t of TIMES) {
      for (const duck of patrolAt(t)) {
        expect(pathDistance(duck.x, duck.z)).toBeLessThan(GREEN_PLAN.walk.width / 2);
      }
    }
  });

  it('stands and seats everyone on something', () => {
    for (const person of greenPeople()) {
      expect(wetAt(person.x, person.z)).toBe(false);
      expect(Math.abs(person.floorY - floorAt(person.x, person.z))).toBeLessThan(0.25);
    }
    expect(GREEN_SEAT.top).toBe(0.3);
    expect(GREEN_SEAT.depth).toBeLessThanOrEqual(0.4);
  });

  it('plants nothing in the water or on a path', () => {
    for (const tree of greenTrees()) {
      expect(shoreAt(tree.x, tree.z), tree.id).toBeGreaterThan(0.5);
      expect(pathDistance(tree.x, tree.z), tree.id).toBeGreaterThan(1.5);
    }
    for (const plant of greenBeds()) {
      expect(pathDistance(plant.x, plant.z), plant.id).toBeGreaterThan(1.1);
    }
    for (const bench of GREEN_BENCHES) {
      const p = greenPoint(bench.at);
      expect(pathDistance(p.x, p.z)).toBeGreaterThan(1);
    }
  });

  it('names every path once', () => {
    const names = GREEN_PATHS.map((path) => path.name);
    expect(new Set(names).size).toBe(names.length);
    for (const path of GREEN_PATHS) {
      expect(path.name.length).toBeGreaterThan(3);
      expect(path.points.length).toBeGreaterThan(1);
    }
  });
});

describe('layTexture', () => {
  it('covers the same metres per tile on every face, whatever the size of the piece', () => {
    const box = new BoxGeometry(6, 2, 4);
    layTexture(box, 2);
    const uv = box.getAttribute('uv');
    const span = (face: number, pick: 'getX' | 'getY'): number => {
      const values = [0, 1, 2, 3].map((n) => uv[pick](face * 4 + n));
      return Math.max(...values) - Math.min(...values);
    };
    /* Faces in three's order: +x, -x, +y, -y, +z, -z. */
    expect([span(0, 'getX'), span(0, 'getY')]).toEqual([2, 1]);
    expect([span(2, 'getX'), span(2, 'getY')]).toEqual([3, 2]);
    expect([span(4, 'getX'), span(4, 'getY')]).toEqual([3, 1]);
  });
});
