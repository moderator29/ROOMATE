/**
 * The open roof of the car anybody may take: a real hole through its paint and
 * its lining, an edge round it, and the glass panel slid back over the roof
 * behind it. The driver's ears stand out of it, which is why it is there.
 *
 * The body is one modelled shell, so the hole is cut from its triangles:
 * whatever lies on the roof, snow and light included, stops at the edge.
 */

import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
} from 'three';
import { HERO_CAR } from '@roomate/content';

/** A rectangle over the roof, in the geometry's own metres. */
export interface Opening {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
}

/** One corner of a triangle, every attribute of it end to end; position first. */
type Corner = readonly number[];

/** A convex piece on either side of a line: kept outside it, passed on inside. */
function split(piece: readonly Corner[], axis: 0 | 2, at: number, keepBelow: boolean): Corner[][] {
  const outside: Corner[] = [];
  const inside: Corner[] = [];
  const over = (c: Corner): number => ((c[axis] ?? 0) - at) * (keepBelow ? 1 : -1);
  piece.forEach((corner, i) => {
    const next = piece[(i + 1) % piece.length] ?? corner;
    const [a, b] = [over(corner), over(next)];
    if (a <= 0) outside.push(corner);
    if (a >= 0) inside.push(corner);
    if (a * b < 0) {
      const t = a / (a - b);
      const cut = corner.map((value, k) => value + ((next[k] ?? value) - value) * t);
      outside.push(cut);
      inside.push(cut);
    }
  });
  return [outside, inside];
}

/** The geometry with everything over `aboveY` inside the opening taken out, cut clean at its edge. */
export function cutOpening(from: BufferGeometry, hole: Opening, aboveY: number): BufferGeometry {
  const flat = from.index === null ? from : from.toNonIndexed();
  const names = Object.keys(flat.attributes).sort((a) => (a === 'position' ? -1 : 0));
  const attributes = names.map((name) => flat.getAttribute(name));
  const cornerAt = (i: number): Corner =>
    attributes.flatMap((a) => Array.from({ length: a.itemSize }, (_, k) => a.getComponent(i, k)));
  const kept: Corner[] = [];
  const keep = (piece: readonly Corner[] | undefined): void => {
    const first = piece?.[0];
    if (piece === undefined || first === undefined) return;
    for (let i = 1; i + 1 < piece.length; i += 1) {
      const [b, c] = [piece[i], piece[i + 1]];
      if (b !== undefined && c !== undefined) kept.push(first, b, c);
    }
  };
  const count = flat.getAttribute('position').count;
  for (let i = 0; i < count; i += 3) {
    let piece: Corner[] = [cornerAt(i), cornerAt(i + 1), cornerAt(i + 2)];
    if (piece.some((corner) => (corner[1] ?? 0) < aboveY)) {
      keep(piece);
      continue;
    }
    for (const [axis, at, below] of [
      [0, hole.x0, true],
      [0, hole.x1, false],
      [2, hole.z0, true],
      [2, hole.z1, false],
    ] as const) {
      const [outside, inside] = split(piece, axis, at, below);
      keep(outside);
      piece = inside ?? [];
    }
  }
  const made = new BufferGeometry();
  let offset = 0;
  names.forEach((name, n) => {
    const size = attributes[n]?.itemSize ?? 0;
    const start = offset;
    const data = new Float32Array(kept.flatMap((corner) => corner.slice(start, start + size)));
    made.setAttribute(name, new BufferAttribute(data, size));
    offset += size;
  });
  return made;
}

/** The top of the roof over a point, or null where there is none. */
export function roofOver(roof: BufferGeometry, x: number, z: number): number | null {
  const flat = roof.index === null ? roof : roof.toNonIndexed();
  const p = flat.getAttribute('position');
  let best: number | null = null;
  for (let i = 0; i < p.count; i += 3) {
    const [ax, az] = [p.getX(i), p.getZ(i)];
    const [bx, bz] = [p.getX(i + 1) - ax, p.getZ(i + 1) - az];
    const [cx, cz] = [p.getX(i + 2) - ax, p.getZ(i + 2) - az];
    const area = bx * cz - bz * cx;
    if (Math.abs(area) < 1e-10) continue;
    const u = ((x - ax) * cz - (z - az) * cx) / area;
    const v = (bx * (z - az) - bz * (x - ax)) / area;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const y = p.getY(i) + (p.getY(i + 1) - p.getY(i)) * u + (p.getY(i + 2) - p.getY(i)) * v;
    if (best === null || y > best) best = y;
  }
  return best;
}

/** A grid of points joined into a skin, `across` points to a row. */
function skin(points: readonly number[], across: number): BufferGeometry {
  const made = new BufferGeometry();
  made.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  const index: number[] = [];
  const rows = points.length / 3 / across;
  for (let j = 0; j + 1 < rows; j += 1)
    for (let i = 0; i + 1 < across; i += 1) {
      const a = j * across + i;
      index.push(a, a + across, a + 1, a + 1, a + across, a + across + 1);
    }
  made.setIndex(index);
  made.computeVertexNormals();
  return made;
}

/** The edge round the hole: a lip on the paint, then down through the roof to the lining. */
function edgeOf(height: (x: number, z: number) => number): BufferGeometry {
  const { opening: o, edge } = HERO_CAR.sunroof;
  const steps = 14;
  const loop: { x: number; z: number; ox: number; oz: number }[] = [];
  const corners = [
    [o.x0, o.z0],
    [o.x1, o.z0],
    [o.x1, o.z1],
    [o.x0, o.z1],
  ] as const;
  corners.forEach(([x, z], i) => {
    const [nx, nz] = corners[(i + 1) % 4] ?? [x, z];
    for (let k = 0; k < steps; k += 1) {
      const px = x + ((nx - x) * k) / steps;
      const pz = z + ((nz - z) * k) / steps;
      const out = (at: number, low: number, high: number): number =>
        Math.abs(at - low) < 1e-6 ? -1 : Math.abs(at - high) < 1e-6 ? 1 : 0;
      loop.push({ x: px, z: pz, ox: out(px, o.x0, o.x1), oz: out(pz, o.z0, o.z1) });
    }
  });
  const first = loop[0];
  if (first !== undefined) loop.push(first);
  const rows = [
    [edge.lipM, 0.001],
    [edge.lipM, edge.proudM],
    [0, edge.proudM],
    [0, -edge.deepM],
  ] as const;
  const points = rows.flatMap(([out, up]) =>
    loop.flatMap(({ x, z, ox, oz }) => [x + ox * out, height(x, z) + up, z + oz * out]),
  );
  return skin(points, loop.length);
}

/** The panel, slid back: a pane following the roof, with a turned-down rim. */
function panelOf(height: (x: number, z: number) => number): BufferGeometry {
  const { opening: o, panel } = HERO_CAR.sunroof;
  const [across, along] = [10, 8];
  const points: number[] = [];
  for (let j = -1; j <= along + 1; j += 1)
    for (let i = -1; i <= across + 1; i += 1) {
      const rim = i < 0 || j < 0 || i > across || j > along;
      const u = Math.min(1, Math.max(0, i / across));
      const v = Math.min(1, Math.max(0, j / along));
      const x = o.x0 + (o.x1 - o.x0) * u;
      const z = panel.z0 + (panel.z1 - panel.z0) * v;
      points.push(x, height(x, z) + (rim ? 0.002 : panel.proudM), z);
    }
  return skin(points, across + 3);
}

/** The hole's own parts, in the shell's metres. `roof` is the paint before it was cut. */
export function sunroofParts(roof: BufferGeometry): { readonly meshes: readonly Mesh[] } {
  const height = (x: number, z: number): number => roofOver(roof, x, z) ?? HERO_CAR.sunroof.aboveM;
  const rubber = new MeshStandardMaterial({ color: '#14171a', roughness: 0.7, side: DoubleSide });
  const pane = new MeshPhysicalMaterial({
    color: '#10181e',
    roughness: 0.12,
    metalness: 0,
    clearcoat: 1,
    side: DoubleSide,
  });
  const edge = new Mesh(edgeOf(height), rubber);
  edge.name = 'sunroof.edge';
  const panel = new Mesh(panelOf(height), pane);
  panel.name = 'sunroof.panel';
  for (const mesh of [edge, panel]) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  }
  return { meshes: [edge, panel] };
}
