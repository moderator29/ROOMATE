import { describe, expect, it } from 'vitest';
import {
  brandById,
  cafeMenu,
  cafeSeat,
  GREEN_BENCHES,
  GREEN_CAFE,
  GREEN_CAFE_NAME,
  GREEN_CAFE_ORDER,
  GREEN_CAFE_TABLES,
  greenCafeCounter,
  playerOrderSpot,
  GREEN_PATHS,
  GREEN_PLAN,
  GREEN_RINK,
  GREEN_SEAT,
  GREEN_TUBS,
  GREEN_WINTER,
  greenPoint,
  REST,
} from '@roomate/content';
import { isWalkable } from '@roomate/sim';
import { clearCameraFraction } from '@roomate/world';
import { padsOf, pressAt, TRACK_METRES, trackAt } from './tracks.ts';
import {
  BANDSTAND,
  cafePeople,
  ducksAt,
  floorAt,
  greenBeds,
  greenCameraBlockers,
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
    expect(GREEN_SEAT.top).toBe(REST.seat.cut.cushionM);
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

  it('lays a track along a slope, not through it', () => {
    /* Half way down the walk, where the rise is steepest. */
    const at = greenPoint([11, 0.2]);
    const mark = trackAt('paw', at.x, at.z, 0.3, 0.054).getAttribute('position');
    for (let i = 0; i < mark.count; i++) {
      expect(mark.getY(i) - groundAt(mark.getX(i), mark.getZ(i))).toBeCloseTo(0.054, 5);
    }
  });

  it('presses a foot in, stands snow up round it, and fits it on its square', () => {
    const pad = padsOf(0)[0];
    if (pad === undefined) throw new Error('A paw with no pads.');
    expect(pressAt(0, pad.x, pad.z).depth).toBe(1);
    expect(pressAt(0, pad.x + pad.rx + 0.012, pad.z).rim).toBeGreaterThan(0.4);
    for (const cell of [0, 1, 2, 3]) {
      const half = (cell < 3 ? TRACK_METRES.paw : TRACK_METRES.duck) / 2;
      for (let a = -1; a <= 1; a += 0.1) {
        for (const [x, z] of [
          [a, 1],
          [a, -1],
          [1, a],
          [-1, a],
        ] as const) {
          const edge = pressAt(cell, x * half, z * half);
          expect(edge.depth + edge.rim).toBeLessThan(0.02);
        }
      }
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

  it('lets him in off the deck, up to the counter and to every table', () => {
    /* Spreads out from the doors in steps of a hand, as his feet could. */
    const winter = greenObstacles(true);
    const step = 0.15;
    const open = new Set<string>();
    const next: [number, number][] = [[0, 7]];
    while (next.length > 0) {
      const [i, k] = next.pop() ?? [0, 0];
      const key = `${String(i)},${String(k)}`;
      const p = house().world(i * step, k * step);
      if (Math.abs(i) > 30 || k > 8 || k < -75 || open.has(key)) continue;
      if (!isWalkable(p.x, p.z, RADIUS, winter)) continue;
      open.add(key);
      next.push([i + 1, k], [i - 1, k], [i, k + 1], [i, k - 1]);
    }
    const reach = (x: number, z: number, within: number): boolean =>
      [...open].some((key) => {
        const [i = 0, k = 0] = key.split(',').map(Number);
        return Math.hypot(i * step - x, k * step - z) < within;
      });
    expect(reach(GREEN_CAFE_ORDER[0], GREEN_CAFE_ORDER[1], 0.2)).toBe(true);
    expect(reach(GREEN_CAFE.entry.at[0], GREEN_CAFE.entry.at[1], 0.2)).toBe(true);
    for (const table of GREEN_CAFE_TABLES)
      for (const side of ['left', 'right'] as const) {
        const [x, z] = cafeSeat(table, side).at;
        expect(reach(x, z, 0.75), `${table.id} ${side}`).toBe(true);
      }
  });

  it('takes an order where the shared counter looks for one, from a menu that is chalked up', () => {
    const slot = greenCafeCounter();
    const spot = playerOrderSpot(slot);
    const meant = house().world(GREEN_CAFE_ORDER[0], GREEN_CAFE_ORDER[1]);
    expect(Math.hypot(spot.x - meant.x, spot.z - meant.z)).toBeLessThan(0.01);
    const brand = brandById(slot.brandId);
    expect(brand?.name).toBe(GREEN_CAFE_NAME);
    expect(cafeMenu()).toHaveLength(4);
  });

  it('keeps the way in through the doors open for the camera, and the walls shut', () => {
    const blockers = greenCameraBlockers();
    const h = house();
    const crossing = (x: number): number => {
      const look = h.world(x, -1.6);
      const out = h.world(x, 2.8);
      return clearCameraFraction(
        blockers,
        { x: look.x, y: 1.4, z: look.z },
        { x: out.x - look.x, y: 1, z: out.z - look.z },
      );
    };
    expect(crossing(0)).toBe(1);
    expect(crossing(2.9)).toBeLessThan(0.6);
  });

  it('sits everyone in the cafe on a seat, and stands the keeper behind the counter', () => {
    const inside = cafePeople();
    for (const person of inside)
      if (person.activity === 'sitting') expect(person.seatY).toBe(GREEN_SEAT.top);
    const keeper = inside.find((person) => person.keeps === true);
    const at = house().local(keeper?.x ?? 0, keeper?.z ?? 0);
    const [, cz] = GREEN_CAFE.counter.at;
    expect(at.z).toBeLessThan(cz - GREEN_CAFE.counter.depth / 2);
  });

  it('sweeps a lane a tub can race: on the ice, clear of the hole, the islet, the deck and the bridge', () => {
    const { lane, hole, islet, boxes, boarding } = GREEN_RINK;
    const length = lane.reduce((sum, p, i) => {
      const q = lane[(i + 1) % lane.length] ?? p;
      return sum + Math.hypot(p.x - q.x, p.z - q.z);
    }, 0);
    expect(length).toBeGreaterThan(140);
    expect(length).toBeLessThan(160);
    for (const p of lane) {
      const half = p.width / 2;
      expect(shoreAt(p.x, p.z)).toBeLessThan(-half - 0.8);
      expect(Math.hypot(p.x - hole.x, p.z - hole.z)).toBeGreaterThan(hole.radius + half + 1);
      expect(Math.hypot(p.x - islet.x, p.z - islet.z)).toBeGreaterThan(islet.radius + half + 1);
      for (const box of boxes) {
        const dx = p.x - box.x;
        const dz = p.z - box.z;
        const x = Math.abs(dx * Math.cos(box.turn) - dz * Math.sin(box.turn)) - box.width / 2;
        const z = Math.abs(dx * Math.sin(box.turn) + dz * Math.cos(box.turn)) - box.depth / 2;
        expect(Math.hypot(Math.max(0, x), Math.max(0, z))).toBeGreaterThan(half + 0.8);
      }
    }
    const nearest = Math.min(...lane.map((p) => Math.hypot(p.x - hole.x, p.z - hole.z)));
    expect(nearest - hole.radius).toBeLessThan(4.5);
    expect(boarding).toHaveLength(4);
    for (const p of boarding) expect(wetAt(p.x, p.z) || shoreAt(p.x, p.z) < -1).toBe(true);
  });
});
