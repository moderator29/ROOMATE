/**
 * The plaza's floor as geometry: where each slab lies and its tone, and the
 * pieces laid over them (the two swept ways, the slot drain, the covers) as
 * one flat, coloured mesh. Pure, so it is measured without a renderer.
 */

import { BufferAttribute, BufferGeometry, Color } from 'three';
import { PLAZA_FLOOR, type PlazaWay } from '@roomate/content';

const F = PLAZA_FLOOR;

export interface Slab {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  readonly colour: Color;
}

/** The same number for the same slab every time. */
function chance(a: number, b: number): number {
  const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

type Field = (typeof F.fields)[number];

/** One field in running bond, cut at its edges. */
function layField({ x: [west, east], z: [north, south], y }: Field): readonly Slab[] {
  const slabs: Slab[] = [];
  const [pale, dark] = [new Color(F.pale), new Color(F.dark)];
  const { width, depth, joint } = F.slab;
  let row = 0;
  for (let z = north; z < south - 0.01; z += depth, row += 1) {
    const end = Math.min(south, z + depth);
    const middle = (z + end) / 2;
    const belt = F.belts.some(([from, to]) => middle > from && middle < to);
    let column = 0;
    for (let x = west - (row % 2) * (width / 2); x < east - 0.01; x += width, column += 1) {
      const from = Math.max(west, x);
      const to = Math.min(east, x + width);
      const swap = chance(column, row) < F.relaid;
      const shade = 1 + (chance(row + 3, column + 7) * 2 - 1) * F.stray;
      slabs.push({
        x: (from + to) / 2,
        y,
        z: middle,
        width: to - from - joint,
        depth: end - z - joint,
        colour: (belt !== swap ? dark : pale).clone().multiplyScalar(shade),
      });
    }
  }
  return slabs;
}

/** Every slab there is. */
export function plazaSlabs(): readonly Slab[] {
  return F.fields.flatMap(layField);
}

/** Heights over the ground: each piece just over the one under it, and all but the slabs over lying snow (`PLAZA_SNOW`). */
export const FLOOR_Y = { slabs: 0.006, ways: 0.027, covers: 0.031, marks: 0.035 } as const;

/** Flat, coloured pieces facing up, gathered into one mesh. */
class Flat {
  readonly position: number[] = [];
  readonly colour: number[] = [];
  readonly index: number[] = [];

  /** A convex outline, given clockwise as seen from above. */
  add(outline: readonly (readonly [number, number])[], y: number, colour: Color): void {
    const base = this.position.length / 3;
    for (const [x, z] of outline) {
      this.position.push(x, y, z);
      this.colour.push(colour.r, colour.g, colour.b);
    }
    for (let i = 1; i + 1 < outline.length; i += 1) this.index.push(base, base + i + 1, base + i);
  }

  disc(x: number, z: number, radius: number, y: number, colour: Color, sides = 20): void {
    const ring = Array.from({ length: sides }, (_, i): readonly [number, number] => {
      const turn = (i / sides) * Math.PI * 2;
      return [x + Math.cos(turn) * radius, z + Math.sin(turn) * radius];
    });
    this.add(ring, y, colour);
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.position), 3));
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(this.colour), 3));
    const up = new Float32Array(this.position.length);
    for (let i = 1; i < up.length; i += 3) up[i] = 1;
    geometry.setAttribute('normal', new BufferAttribute(up, 3));
    geometry.setIndex(this.index);
    return geometry;
  }
}

/** One way: slabs laid across it, two to a row, between two darker edges. */
function layWay(flat: Flat, { from, to, width }: PlazaWay, n: number): void {
  const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dz);
  const along = [dx / long, dz / long] as const;
  const at = (s: number, side: number): readonly [number, number] => [
    from[0] + along[0] * s - along[1] * side,
    from[1] + along[1] * s + along[0] * side,
  ];
  const strip = (s0: number, s1: number, a: number, b: number, y: number, colour: Color): void => {
    flat.add([at(s0, a), at(s1, a), at(s1, b), at(s0, b)], y, colour);
  };
  const half = width / 2;
  /* Where two cross, the later one lies whole over the other. */
  const lift = n * 0.0035;
  strip(0, long, -half, half, FLOOR_Y.ways + lift, new Color(F.way.edge));
  const inner = half - F.way.edgeWidth;
  const rows = Math.round(long / F.way.slab);
  const step = long / rows;
  const gap = F.slab.joint / 2;
  for (let i = 0; i < rows; i += 1) {
    /* The joint down the middle steps from side to side. */
    const split = (i % 2 === 0 ? 0.22 : -0.22) * width;
    for (const [a, b] of [
      [-inner, split],
      [split, inner],
    ] as const) {
      const shade = 1 + (chance(i + 11 * n, a) * 2 - 1) * F.stray;
      const colour = new Color(F.way.colour).multiplyScalar(shade);
      strip(
        i * step + gap,
        (i + 1) * step - gap,
        a + gap,
        b - gap,
        FLOOR_Y.ways + lift + 0.002,
        colour,
      );
    }
  }
}

/** The ways, the drain and the covers; under snow the drain is gone, and a cover has melted its own ring clear. */
export function plazaFloorPieces(winter = false): BufferGeometry {
  const flat = new Flat();
  F.ways.forEach((way, i) => {
    layWay(flat, way, i);
  });
  const d = F.drain;
  const box = (x0: number, x1: number, z0: number, z1: number, y: number, c: Color): void => {
    flat.add(
      [
        [x0, z0],
        [x1, z0],
        [x1, z1],
        [x0, z1],
      ],
      y,
      c,
    );
  };
  if (!winter) {
    const [steel, slot] = [new Color(d.colour), new Color(d.dark)];
    box(
      F.drainFrom,
      F.drainTo,
      d.z - d.width / 2,
      d.z + d.width / 2,
      FLOOR_Y.covers + 0.002,
      steel,
    );
    for (let x = F.drainFrom + d.pitch / 2; x < F.drainTo; x += d.pitch) {
      box(
        x - d.slot / 2,
        x + d.slot / 2,
        d.z - d.width * 0.36,
        d.z + d.width * 0.36,
        FLOOR_Y.marks,
        slot,
      );
    }
  }
  const [iron, dark] = [new Color(F.cover.colour), new Color(F.cover.dark)];
  for (const { x, z } of F.covers) {
    const r = F.cover.radius;
    if (winter) flat.disc(x, z, r * 1.35, FLOOR_Y.ways - 0.001, new Color(F.way.edge));
    flat.disc(x, z, r, FLOOR_Y.ways, dark);
    flat.disc(x, z, r * 0.9, FLOOR_Y.covers, iron);
    for (let i = -3; i <= 3; i += 1) {
      const reach = Math.sqrt(0.64 - (i * 0.2) ** 2) * r;
      const off = i * 0.2 * r;
      if (Number.isFinite(reach)) {
        box(x - reach, x + reach, z + off - 0.012, z + off + 0.012, FLOOR_Y.marks, dark);
      }
    }
  }
  const c = F.crossing;
  const paint = new Color(c.colour);
  for (let x = c.x - c.width / 2; x < c.x + c.width / 2; x += c.bar * 2)
    box(x, x + c.bar, c.from, c.to, c.y, paint);
  return flat.build();
}
