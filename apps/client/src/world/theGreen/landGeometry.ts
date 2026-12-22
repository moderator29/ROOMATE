/**
 * The Green's ground as geometry: the lawns and banks, the gravel paths
 * with their stone edging, and the pebbled margin of the lake. Everything
 * follows `groundAt`, so nothing hovers over a slope.
 */

import { BufferGeometry, Color, Float32BufferAttribute } from 'three';
import { GREEN_COLOURS, GREEN_PLAN, GREEN_WINTER } from '@roomate/content';
import type { Batch } from '../districts/batch.ts';
import { adopt, layTexture, TILE_METRES } from './build.ts';
import { fbm2, hash2 } from '../districts/noise.ts';
import { GRID, groundAt, LOOP, pathDistance, SHORE, shoreAt, WALK, type P } from './greenPlan.ts';

const G = GREEN_PLAN;

/** The lawn, coloured by what it is: worn by the paths, dark and wet at the water, long on the banks. */
export function lawnGeometry(winter = false): BufferGeometry {
  const { xs, zs, heights, shores } = GRID;
  const w = xs.length;
  const positions = new Float32Array(w * zs.length * 3);
  const colours = new Float32Array(w * zs.length * 3);
  const fresh = new Color(1.25, 1.42, 1.05);
  const dry = new Color(1.4, 1.36, 0.8);
  const deep = new Color(0.62, 0.86, 0.5);
  const mud = new Color('#8b7a5c');
  const at = new Color();
  const packed = new Color(GREEN_WINTER.colours.snow);
  const hollow = new Color(GREEN_WINTER.colours.hollow);
  const grey = new Color(GREEN_WINTER.colours.slush);
  zs.forEach((z, j) => {
    xs.forEach((x, i) => {
      const n = j * w + i;
      positions.set([x, heights[n] ?? 0, z], n * 3);
      const d = shores[n] ?? 0;
      const patch = fbm2(x * 0.06 + 11, z * 0.06 + 5, 3);
      at.copy(fresh).lerp(dry, Math.max(0, patch - 0.5) * 1.1);
      at.lerp(deep, Math.min(1, Math.max(0, (d - 12) / 26)) * 0.8);
      if (d < 1.6) at.lerp(mud, Math.min(1, (1.6 - d) / 1.8));
      if (winter) {
        /* Wind-packed white, blue in the hollows, thin and grey where it meets the ice. */
        at.copy(packed).lerp(hollow, Math.max(0, patch - 0.44) * 1.5);
        if (d < 1.4) at.lerp(grey, Math.min(0.7, (1.4 - d) / 2));
      }
      colours.set([at.r, at.g, at.b], n * 3);
    });
  });
  const index: number[] = [];
  for (let j = 0; j < zs.length - 1; j++) {
    for (let i = 0; i < w - 1; i++) {
      const a = j * w + i;
      const [b, c, d] = [a + 1, a + w, a + w + 1];
      /* The bed of the lake is never seen: it is left out. */
      if ([a, b, c, d].every((n) => (shores[n] ?? 0) < -3.2)) continue;
      index.push(a, c, b, b, c, d);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  layTexture(geometry, TILE_METRES.lawn ?? 2);
  return geometry;
}

interface Strip {
  readonly from: number;
  readonly to: number;
  readonly lift: readonly [number, number];
}

/** One strip of ground along a line, between two offsets from it, following the land. */
function strip(
  line: readonly P[],
  closed: boolean,
  s: Strip,
  across: number,
  flat = false,
): BufferGeometry {
  const positions: number[] = [];
  const index: number[] = [];
  const count = line.length;
  for (let i = 0; i < count; i++) {
    const p = line[i] ?? { x: 0, z: 0 };
    const a = line[closed ? (i + count - 1) % count : Math.max(0, i - 1)] ?? p;
    const b = line[closed ? (i + 1) % count : Math.min(count - 1, i + 1)] ?? p;
    const length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const nx = (b.z - a.z) / length;
    const nz = -(b.x - a.x) / length;
    for (let k = 0; k <= across; k++) {
      const t = k / across;
      const off = s.from + (s.to - s.from) * t;
      const x = p.x + nx * off;
      const z = p.z + nz * off;
      const base = flat ? groundAt(p.x + nx * s.from, p.z + nz * s.from) : groundAt(x, z);
      positions.push(x, base + s.lift[0] + (s.lift[1] - s.lift[0]) * t, z);
    }
  }
  const row = across + 1;
  const rows = closed ? count : count - 1;
  for (let i = 0; i < rows; i++) {
    const next = ((i + 1) % count) * row;
    for (let k = 0; k < across; k++) {
      const [a, b, c, d] = [i * row + k, i * row + k + 1, next + k, next + k + 1];
      index.push(a, b, c, b, d, c);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  /* Whichever way the line runs, the top of a path faces the sky. */
  const normals = geometry.getAttribute('normal');
  let up = 0;
  for (let i = 0; i < normals.count; i++) up += normals.getY(i);
  if (up < 0) {
    geometry.setIndex(index.map((_, i) => index[i - (i % 3) + (2 - (i % 3))] ?? 0));
    geometry.computeVertexNormals();
  }
  layTexture(geometry, TILE_METRES.gravel ?? 4);
  return geometry;
}

/** Trodden pale down the middle, dark with soil and moss along its edges, never one flat tone. */
function worn(geometry: BufferGeometry, row: number): BufferGeometry {
  const at = geometry.getAttribute('position');
  const colours = new Float32Array(at.count * 3);
  const soil = new Color('#7d6a48');
  const pale = new Color(1.22, 1.17, 1.08);
  const c = new Color();
  for (let i = 0; i < at.count; i++) {
    const across = Math.abs(((i % row) / (row - 1)) * 2 - 1);
    const patch = fbm2(at.getX(i) * 0.7, at.getZ(i) * 0.7, 3);
    c.copy(pale).lerp(soil, Math.min(1, across ** 3 * 0.75 + Math.max(0, patch - 0.42) * 1.5));
    colours.set([c.r, c.g, c.b], i * 3);
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
  const flat = geometry.toNonIndexed();
  geometry.dispose();
  return flat;
}

/** The parts of a line the ribbon is drawn on: the walk stops where it meets the lake path. */
export function addPaths(gravel: Batch, plain: Batch, winter = false): void {
  const edging = new Color(GREEN_COLOURS.edging);
  const pebbles = new Color('#8f8672');
  const paths = [
    { line: WALK, closed: false, half: G.walk.width / 2, lift: 0.05 },
    { line: LOOP, closed: true, half: G.loop.width / 2, lift: 0.045 },
  ] as const;
  for (const path of paths) {
    adopt(
      gravel,
      worn(
        strip(
          path.line,
          path.closed,
          { from: -path.half, to: path.half, lift: [path.lift, path.lift] },
          6,
        ),
        7,
      ),
    );
    /* Under the banks in winter: not laid at all. */
    if (winter) continue;
    /* Setts along both sides, each a stone of its own. */
    let run = 0;
    const count = path.line.length;
    for (let i = 0; i < (path.closed ? count : count - 1); i++) {
      const a = path.line[i];
      const b = path.line[(i + 1) % count];
      if (a === undefined || b === undefined) continue;
      const length = Math.hypot(b.x - a.x, b.z - a.z);
      const turn = Math.atan2(b.x - a.x, b.z - a.z);
      const near = Math.hypot(a.x - G.arrival.x, a.z - G.arrival.z) < 34;
      const each = near ? 0.34 : 1.7;
      for (let along = each - (run % each); along < length; along += each) {
        const x = a.x + (b.x - a.x) * (along / length);
        const z = a.z + (b.z - a.z) * (along / length);
        for (const side of [-1, 1] as const) {
          const ex = x + Math.cos(turn) * side * (path.half + 0.05);
          const ez = z - Math.sin(turn) * side * (path.half + 0.05);
          /* No kerb across the mouth of the other path. */
          const other = path.closed ? WALK : LOOP;
          const mouth = path.closed ? G.walk.width / 2 : G.loop.width / 2;
          if (near && nearLine(other, path.closed ? false : true, ex, ez) < mouth) continue;
          const tone = 0.82 + hash2(along * 7 + i, side) * 0.32;
          plain.box(
            [ex, groundAt(ex, ez) + 0.035, ez],
            [0.13, 0.13, each * 0.94],
            edging.clone().multiplyScalar(tone),
            turn + (hash2(i, along) - 0.5) * 0.05,
          );
        }
      }
      run = (run + length) % each;
    }
  }
  /* The lake's margin: pebbles running down under the water. */
  gravel.add(strip(SHORE, true, { from: -1.1, to: 1.3, lift: [0.03, 0.03] }, 4), pebbles);
}

function nearLine(line: readonly P[], closed: boolean, x: number, z: number): number {
  let best = Infinity;
  const last = closed ? line.length : line.length - 1;
  for (let i = 0; i < last; i++) {
    const a = line[i];
    const b = line[(i + 1) % line.length];
    if (a === undefined || b === undefined) continue;
    if (Math.abs(a.x - x) > 6 || Math.abs(a.z - z) > 6) continue;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const t = Math.min(
      1,
      Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)),
    );
    best = Math.min(best, Math.hypot(x - a.x - dx * t, z - a.z - dz * t));
  }
  return best;
}

/** True where grass grows: off the paths, out of the water, off the boathouse's ground. */
export function grows(x: number, z: number): boolean {
  if (shoreAt(x, z) < 1.5) return false;
  return pathDistance(x, z) > G.walk.width / 2 + 0.16;
}
