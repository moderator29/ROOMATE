/**
 * Every door and every way in every interior, narrowest first.
 *
 *   pnpm exec tsx tools/rooms/measure-ways.ts [interior id ...]
 *
 * A way is measured on what he collides with. For everywhere there is to go
 * in a room (what he uses, every seat, the middle of every room) the widest
 * way there from the front door is found, and its narrowest place is told:
 * between which two things, how wide, and how many errands go through it.
 * `off the ways` are gaps nobody has to walk that he can still walk into.
 */

import {
  INTERIORS,
  INTERIOR_KIT,
  MOVEMENT,
  type InteriorDef,
  type WallDef,
} from '../../packages/content/src/index.ts';
import { pointsIn } from '../../packages/sim/src/index.ts';
import type { Bounds } from '../../packages/sim/src/world/collision.ts';
import { buildObstacles } from '../../packages/sim/src/world/obstacles.ts';

/** The widest raccoon as drawn, arms hanging, and a hand's room beside him, in metres. */
const WIDEST = 0.85;
const HAND = 0.1;
const DOOR = { wide: 1, tall: 2.1 } as const;
const AISLE = 1.3;
const STEP = 0.05;
/** Close to what he came for he stands against it: the last of the way is not one. */
const AT_IT = 0.75;

const gapOf = (a: Bounds, b: Bounds): number =>
  Math.hypot(
    Math.max(a.minX - b.maxX, b.minX - a.maxX, 0),
    Math.max(a.minZ - b.maxZ, b.minZ - a.maxZ, 0),
  );
const awayFrom = (x: number, z: number, b: Bounds): number =>
  Math.hypot(Math.max(b.minX - x, x - b.maxX, 0), Math.max(b.minZ - z, z - b.maxZ, 0));

interface Way {
  readonly wide: number;
  readonly between: string;
  readonly x: number;
  readonly z: number;
  errands: number;
}

/** The piece a solid is, or undefined for a stretch of wall. */
function pieceOf(home: InteriorDef, b: Bounds): InteriorDef['objects'][number] | undefined {
  const [x, z] = [(b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2];
  const [w, d] = [b.maxX - b.minX, b.maxZ - b.minZ];
  return home.objects.find(
    (o) =>
      Math.hypot(o.x - x, o.z - z) < 0.03 &&
      Math.min(
        Math.abs(o.width - w) + Math.abs(o.depth - d),
        Math.abs(o.width - d) + Math.abs(o.depth - w),
      ) < 0.05,
  );
}

function measure(home: InteriorDef): void {
  const obstacles = buildObstacles(home);
  const edge = 0.05;
  const boxes: Bounds[] = [
    ...obstacles.boxes.filter((b) => !/door/.test(pieceOf(home, b)?.kind ?? '')),
    { minX: -1, maxX: 0, minZ: -1, maxZ: home.depth + 1 },
    { minX: home.width, maxX: home.width + 1, minZ: -1, maxZ: home.depth + 1 },
    { minX: -1, maxX: home.width + 1, minZ: -1, maxZ: 0 },
    { minX: -1, maxX: home.width + 1, minZ: home.depth, maxZ: home.depth + 1 },
  ];
  const nameOf = (b: Bounds): string => pieceOf(home, b)?.id ?? 'wall';
  const [nx, nz] = [Math.floor(home.width / STEP) + 1, Math.floor(home.depth / STEP) + 1];
  const room = new Float32Array(nx * nz);
  for (let i = 0; i < nx; i += 1)
    for (let j = 0; j < nz; j += 1) {
      let least = Infinity;
      for (const b of boxes) least = Math.min(least, awayFrom(i * STEP, j * STEP, b));
      room[i * nz + j] = least;
    }

  /* The widest way from the door to every cell: a flood that always takes the roomiest cell next. */
  const door = home.spawnPoints[0];
  if (door === undefined) return;
  const best = new Float32Array(nx * nz).fill(-1);
  const from = new Int32Array(nx * nz).fill(-1);
  const buckets: number[][] = [];
  const put = (cell: number, wide: number): void => {
    (buckets[Math.round(wide * 200)] ??= []).push(cell);
  };
  /* From the roomiest floor within a step or two of where he is put down. */
  let start = Math.round(door.x / STEP) * nz + Math.round(door.z / STEP);
  for (let di = -20; di <= 20; di += 1)
    for (let dj = -20; dj <= 20; dj += 1) {
      const [i, j] = [Math.round(door.x / STEP) + di, Math.round(door.z / STEP) + dj];
      if (i < 0 || j < 0 || i >= nx || j >= nz || Math.hypot(di, dj) * STEP > 1) continue;
      if ((room[i * nz + j] ?? 0) > (room[start] ?? 0)) start = i * nz + j;
    }
  best[start] = 5;
  put(start, 5);
  for (let level = buckets.length - 1; level >= 0; level -= 1) {
    const now = buckets[level];
    if (now === undefined) continue;
    while (now.length > 0) {
      const cell = now.pop() ?? 0;
      if (Math.round((best[cell] ?? 0) * 200) !== level) continue;
      const [i, j] = [Math.floor(cell / nz), cell % nz];
      for (const [di, dj] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ] as const) {
        const [a, b] = [i + di, j + dj];
        if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
        const next = a * nz + b;
        const wide = Math.min(best[cell] ?? 0, room[next] ?? 0);
        if (wide <= (best[next] ?? 0) + 1e-6 || wide <= 0) continue;
        best[next] = wide;
        from[next] = cell;
        put(next, wide);
      }
    }
  }

  const goals = [
    ...home.objects.flatMap((o) =>
      o.interactAt === undefined ? [] : [{ id: o.id, reach: 0.6, ...o.interactAt }],
    ),
    ...pointsIn(home.objects).map((p) => ({ id: p.id, reach: 0.6, ...p.approach })),
    ...home.rooms.map((r) => ({
      id: r.id,
      reach: Math.min(r.x[1] - r.x[0], r.z[1] - r.z[0]) / 2,
      x: (r.x[0] + r.x[1]) / 2,
      z: (r.z[0] + r.z[1]) / 2,
    })),
  ];
  const ways = new Map<string, Way>();
  const inDoor = (x: number, z: number): boolean =>
    home.walls.some((wall) => {
      const alongX = Math.abs(wall.to[0] - wall.from[0]) > Math.abs(wall.to[1] - wall.from[1]);
      const low = Math.min(wall.from[alongX ? 0 : 1], wall.to[alongX ? 0 : 1]);
      const line = wall.from[alongX ? 1 : 0];
      const [t, off] = alongX ? [x - low, z - line] : [z - low, x - line];
      return (wall.openings ?? []).some(
        (o) => Math.abs(off) < 0.3 && Math.abs(t - o.at) < o.width / 2 + 0.05,
      );
    });
  const note = (tight: number, least: number): void => {
    const [x, z] = [Math.floor(tight / nz) * STEP, (tight % nz) * STEP];
    if (inDoor(x, z)) return;
    /* The two things on either side of him there: the nearest, and the nearest across from it. */
    const near = [...boxes].sort((a, b) => awayFrom(x, z, a) - awayFrom(x, z, b));
    const [one] = near;
    if (one === undefined) return;
    const side = (b: Bounds): readonly [number, number] => [
      Math.min(Math.max(x, b.minX), b.maxX) - x,
      Math.min(Math.max(z, b.minZ), b.maxZ) - z,
    ];
    const [ox, oz] = side(one);
    const other = near.find((b) => {
      const [bx, bz] = side(b);
      return ox * bx + oz * bz < -0.2 * Math.hypot(ox, oz) * Math.hypot(bx, bz);
    });
    if (other === undefined) return;
    const wide = Math.max(least * 2, gapOf(one, other));
    const between = [nameOf(one), nameOf(other)].sort().join(' <> ');
    const key = `${between}@${String(Math.round(x))},${String(Math.round(z))}`;
    const known = ways.get(key);
    if (known === undefined) ways.set(key, { wide, between, x, z, errands: 1 });
    else {
      known.errands += 1;
      if (wide < known.wide) ways.set(key, { ...known, wide, x, z });
    }
  };
  const unreached: string[] = [];
  for (const goal of goals) {
    /* Where he would really stand for it: the nearest floor that takes him. */
    let cell = -1;
    let close = goal.reach;
    for (let i = 0; i < nx; i += 1)
      for (let j = 0; j < nz; j += 1) {
        const away = Math.hypot(i * STEP - goal.x, j * STEP - goal.z);
        if (away >= close || (best[i * nz + j] ?? -1) < MOVEMENT.radius) continue;
        close = away;
        cell = i * nz + j;
      }
    if (cell < 0) {
      if (!unreached.includes(goal.id)) unreached.push(goal.id);
      continue;
    }
    /* Each stretch of it that is under an aisle, by its narrowest place. */
    let tight = -1;
    let least = AISLE / 2;
    for (let steps = 0; cell >= 0 && steps < nx * nz; steps += 1) {
      const [x, z] = [Math.floor(cell / nz) * STEP, (cell % nz) * STEP];
      const wide = room[cell] ?? 0;
      const last = Math.hypot(x - goal.x, z - goal.z) <= AT_IT;
      if (!last && wide < least) {
        least = wide;
        tight = cell;
      } else if (wide >= AISLE / 2 && tight >= 0) {
        note(tight, least);
        tight = -1;
        least = AISLE / 2;
      }
      cell = from[cell] ?? -1;
    }
    if (tight >= 0) note(tight, least);
  }

  const mark = (wide: number, wanted: number): string =>
    wide < MOVEMENT.radius * 2
      ? 'SHUT'
      : wide < WIDEST
        ? 'ARMS IN IT'
        : wide < WIDEST + HAND
          ? 'no hand'
          : wide < wanted
            ? 'under'
            : 'ok';

  console.log(`\n## ${home.id}`);
  const doors = home.walls.flatMap((wall: WallDef) => {
    const [x1, z1] = wall.from;
    const [x2, z2] = wall.to;
    const alongX = Math.abs(x2 - x1) > Math.abs(z2 - z1);
    const low = alongX ? Math.min(x1, x2) : Math.min(z1, z2);
    return (wall.openings ?? []).map((opening) => {
      const mid = low + opening.at;
      const line = alongX ? z1 : x1;
      /* The free run through it, half a metre either side: what a piece beside it leaves. */
      let clear = opening.width;
      for (let off = -0.6; off <= 0.601; off += 0.1) {
        const free = (t: number): boolean => {
          const [x, z] = alongX ? [t, line + off] : [line + off, t];
          if (x < 0 || z < 0 || x > home.width || z > home.depth) return true;
          return !boxes.some((b) => awayFrom(x, z, b) === 0 && nameOf(b) !== 'wall');
        };
        let widest = 0;
        let run = 0;
        for (let t = mid - opening.width / 2; t <= mid + opening.width / 2 + 1e-6; t += 0.02) {
          run = free(t) ? run + 0.02 : 0;
          widest = Math.max(widest, run);
        }
        clear = Math.min(clear, widest);
      }
      return {
        wall: wall.id,
        mid,
        line,
        alongX,
        clear,
        width: opening.width,
        head: opening.head ?? INTERIOR_KIT.doorHead,
        doorless: opening.doorless === true,
      };
    });
  });
  for (const d of doors.sort((a, b) => a.clear - b.clear)) {
    const flag =
      d.clear < DOOR.wide - 0.005 || d.head < DOOR.tall ? mark(d.clear, DOOR.wide) : 'ok';
    console.log(
      `door | ${d.wall} at ${(d.alongX ? d.mid : d.line).toFixed(1)}, ${(d.alongX ? d.line : d.mid).toFixed(1)} | ${d.width.toFixed(2)} wide, ${d.clear.toFixed(2)} clear | ${d.head.toFixed(2)} high | ${flag}`,
    );
  }
  for (const way of [...ways.values()].sort((a, b) => a.wide - b.wide)) {
    if (way.wide >= AISLE - 0.005) continue;
    console.log(
      `way | ${way.between} at ${way.x.toFixed(1)}, ${way.z.toFixed(1)} | ${way.wide.toFixed(2)} | ${String(way.errands)} errands | ${mark(way.wide, AISLE)}`,
    );
  }

  if (unreached.length > 0) console.log(`cannot be reached | ${unreached.join(', ')}`);

  /* Gaps he can step into from the floor he walks, that no errand needs. */
  const seen = new Set([...ways.values()].map(({ between }) => between));
  for (let a = 0; a < boxes.length; a += 1)
    for (let b = a + 1; b < boxes.length; b += 1) {
      const [p, q] = [boxes[a], boxes[b]];
      if (p === undefined || q === undefined) continue;
      const wide = gapOf(p, q);
      if (wide <= MOVEMENT.radius || wide >= WIDEST + HAND) continue;
      const between = [nameOf(p), nameOf(q)].sort().join(' <> ');
      if (seen.has(between) || between === 'wall <> wall') continue;
      const x = (Math.max(p.minX, q.minX) + Math.min(p.maxX, q.maxX)) / 2;
      const z = (Math.max(p.minZ, q.minZ) + Math.min(p.maxZ, q.maxZ)) / 2;
      const [i, j] = [Math.round(x / STEP), Math.round(z / STEP)];
      const here = i * nz + j;
      if (i < 0 || j < 0 || i >= nx || j >= nz) continue;
      if (Math.abs((room[here] ?? 0) * 2 - wide) > edge * 2) continue;
      /* Somewhere within a step he can stand. */
      let open = false;
      for (let di = -12; di <= 12 && !open; di += 1)
        for (let dj = -12; dj <= 12 && !open; dj += 1) {
          const near = (i + di) * nz + j + dj;
          open = (best[near] ?? -1) >= MOVEMENT.radius && Math.hypot(di, dj) * STEP < 0.6;
        }
      if (open)
        console.log(
          `off the ways | ${between} at ${x.toFixed(1)}, ${z.toFixed(1)} | ${wide.toFixed(2)} | ${mark(wide, WIDEST + HAND)}`,
        );
    }
}

const asked = process.argv.slice(2);
for (const home of Object.values(INTERIORS))
  if (asked.length === 0 || asked.includes(home.id)) measure(home);
