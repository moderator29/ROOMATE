/**
 * Paints the city map once, as a snowed-over model: white roofs, blue
 * shade, and colour only where a player can go today. Places being built
 * stand half finished; planned ones are only shapes under the snow.
 *
 * Everything is worked out from the plan and a seeded roll, so the city is
 * the same on every visit, and nothing is drawn again while the map moves.
 */

import type { Status } from '../copy/sections.ts';
import { COASTLAND, GLIDE, MAINLAND, PLOTS, SHEET, project, type Plot } from './mapPlan.ts';

const INK = {
  snow: '#ffffff',
  land: '#f1f5fa',
  edge: '#c5d3e6',
  left: '#cfdbeb',
  right: '#b2c3db',
  shade: 'rgba(73, 104, 158, 0.18)',
  road: '#dbe5f1',
  ghostLeft: '#dfe8f3',
  ghostRight: '#d0dcec',
  ice: '#a8cbe6',
  window: '#ffc247',
  dark: '#4f6282',
  pine: '#5f8a7a',
  pineSnow: '#e9f1f4',
  sand: '#f0dcb4',
  steel: '#8194b3',
} as const;

/** Walls of open places: brick, plaster and painted fronts, lit side and shaded side. */
const WALLS: readonly (readonly [string, string])[] = [
  ['#cf6f4c', '#a9502f'],
  ['#f0cfa0', '#d0a773'],
  ['#3f8a76', '#2a6656'],
  ['#e79a4b', '#bd7530'],
  ['#7f9fd0', '#5c7cb0'],
];

type Context = CanvasRenderingContext2D;
type Corner = readonly [number, number];

function dice(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shape(c: Context, corners: readonly Corner[], fill: string): void {
  c.beginPath();
  corners.forEach(([x, y], i) => {
    if (i === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  });
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}

/** A closed outline with its corners rounded off, as snow leaves them. */
function drift(c: Context, corners: readonly Corner[], drop: number, fill: string): void {
  const points = corners.map(([x, z]) => {
    const [px, py] = project(x, z);
    return [px, py + drop] as const;
  });
  c.beginPath();
  points.forEach((point, i) => {
    const next = points[(i + 1) % points.length] ?? point;
    const middle = [(point[0] + next[0]) / 2, (point[1] + next[1]) / 2] as const;
    if (i === 0) c.moveTo(middle[0], middle[1]);
    else c.quadraticCurveTo(point[0], point[1], middle[0], middle[1]);
  });
  const [first, second] = [points[0], points[1]];
  if (first !== undefined && second !== undefined)
    c.quadraticCurveTo(first[0], first[1], (first[0] + second[0]) / 2, (first[1] + second[1]) / 2);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}

interface Box {
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
  readonly h: number;
  readonly status: Status;
  readonly tone: number;
  readonly gable: boolean;
  /** Bare tiles in place of snow: the coast. */
  readonly tiles?: boolean;
}

/** Windows on one wall, `along` units wide: warm if lit, dark if not. */
function windows(c: Context, box: Box, side: 'left' | 'right', roll: () => number): void {
  const along = side === 'left' ? box.w : box.d;
  const columns = Math.max(1, Math.floor(along / 7));
  const rows = Math.max(1, Math.floor((box.h - 3) / 8));
  for (let column = 0; column < columns; column += 1) {
    for (let row = 0; row < rows; row += 1) {
      if (box.status === 'building' && row >= rows / 2) continue;
      const a = ((column + 0.28) / columns) * along;
      const b = ((column + 0.72) / columns) * along;
      const low = 3 + row * 8;
      const at = (t: number, h: number): Corner =>
        side === 'left'
          ? project(box.x - box.w / 2 + t, box.z + box.d / 2, h)
          : project(box.x + box.w / 2, box.z + box.d / 2 - t, h);
      const lit = roll() < (box.status === 'available' ? 0.62 : 0.2);
      shape(
        c,
        [at(a, low), at(b, low), at(b, low + 4.6), at(a, low + 4.6)],
        lit ? INK.window : INK.dark,
      );
    }
  }
}

function box(c: Context, b: Box, roll: () => number): void {
  const [x0, x1, z0, z1] = [b.x - b.w / 2, b.x + b.w / 2, b.z - b.d / 2, b.z + b.d / 2];
  const wall = WALLS[b.tone % WALLS.length] ?? WALLS[0];
  const [left, right] =
    b.status === 'available' && wall !== undefined
      ? wall
      : b.status === 'building'
        ? ([INK.left, INK.right] as const)
        : ([INK.ghostLeft, INK.ghostRight] as const);
  /* The long soft shadow of a low sun, falling away to the right. */
  shape(
    c,
    [
      project(x1, z1),
      project(x1, z0),
      project(x1 + b.h * 0.9, z0 - b.h * 0.12),
      project(x1 + b.h * 0.9, z1 - b.h * 0.12),
    ],
    INK.shade,
  );
  shape(c, [project(x0, z1), project(x1, z1), project(x1, z1, b.h), project(x0, z1, b.h)], left);
  shape(c, [project(x1, z1), project(x1, z0), project(x1, z0, b.h), project(x1, z1, b.h)], right);
  if (b.status !== 'planned') {
    windows(c, b, 'left', roll);
    windows(c, b, 'right', roll);
  }
  const e = 0.8;
  if (b.gable) {
    const ridge = b.h + b.w * 0.42;
    shape(c, [project(x0, z1, b.h), project(x1, z1, b.h), project(b.x, z1, ridge)], left);
    shape(
      c,
      [
        project(x1 + e, z1 + e, b.h - e),
        project(x1 + e, z0 - e, b.h - e),
        project(b.x, z0 - e, ridge),
        project(b.x, z1 + e, ridge),
      ],
      b.tiles === true ? '#c65f3d' : INK.snow,
    );
    shape(
      c,
      [
        project(x0 - e, z1 + e, b.h - e),
        project(x0 - e, z0 - e, b.h - e),
        project(b.x, z0 - e, ridge),
        project(b.x, z1 + e, ridge),
      ],
      b.tiles === true ? '#e07a52' : '#f4f8fc',
    );
    return;
  }
  /* The roof: a thick lid of snow, its front edge a shade darker. */
  const lid = b.h + 2.2;
  shape(
    c,
    [
      project(x0 - e, z1 + e, b.h),
      project(x1 + e, z1 + e, b.h),
      project(x1 + e, z1 + e, lid),
      project(x0 - e, z1 + e, lid),
    ],
    '#e8eff8',
  );
  shape(
    c,
    [
      project(x1 + e, z1 + e, b.h),
      project(x1 + e, z0 - e, b.h),
      project(x1 + e, z0 - e, lid),
      project(x1 + e, z1 + e, lid),
    ],
    '#d9e4f1',
  );
  shape(
    c,
    [
      project(x0 - e, z1 + e, lid),
      project(x1 + e, z1 + e, lid),
      project(x1 + e, z0 - e, lid),
      project(x0 - e, z0 - e, lid),
    ],
    INK.snow,
  );
  if (b.status === 'building') crane(c, b);
}

/** Scaffold poles over a half-built roof. */
function crane(c: Context, b: Box): void {
  if (b.h < 26) return;
  c.strokeStyle = INK.steel;
  c.lineWidth = 0.9;
  const [x, y] = project(b.x, b.z, b.h);
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x, y - 26);
  c.moveTo(x - 9, y - 23);
  c.lineTo(x + 24, y - 23);
  c.moveTo(x, y - 27);
  c.lineTo(x + 22, y - 23);
  c.moveTo(x + 18, y - 23);
  c.lineTo(x + 18, y - 12);
  c.stroke();
}

function pine(c: Context, x: number, z: number, size: number): void {
  const [px, py] = project(x, z);
  shape(
    c,
    [
      [px, py],
      [px + size * 1.1, py - size * 0.1],
      [px + size * 0.9, py + size * 0.3],
    ],
    INK.shade,
  );
  for (let i = 0; i < 3; i += 1) {
    const y = py - i * size * 0.62;
    const w = size * (0.62 - i * 0.14);
    shape(
      c,
      [
        [px - w, y],
        [px + w, y],
        [px, y - size],
      ],
      INK.pine,
    );
    shape(
      c,
      [
        [px - w * 0.62, y - size * 0.38],
        [px + w * 0.2, y - size * 0.3],
        [px, y - size],
      ],
      INK.pineSnow,
    );
  }
}

/** The lots of a plot, each with its building, by what kind of place it is. */
function lots(plot: Plot, roll: () => number): Box[] {
  const [columns, rows, low, high, fill] = {
    street: [4, 3, 16, 30, 0.78],
    square: [3, 3, 14, 26, 0.72],
    towers: [3, 4, 40, 92, 0.6],
    low: [4, 2, 12, 20, 0.8],
    houses: [4, 4, 8, 10, 0.5],
    hall: [2, 2, 16, 24, 0.86],
    park: [0, 0, 0, 0, 0],
    airport: [0, 0, 0, 0, 0],
    beach: [0, 0, 0, 0, 0],
  }[plot.kind] as [number, number, number, number, number];
  const boxes: Box[] = [];
  const [cw, cd] = [plot.w / Math.max(1, columns), plot.d / Math.max(1, rows)];
  for (let i = 0; i < columns; i += 1) {
    for (let k = 0; k < rows; k += 1) {
      if (plot.kind === 'square' && i > 0 && k === 1) continue;
      if (plot.kind === 'houses' && roll() < 0.18) continue;
      const tall = roll();
      boxes.push({
        x: plot.x - plot.w / 2 + (i + 0.5) * cw + (roll() - 0.5) * cw * 0.1,
        z: plot.z - plot.d / 2 + (k + 0.5) * cd + (roll() - 0.5) * cd * 0.1,
        w: cw * fill * (0.88 + roll() * 0.12),
        d: cd * fill * (0.88 + roll() * 0.12),
        h: (low + (high - low) * tall * tall) * (plot.status === 'planned' ? 0.62 : 1),
        status: plot.status,
        tone: Math.floor(roll() * WALLS.length),
        gable: plot.kind === 'houses',
      });
    }
  }
  return boxes;
}

function airport(c: Context, plot: Plot): void {
  const strip = (z: number, d: number, fill: string): void => {
    shape(
      c,
      [
        project(plot.x - plot.w / 2, z - d / 2),
        project(plot.x + plot.w / 2, z - d / 2),
        project(plot.x + plot.w / 2, z + d / 2),
        project(plot.x - plot.w / 2, z + d / 2),
      ],
      fill,
    );
  };
  strip(plot.z - 36, 20, '#93a5c1');
  c.strokeStyle = INK.snow;
  c.lineWidth = 1.4;
  c.setLineDash([9, 8]);
  c.beginPath();
  c.moveTo(...project(plot.x - plot.w / 2 + 8, plot.z - 36));
  c.lineTo(...project(plot.x + plot.w / 2 - 8, plot.z - 36));
  c.stroke();
  c.setLineDash([]);
  /* A parked plane, seen from above: body, wings, tail. */
  const plane = (x: number, z: number): void => {
    const at = (dx: number, dz: number, h = 3): Corner => project(x + dx, z + dz, h);
    const wings = [at(-4, -17), at(2, -17), at(8, 0), at(2, 17), at(-4, 17), at(-1, 0)];
    shape(
      c,
      wings.map(([a, b]) => [a + 4, b + 5]),
      INK.shade,
    );
    shape(c, wings, '#c3cfe6');
    shape(c, [at(-19, -3), at(15, -3), at(21, 0), at(15, 3), at(-19, 3)], '#4a54b8');
    shape(c, [at(-19, -3, 6), at(15, -3, 6), at(21, 0, 5), at(-19, 0, 6)], '#6f79dc');
    shape(c, [at(-21, -8), at(-16, -8), at(-13, 0), at(-16, 8), at(-21, 8)], INK.window);
  };
  plane(plot.x - 44, plot.z - 4);
  plane(plot.x + 6, plot.z - 4);
  plane(plot.x + 54, plot.z - 36);
}

function beach(c: Context, plot: Plot, roll: () => number): void {
  drift(
    c,
    [
      [plot.x - 66, plot.z + 6],
      [plot.x - 20, plot.z - 6],
      [plot.x + 50, plot.z - 2],
      [plot.x + 74, plot.z + 34],
      [plot.x + 20, plot.z + 58],
      [plot.x - 52, plot.z + 42],
    ],
    0,
    INK.sand,
  );
  const colours = ['#e2583e', '#ffc247', '#3f8a76', '#ffffff'];
  for (let i = 0; i < 16; i += 1) {
    const [px, py] = project(
      plot.x - 44 + (i % 8) * 13 + roll() * 5,
      plot.z + 12 + Math.floor(i / 8) * 15,
    );
    c.fillStyle = 'rgba(90, 70, 40, 0.22)';
    c.beginPath();
    c.ellipse(px + 3, py + 1, 5.4, 2.4, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = colours[i % colours.length] ?? INK.snow;
    c.beginPath();
    c.ellipse(px, py - 5, 5.4, 3, 0, Math.PI, 0);
    c.fill();
  }
}

/** Draws the whole sheet into `canvas` at `scale` device pixels a unit. */
export function paintCity(canvas: HTMLCanvasElement, scale: number): void {
  canvas.width = Math.round(SHEET.width * scale);
  canvas.height = Math.round(SHEET.height * scale);
  const c = canvas.getContext('2d');
  if (c === null) return;
  c.setTransform(scale, 0, 0, scale, -SHEET.x * scale, -SHEET.y * scale);
  c.lineJoin = 'round';

  /* The mainland is under snow; the coast, a flight away, never sees any. */
  for (const [land, side, top] of [
    [MAINLAND, INK.edge, INK.land],
    [COASTLAND, '#c9b27f', '#cfdca6'],
  ] as const) {
    drift(c, land, 26, 'rgba(52, 92, 150, 0.16)');
    drift(c, land, 13, side);
    drift(c, land, 0, top);
  }

  /* The roads between plots, trodden flat: the plots are the snow left over. */
  for (const plot of PLOTS) {
    if (plot.kind === 'beach') continue;
    const [w, d] = [plot.w / 2 + 6, plot.d / 2 + 6];
    shape(
      c,
      [
        project(plot.x - w, plot.z - d),
        project(plot.x + w, plot.z - d),
        project(plot.x + w, plot.z + d),
        project(plot.x - w, plot.z + d),
      ],
      INK.road,
    );
    shape(
      c,
      [
        project(plot.x - w + 6, plot.z - d + 6),
        project(plot.x + w - 6, plot.z - d + 6),
        project(plot.x + w - 6, plot.z + d - 6),
        project(plot.x - w + 6, plot.z + d - 6),
      ],
      INK.snow,
    );
  }

  /* The Glide's track, on its legs. */
  c.strokeStyle = INK.steel;
  c.lineWidth = 2.4;
  c.beginPath();
  GLIDE.forEach(([x, z], i) => {
    if (i === 0) c.moveTo(...project(x, z, 12));
    else c.lineTo(...project(x, z, 12));
  });
  c.stroke();

  const things: { readonly depth: number; readonly draw: () => void }[] = [];
  PLOTS.forEach((plot, index) => {
    const roll = dice(1409 + index * 977);
    for (const b of lots(plot, roll)) {
      const own = dice(Math.round(b.x * 31 + b.z * 17));
      things.push({ depth: b.x + b.z, draw: () => box(c, b, own) });
    }
    if (plot.kind === 'park') {
      things.push({
        depth: plot.x + plot.z - 200,
        draw: () => {
          drift(
            c,
            [
              [plot.x - 34, plot.z - 40],
              [plot.x + 26, plot.z - 34],
              [plot.x + 34, plot.z + 12],
              [plot.x - 6, plot.z + 34],
              [plot.x - 42, plot.z + 6],
            ],
            0,
            INK.ice,
          );
        },
      });
      for (let i = 0; i < 46; i += 1) {
        const x = plot.x + (roll() - 0.5) * plot.w;
        const z = plot.z + (roll() - 0.5) * plot.d;
        if (Math.hypot((x - plot.x) / 46, (z - plot.z) / 50) < 1) continue;
        const size = 9 + roll() * 6;
        things.push({ depth: x + z, draw: () => pine(c, x, z, size) });
      }
    }
    if (plot.kind === 'airport') {
      things.push({ depth: plot.x + plot.z - 90, draw: () => airport(c, plot) });
      const hall = { w: 128, d: 22, h: 14, x: plot.x - 6, z: plot.z + 34 };
      things.push({
        depth: hall.x + hall.z,
        draw: () => box(c, { ...hall, status: 'available', tone: 4, gable: false }, dice(77)),
      });
      const tower = { w: 11, d: 11, h: 52, x: plot.x + 70, z: plot.z + 14 };
      things.push({
        depth: tower.x + tower.z,
        draw: () => box(c, { ...tower, status: 'available', tone: 1, gable: false }, dice(78)),
      });
    }
    if (plot.kind === 'beach') {
      things.push({ depth: plot.x + plot.z - 60, draw: () => beach(c, plot, roll) });
      for (let i = 0; i < 6; i += 1) {
        const shack = { w: 13, d: 11, h: 9, x: plot.x - 46 + i * 19, z: plot.z - 24 };
        things.push({
          depth: shack.x + shack.z,
          draw: () =>
            box(
              c,
              { ...shack, status: 'available', tone: 1, gable: true, tiles: true },
              dice(90 + i),
            ),
        });
      }
    }
  });
  /* Pines along the edges of the land, where nobody has built. */
  const roll = dice(5);
  for (let i = 0; i < 70; i += 1) {
    const x = -318 + roll() * 640;
    const z = -262 + roll() * 470;
    const free = PLOTS.every(
      (p) => Math.abs(x - p.x) > p.w / 2 + 16 || Math.abs(z - p.z) > p.d / 2 + 16,
    );
    if (free && inside(x, z)) {
      const size = 8 + roll() * 6;
      things.push({ depth: x + z, draw: () => pine(c, x, z, size) });
    }
  }
  for (const thing of things.sort((a, b) => a.depth - b.depth)) thing.draw();
}

/** Whether a point is on the mainland, well clear of its edge. */
function inside(x: number, z: number): boolean {
  let within = false;
  for (let i = 0, j = MAINLAND.length - 1; i < MAINLAND.length; j = i, i += 1) {
    const [a, b] = [MAINLAND[i], MAINLAND[j]];
    if (a === undefined || b === undefined) continue;
    const [ax, az, bx, bz] = [a[0] * 0.9, a[1] * 0.9, b[0] * 0.9, b[1] * 0.9];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) within = !within;
  }
  return within;
}
