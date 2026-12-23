import { describe, expect, it } from 'vitest';
import { FLAT_3B } from './flat-3b.js';
import { interactables, tagAnchor } from './types.js';
import type { ObjectDef, Rect } from './types.js';

const inside = (x: number, z: number, r: Rect): boolean =>
  x >= r.x[0] && x <= r.x[1] && z >= r.z[0] && z <= r.z[1];

const roomOf = (id: string) => FLAT_3B.rooms.find((r) => r.id === id);

/**
 * An object's footprint on the floor, after a right-angle turn. The same rule
 * the simulation's collision uses, so the two never disagree about where a
 * turned object actually is.
 */
const extent = (o: ObjectDef): { halfW: number; halfD: number } => {
  const turned = Math.round(o.rotation / 90) % 2 !== 0;
  return {
    halfW: (turned ? o.depth : o.width) / 2,
    halfD: (turned ? o.width : o.depth) / 2,
  };
};

describe('Flat 3B', () => {
  it('is the size the spec gives', () => {
    // The bigger plan (founder brief 974a6992): the east wing takes it to 18.
    expect(FLAT_3B.width).toBe(18);
    expect(FLAT_3B.depth).toBe(9);
    expect(FLAT_3B.cellSize).toBe(0.25);
  });

  it('divides into a whole number of grid cells', () => {
    expect((FLAT_3B.width / FLAT_3B.cellSize) % 1).toBe(0);
    expect((FLAT_3B.depth / FLAT_3B.cellSize) % 1).toBe(0);
  });

  it('gives every object a unique id', () => {
    const ids = FLAT_3B.objects.map((o) => o.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('keeps every object inside the flat', () => {
    for (const o of FLAT_3B.objects) {
      const { halfW, halfD } = extent(o);
      expect(o.x - halfW, `${o.id} runs off the west edge`).toBeGreaterThanOrEqual(-0.3);
      expect(o.x + halfW, `${o.id} runs off the east edge`).toBeLessThanOrEqual(
        FLAT_3B.width + 0.3,
      );
      expect(o.z - halfD, `${o.id} runs off the north edge`).toBeGreaterThanOrEqual(-0.3);
      expect(o.z + halfD, `${o.id} runs off the south edge`).toBeLessThanOrEqual(
        FLAT_3B.depth + 0.3,
      );
    }
  });

  it('puts every object in a room that exists, and in its own room', () => {
    for (const o of FLAT_3B.objects) {
      const room = roomOf(o.room);
      expect(room, `${o.id} names an unknown room`).toBeDefined();
      if (room) expect(inside(o.x, o.z, room), `${o.id} is outside ${o.room}`).toBe(true);
    }
  });

  it('gives every object with verbs somewhere to stand', () => {
    const withVerbs = FLAT_3B.objects.filter((o: ObjectDef) => o.verbs && o.verbs.length > 0);
    expect(withVerbs.length).toBeGreaterThan(0);
    for (const o of withVerbs) {
      expect(o.interactAt, `${o.id} has verbs but no interaction point`).toBeDefined();
    }
  });

  it('keeps interaction points clear of the object they belong to', () => {
    for (const o of FLAT_3B.objects) {
      if (!o.interactAt) continue;
      const { halfW, halfD } = extent(o);
      const dx = Math.abs(o.interactAt.x - o.x);
      const dz = Math.abs(o.interactAt.z - o.z);
      const clearOnX = dx > halfW;
      const clearOnZ = dz > halfD;
      expect(clearOnX || clearOnZ, `${o.id}'s interaction point is inside it`).toBe(true);
    }
  });

  it('puts interaction points within reach, under 1.2 m from the edge', () => {
    for (const o of FLAT_3B.objects) {
      if (!o.interactAt) continue;
      const { halfW, halfD } = extent(o);
      const dx = Math.max(0, Math.abs(o.interactAt.x - o.x) - halfW);
      const dz = Math.max(0, Math.abs(o.interactAt.z - o.z) - halfD);
      expect(Math.hypot(dx, dz), `${o.id}'s interaction point is too far`).toBeLessThanOrEqual(1.2);
    }
  });

  it('has a fridge that opens and closes, as the flat needs', () => {
    const fridge = FLAT_3B.objects.find((o) => o.id === 'fridge');
    expect(fridge).toBeDefined();
    expect(fridge?.verbs).toContain('open');
    expect(fridge?.verbs).toContain('close');
    expect(fridge?.interactAt).toBeDefined();
  });

  it('seats as many raccoons as it has places to appear', () => {
    expect(FLAT_3B.sleeps).toBe(FLAT_3B.spawnPoints.length);
  });

  it('gives one spawn point per bed in the flat, in the day rooms and apart', () => {
    expect(FLAT_3B.spawnPoints).toHaveLength(4);
    const dayRooms = ['hall', 'living', 'kitchen'].map(roomOf);
    for (const p of FLAT_3B.spawnPoints) {
      expect(
        dayRooms.some((room) => room !== undefined && inside(p.x, p.z, room)),
        `spawn ${String(p.x)},${String(p.z)} is in the hall, the living room or the kitchen`,
      ).toBe(true);
      /* A body's width from every other, so nobody starts inside a flatmate. */
      for (const q of FLAT_3B.spawnPoints) {
        if (q !== p) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(0.9);
      }
    }
  });

  it('keeps spawn points out of solid objects', () => {
    const solid = FLAT_3B.objects.filter((o) => o.solid);
    for (const p of FLAT_3B.spawnPoints) {
      for (const o of solid) {
        const overlapX = Math.abs(p.x - o.x) < o.width / 2 + 0.3;
        const overlapZ = Math.abs(p.z - o.z) < o.depth / 2 + 0.3;
        expect(overlapX && overlapZ, `spawn ${p.x},${p.z} sits in ${o.id}`).toBe(false);
      }
    }
  });

  it('keeps rooms from overlapping each other', () => {
    const rooms = FLAT_3B.rooms;
    for (let i = 0; i < rooms.length; i += 1) {
      for (let j = i + 1; j < rooms.length; j += 1) {
        const a = rooms[i];
        const b = rooms[j];
        if (!a || !b) continue;
        const overlapX = a.x[0] < b.x[1] && b.x[0] < a.x[1];
        const overlapZ = a.z[0] < b.z[1] && b.z[0] < a.z[1];
        expect(overlapX && overlapZ, `${a.id} overlaps ${b.id}`).toBe(false);
      }
    }
  });

  it('hangs an action tag above every object a player can act on', () => {
    const acted = interactables(FLAT_3B);
    expect(acted.length).toBeGreaterThan(5);
    for (const o of acted) {
      const tag = tagAnchor(o);
      expect(tag.x, `${o.id}'s tag drifted off it`).toBeCloseTo(o.x, 5);
      expect(tag.z, `${o.id}'s tag drifted off it`).toBeCloseTo(o.z, 5);
      expect(tag.y, `${o.id}'s tag is inside it`).toBeGreaterThan((o.elevation ?? 0) + o.height);
      expect(tag.y, `${o.id}'s tag floats away`).toBeLessThan((o.elevation ?? 0) + o.height + 0.6);
    }
  });

  it('furnishes every room in the flat', () => {
    for (const room of FLAT_3B.rooms) {
      const count = FLAT_3B.objects.filter((o) => o.room === room.id).length;
      expect(count, `${room.id} is empty`).toBeGreaterThanOrEqual(2);
    }
  });

  it('gives every room a floor to lay', () => {
    for (const room of FLAT_3B.rooms) {
      expect(['board', 'tile']).toContain(room.floor);
    }
  });

  it('only turns solid objects by right angles, as collision assumes', () => {
    for (const o of FLAT_3B.objects) {
      if (!o.solid) continue;
      expect(o.rotation % 90, `${o.id} is turned ${o.rotation} degrees`).toBe(0);
    }
  });

  it('stands on the interior kit: every wall between rooms full height', () => {
    expect(FLAT_3B.style).toBe('modern-home');
    // The only low walls are the upstands under the balcony's and the
    // terrace's glass rails: both are outside.
    const low = FLAT_3B.walls.filter((w) => w.kind === 'low').map((w) => w.id);
    expect([...low].sort()).toEqual(
      ['wall-east-terrace', 'wall-north-terrace', 'wall-south-balcony'].sort(),
    );
  });

  it('has a door from the corridor into every bedroom, the balcony and the bathroom', () => {
    const corridor = FLAT_3B.walls.find((w) => w.id === 'wall-corridor-south');
    expect(corridor?.openings?.map((o) => o.at)).toEqual([2.38, 5.86, 8.25, 10.64, 12.9]);
  });

  it('gives every roommate somewhere to sleep, the Boss Lady her own bed', () => {
    const beds = FLAT_3B.objects.filter((o) => o.kind === 'bed').map((o) => o.id);
    expect(beds).toEqual(expect.arrayContaining(['bed-a', 'bed-b', 'bed-c']));
    // Three beds and the Freeloader's sofa: the four the flat sleeps.
    expect(beds.length + 1).toBe(FLAT_3B.sleeps);
  });
});
