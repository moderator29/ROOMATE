import { BoxGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import {
  GREEN_BENCHES,
  GREEN_PATHS,
  GREEN_PLAN,
  GREEN_SEAT,
  GREEN_TUBS,
  GREEN_WINTER,
  greenPoint,
} from '@roomate/content';
import { isWalkable } from '@roomate/sim';
import { layTexture } from './build.ts';
import {
  BANDSTAND,
  ducksAt,
  floorAt,
  greenBeds,
  greenObstacles,
  greenPeople,
  greenPlumes,
  greenTrees,
  groundAt,
  HOLE,
  house,
  LOOP,
  patrolAt,
  pathDistance,
  QUEUE,
  queueAt,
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

  it('follows the season: flowers and picnics in summer, the band and the snow raccoon in winter', () => {
    const species = (winter: boolean): Set<string> =>
      new Set(greenBeds(winter).map((p) => p.species));
    expect(species(false).has('lavender')).toBe(true);
    expect(species(true).has('lavender')).toBe(false);
    expect(species(true).has('hydrangea')).toBe(false);
    const onStage = (winter: boolean): number =>
      greenPeople(winter).filter((p) => p.floorY === BANDSTAND.floor).length;
    expect(onStage(false)).toBe(0);
    expect(onStage(true)).toBe(GREEN_WINTER.band.length);
    expect(greenPlumes(true).length).toBeGreaterThan(greenPlumes(false).length);
    const built = greenPoint(GREEN_WINTER.snowcoon.at);
    expect(isWalkable(built.x, built.z, RADIUS, greenObstacles(true))).toBe(false);
    expect(isWalkable(built.x, built.z, RADIUS, greenObstacles(false))).toBe(true);
  });

  it('leaves the walk and the lake path open in winter too', () => {
    const winter = greenObstacles(true);
    for (const p of [...WALK.slice(20), ...LOOP]) {
      expect(isWalkable(p.x, p.z, RADIUS, winter)).toBe(true);
    }
  });

  it('keeps the skating tubs out of the ducks’ hole, on the ice and off the deck', () => {
    const b = GREEN_PLAN.boathouse;
    for (const t of TIMES) {
      GREEN_TUBS.forEach((_, i) => {
        const tub = tubAt(i, t, true);
        expect(Math.hypot(tub.x - HOLE.x, tub.z - HOLE.z)).toBeGreaterThan(HOLE.radius + 1);
        expect(shoreAt(tub.x, tub.z)).toBeLessThan(-1);
        const l = house().local(tub.x, tub.z);
        expect(Math.abs(l.x) < b.deck.width / 2 + 1 && l.z < b.deck.depth + 1).toBe(false);
      });
    }
  });

  it('cuts the hole in the lake, clear of the shore', () => {
    expect(shoreAt(HOLE.x, HOLE.z)).toBeLessThan(-HOLE.radius);
  });

  it('runs one bath, one queue, and the same ducks for ever', () => {
    let before = queueAt(0);
    expect(before.length).toBe(GREEN_WINTER.queue.ducks);
    for (let t = 0.1; t < GREEN_WINTER.queue.turn * GREEN_WINTER.queue.ducks * 1.1; t += 0.1) {
      const now = queueAt(t);
      expect(now.filter((d) => d.doing === 'bathing').length).toBeLessThanOrEqual(1);
      now.forEach((duck, i) => {
        const was = before[i];
        if (was === undefined) throw new Error('A duck went missing.');
        /* Nobody jumps: a tenth of a second is never more than half a metre. */
        expect(
          Math.hypot(duck.x - was.x, duck.z - was.z),
          `duck ${String(i)} at ${String(t)}`,
        ).toBeLessThan(0.5);
      });
      before = now;
    }
  });

  it('has room for the whole queue on its line', () => {
    const { ducks, apart } = GREEN_WINTER.queue;
    let long = 0;
    QUEUE.forEach((p, i) => {
      const next = QUEUE[i + 1];
      if (next !== undefined) long += Math.hypot(next.x - p.x, next.z - p.z);
    });
    expect(0.5 + (ducks - 2) * apart).toBeLessThan(long);
  });

  it('keeps the queue a queue: waiting ducks never stand on each other', () => {
    for (const t of TIMES) {
      const waiting = queueAt(t).filter((d) => d.doing === 'waiting');
      waiting.forEach((a, i) => {
        for (const b of waiting.slice(i + 1))
          expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.45);
      });
    }
  });

  it('names every path once, short enough for a direction', () => {
    const names = GREEN_PATHS.map((path) => path.name);
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) expect(name.length).toBeLessThanOrEqual(16);
  });

  it('joins every path to the loop, and closes the loop', () => {
    const loop = GREEN_PATHS.find((path) => path.kind === 'loop')?.points ?? [];
    expect(loop[0]).toEqual(loop[loop.length - 1]);
    for (const path of GREEN_PATHS) {
      if (path.kind === 'loop') continue;
      const ends = [path.points[0], path.points[path.points.length - 1]];
      expect(
        ends.some((end) => loop.some((p) => p.x === end?.x && p.z === end.z)),
        path.name,
      ).toBe(true);
    }
  });

  it('lets a raccoon walk the jetty line, from the loop over the deck to its end', () => {
    const line = GREEN_PATHS.find((path) => path.kind === 'jetty')?.points ?? [];
    for (let i = 0; i < line.length - 1; i++) {
      const a = line[i] ?? { x: 0, z: 0 };
      const b = line[i + 1] ?? a;
      for (let t = 0; t <= 1; t += 0.05) {
        const at = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
        expect(isWalkable(at.x, at.z, RADIUS, obstacles), `${String(i)} ${t.toFixed(2)}`).toBe(
          true,
        );
      }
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
