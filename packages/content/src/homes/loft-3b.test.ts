import { describe, expect, it } from 'vitest';
import { roomWays, wallFaces } from '../interior/wallFaces.js';
import { eveningShare, homeLightAt, lampAt, ROOM_LAMPS_DRAWN } from '../interior/shell.js';
import { INTERIORS } from '../building/index.js';
import { LOFT_PLACE, LOFT_UNIT, SEED_PLACES } from '../city/places.js';
import { HOME_BUDGET, HOME_FLAG, LOFT_3B, LOFT_CUT, loftIsHome } from './loft-3b.js';

const shell = LOFT_3B.shell;
if (shell === undefined) throw new Error('the loft has lost its shell');
const area = (r: { x: readonly [number, number]; z: readonly [number, number] }): number =>
  (r.x[1] - r.x[0]) * (r.z[1] - r.z[0]);
const room = (id: string) => {
  const found = LOFT_3B.rooms.find((r) => r.id === id);
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
};

describe('the loft’s plan', () => {
  it('has a living room two storeys high, with every window inside its wall', () => {
    const living = room('loft-living');
    expect(living.ceiling).toBeGreaterThan(5);
    for (const o of LOFT_3B.objects.filter((one) => one.kind === 'glazing')) {
      const own = LOFT_3B.rooms.find((r) => r.id === o.room);
      expect((o.elevation ?? 0) + o.height, o.id).toBeLessThan(own?.ceiling ?? shell.ceiling);
    }
  });

  it('fills 26 by 18 metres with rooms that never overlap', () => {
    expect(LOFT_3B.rooms.reduce((sum, r) => sum + area(r), 0)).toBeCloseTo(26 * 18, 5);
    for (const a of LOFT_3B.rooms) {
      for (const b of LOFT_3B.rooms) {
        if (a.id >= b.id) continue;
        const apart = a.x[1] <= b.x[0] || b.x[1] <= a.x[0] || a.z[1] <= b.z[0] || b.z[1] <= a.z[0];
        expect(apart, `${a.id} and ${b.id}`).toBe(true);
      }
    }
  });

  it('keeps the coordinator’s conditions: your own room, and a gallery 2.6 m wide', () => {
    expect(area(room('loft-yours'))).toBeGreaterThan(20);
    const gallery = room('loft-gallery');
    expect(gallery.z[1] - gallery.z[0]).toBeGreaterThanOrEqual(2.6 - 1e-9);
  });

  it('lets him walk from the hall to every room', () => {
    const ways = roomWays(LOFT_3B);
    const reached = new Set(['loft-hall']);
    for (let grew = true; grew;) {
      grew = false;
      for (const { rooms } of ways) {
        const [a, b] = rooms;
        if (reached.has(a) === reached.has(b)) continue;
        reached.add(a).add(b);
        grew = true;
      }
    }
    expect([...reached].sort()).toEqual(LOFT_3B.rooms.map((r) => r.id).sort());
  });

  it('starts everybody on clear floor in the living room', () => {
    const solid = LOFT_3B.objects.filter((o) => o.solid);
    for (const spot of LOFT_3B.spawnPoints) {
      for (const o of solid) {
        const turned = Math.round(o.rotation / 90) % 2 === 1;
        const w = turned ? o.depth : o.width;
        const d = turned ? o.width : o.depth;
        const clear = Math.abs(spot.x - o.x) > w / 2 + 0.3 || Math.abs(spot.z - o.z) > d / 2 + 0.3;
        expect(clear, `${String(spot.x)},${String(spot.z)} stands in ${o.id}`).toBe(true);
      }
    }
  });

  it('keeps his way through clear: from every door to the sofa, nothing on the floor in it', () => {
    /* The straight walks he makes most, as far as the edge of the big rug. */
    const walks = [
      { from: [6, 8.8], to: [5.4, 5.5] },
      { from: [2, 8.9], to: [3.6, 5.5] },
      { from: [9.9, 4.2], to: [7.7, 4.2] },
    ] as const;
    const onFloor = LOFT_3B.objects.filter(
      (o) => o.room === 'loft-living' && (o.elevation ?? 0) < 0.05 && o.height > 0.03,
    );
    const blocked = walks.flatMap(({ from, to }) =>
      Array.from({ length: 21 }, (_, i) => {
        const x = from[0] + ((to[0] - from[0]) * i) / 20;
        const z = from[1] + ((to[1] - from[1]) * i) / 20;
        return onFloor
          .filter((o) => {
            const turn = (o.rotation * Math.PI) / 180;
            const dx = x - o.x;
            const dz = z - o.z;
            const across = Math.abs(dx * Math.cos(turn) - dz * Math.sin(turn));
            const ahead = Math.abs(dx * Math.sin(turn) + dz * Math.cos(turn));
            return across < o.width / 2 + 0.2 && ahead < o.depth / 2 + 0.2;
          })
          .map((o) => o.id);
      }).flat(),
    );
    expect([...new Set(blocked)]).toEqual([]);
  });

  it('gives no two chairs at the long table the same make', () => {
    const chairs = LOFT_3B.objects.filter(
      (o) => o.room === 'loft-living' && o.kit?.startsWith('loft/chair-') === true,
    );
    expect(chairs.length).toBeGreaterThanOrEqual(4);
    expect(new Set(chairs.map((o) => o.kit)).size).toBe(chairs.length);
  });

  it('asks more of a bigger screen and never less', () => {
    const { upright, sideways, wide } = HOME_BUDGET;
    expect(upright.draws).toBeLessThan(sideways.draws);
    expect(sideways.draws).toBeLessThan(wide.draws);
    expect(upright.triangles).toBeLessThan(sideways.triangles);
    expect(sideways.triangles).toBeLessThan(wide.triangles);
  });

  it('cuts seats to a raccoon and leaves their length alone', () => {
    const sofa = LOFT_3B.objects.find((o) => o.id === 'loft-sofa');
    const seats = sofa?.restAt ?? [];
    expect(seats).toHaveLength(3);
    for (const seat of seats) expect(seat.surfaceY).toBe(LOFT_CUT.seat);
    expect(sofa?.width).toBeGreaterThanOrEqual(LOFT_CUT.perSitter * 3);
    const xs = seats.map((s) => s.x).sort((a, b) => a - b);
    expect((xs[1] ?? 0) - (xs[0] ?? 0)).toBeGreaterThanOrEqual(LOFT_CUT.perSitter);
  });
});

describe('the loft in the world', () => {
  it('has an address that ends in its stable id, and points at itself', () => {
    expect(LOFT_UNIT.endsWith('/loft-3b')).toBe(true);
    expect(LOFT_PLACE.venue?.ref).toBe(LOFT_3B.id);
    expect(LOFT_PLACE.line.split(' ').length).toBeLessThanOrEqual(12);
  });

  it('can open for players on their own before it opens for a shared flat', () => {
    expect([loftIsHome(false, 'flat'), loftIsHome(true, 'flat')]).toEqual([false, false]);
    expect([loftIsHome(false, 'alone'), loftIsHome(true, 'alone')]).toEqual([true, false]);
    expect([loftIsHome(false, 'everyone'), loftIsHome(true, 'everyone')]).toEqual([true, true]);
  });

  it('is offered to nobody while the flag is on the flat', () => {
    const live = HOME_FLAG.live !== 'flat';
    expect(SEED_PLACES.some((place) => place.id === LOFT_UNIT)).toBe(live);
    expect(LOFT_UNIT in INTERIORS).toBe(live);
  });
});

describe('a home’s walls, face by face', () => {
  const faces = wallFaces(LOFT_3B);

  it('gives each room its own treatment on a shared wall', () => {
    const shared = faces.filter((f) => f.wall.id.startsWith('loft-day-south'));
    const living = shared.find((f) => f.room === 'loft-living');
    const hall = shared.find((f) => f.room === 'loft-hall');
    expect(living?.treatment).toBe('old-brick');
    expect(hall?.treatment).toBe('forest-paint');
  });

  it('faces the street on the outside of every outer wall', () => {
    const outside = faces.filter((f) => f.room === null).map((f) => f.wall.id);
    for (const side of ['north', 'west', 'south']) {
      expect(outside.some((id) => id.startsWith(`loft-${side}`))).toBe(true);
    }
  });

  it('keeps every doorway where the plan has it, on both faces', () => {
    const wall = LOFT_3B.walls.find((w) => w.id === 'loft-private');
    const planned = (wall?.openings ?? []).map((o) => (wall?.from[0] ?? 0) + o.at);
    for (const side of [true, false]) {
      const found = faces
        .filter((f) => f.wall.id.startsWith('loft-private+') === side)
        .filter((f) => /^loft-private[+-]/.test(f.wall.id))
        .flatMap((f) => (f.wall.openings ?? []).map((o) => f.wall.from[0] + o.at))
        .sort((a, b) => a - b);
      expect(found).toHaveLength(planned.length);
      found.forEach((x, i) => expect(x).toBeCloseTo(planned[i] ?? 0, 5));
    }
  });
});

describe('a home’s light by the hour', () => {
  it('is all day at noon, all evening at night, and never jumps between', () => {
    expect(eveningShare(12)).toBe(0);
    expect(eveningShare(22)).toBe(1);
    expect(eveningShare(3)).toBe(1);
    for (let h = 0; h < 24; h += 0.05) {
      expect(Math.abs(eveningShare(h + 0.05) - eveningShare(h))).toBeLessThan(0.05);
    }
  });

  it('turns the sun down and the lamps up', () => {
    expect(homeLightAt(shell, 21).key.intensity).toBeLessThan(
      homeLightAt(shell, 12).key.intensity / 4,
    );
    /* All but the one that stands for daylight come round off the walls. */
    for (const lamp of shell.light.lamps.filter((l) => l.id !== 'window'))
      expect(lampAt(lamp, 21)).toBeGreaterThan(lampAt(lamp, 12));
  });

  it('never asks one room for more lamps than are drawn', () => {
    for (const r of LOFT_3B.rooms) {
      expect(shell.light.lamps.filter((l) => l.room === r.id).length).toBeLessThanOrEqual(
        ROOM_LAMPS_DRAWN,
      );
    }
  });
});
