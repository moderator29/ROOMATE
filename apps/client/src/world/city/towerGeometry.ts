/**
 * Towers into buffers: one geometry per facade family, one for the metal
 * (copings, plant rooms, masts, fins, roofs) and one for what lights up.
 *
 * Every side of a facade box is mapped in metres over the family's painted
 * tile, starting at the pavement, so the floor slabs line up with the
 * stages' setbacks and a window is the same size on every tower. The tint
 * goes into vertex colours, so a stone tower and a sand one are the same
 * draw call.
 */

import { BufferAttribute, BufferGeometry, Color } from 'three';
import { MERGED_TILES, TOWER_FACADES, TOWER_NIGHT, type TowerFacade } from '@roomate/content';
import { outlineOf, type TowerBox } from '@roomate/world';
import { tileGeometry } from '../../perf/tileGeometry.ts';
import { paintHash } from './paintHash.ts';

interface Arrays {
  position: number[];
  normal: number[];
  uv: number[];
  colour: number[];
  index: number[];
}

function empty(): Arrays {
  return { position: [], normal: [], uv: [], colour: [], index: [] };
}

function quad(
  out: Arrays,
  corners: readonly (readonly [number, number, number])[],
  normal: readonly [number, number, number],
  uvs: readonly (readonly [number, number])[],
  colour: Color,
): void {
  const start = out.position.length / 3;
  corners.forEach((corner, i) => {
    out.position.push(corner[0], corner[1], corner[2]);
    out.normal.push(normal[0], normal[1], normal[2]);
    const uv = uvs[i] ?? [0, 0];
    out.uv.push(uv[0], uv[1]);
    out.colour.push(colour.r, colour.g, colour.b);
  });
  out.index.push(start, start + 1, start + 2, start, start + 2, start + 3);
}

/**
 * The walls of a stage round its outline (four sides, or eight where the
 * corners are cut), mapped so `u` runs left to right as you face the wall
 * from outside and `v` is height over the tile. `tileW` and `tileH` of 0
 * give every face the same corner of the texture.
 */
function sides(
  out: Arrays,
  box: TowerBox,
  tileW: number,
  tileH: number,
  shiftU: number,
  shiftV: number,
  colour: Color,
): void {
  const { base, top } = box;
  const ring = outlineOf(box);
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length] ?? a;
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const width = Math.hypot(dx, dz);
    if (width < 1e-3) return;
    const normal: readonly [number, number, number] = [-dz / width, 0, dx / width];
    /* Centred on the face, so both corners cut a bay the same. */
    const u0 = tileW > 0 ? -width / 2 / tileW + shiftU : 0;
    const u1 = tileW > 0 ? width / 2 / tileW + shiftU : 0;
    const v0 = tileH > 0 ? (base - box.floorFrom) / tileH + shiftV : 0;
    const v1 = tileH > 0 ? (top - box.floorFrom) / tileH + shiftV : 0;
    quad(
      out,
      [
        [a[0], base, a[1]],
        [b[0], base, b[1]],
        [b[0], top, b[1]],
        [a[0], top, a[1]],
      ],
      normal,
      [
        [u0, v0],
        [u1, v0],
        [u1, v1],
        [u0, v1],
      ],
      colour,
    );
  });
}

/** The roof of a stage: a fan over its outline. */
function lid(out: Arrays, box: TowerBox, colour: Color): void {
  const ring = outlineOf(box);
  const start = out.position.length / 3;
  for (const [x, z] of ring) {
    out.position.push(x, box.top, z);
    out.normal.push(0, 1, 0);
    out.uv.push(0, 0);
    out.colour.push(colour.r, colour.g, colour.b);
  }
  /* Wound as the outline runs, which faces the fan up. */
  for (let i = 1; i < ring.length - 1; i += 1) out.index.push(start, start + i, start + i + 1);
}

/** A flat strip from `a` to `b` on a wall, `wide` metres across, standing `off` out of it. */
function strip(
  out: Arrays,
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  across: readonly [number, number, number],
  normal: readonly [number, number, number],
  wide: number,
  colour: Color,
): void {
  const h = wide / 2;
  quad(
    out,
    [
      [a[0] - across[0] * h, a[1] - across[1] * h, a[2] - across[2] * h],
      [a[0] + across[0] * h, a[1] + across[1] * h, a[2] + across[2] * h],
      [b[0] + across[0] * h, b[1] + across[1] * h, b[2] + across[2] * h],
      [b[0] - across[0] * h, b[1] - across[1] * h, b[2] - across[2] * h],
    ],
    normal,
    [
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0],
    ],
    colour,
  );
}

/**
 * The hero's diagonal grid (ref 08): on every wall, steel diagonals crossing
 * in an X each module, the module as tall as the wall is wide, and a ring
 * beam where the modules meet. Strips stand 0.25 m proud of the glass.
 */
function diagrid(out: Arrays, box: TowerBox, colour: Color): void {
  const ring = outlineOf(box);
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length] ?? a;
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const width = Math.hypot(dx, dz);
    if (width < 4) return;
    const n: readonly [number, number, number] = [-dz / width, 0, dx / width];
    const off = 0.25;
    const p = (t: number, y: number): readonly [number, number, number] => [
      a[0] + dx * t + n[0] * off,
      y,
      a[1] + dz * t + n[2] * off,
    ];
    const module = Math.max(12, width);
    for (let y = box.base; y < box.top - 1; y += module) {
      const y1 = Math.min(box.top, y + module);
      for (const [t0, t1] of [
        [0, 1],
        [1, 0],
      ] as const) {
        const from = p(t0, y);
        const to = p(t1, y1);
        const len = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
        /* Across the strip: in the wall's plane, square to the diagonal. */
        const along = [(to[0] - from[0]) / len, (to[1] - from[1]) / len, (to[2] - from[2]) / len];
        const across: readonly [number, number, number] = [
          n[1] * (along[2] ?? 0) - n[2] * (along[1] ?? 0),
          n[2] * (along[0] ?? 0) - n[0] * (along[2] ?? 0),
          n[0] * (along[1] ?? 0) - n[1] * (along[0] ?? 0),
        ];
        strip(out, from, to, across, n, 0.9, colour);
      }
      strip(out, p(0, y1), p(1, y1), [0, 1, 0], n, 0.7, colour);
    }
  });
}

type Vec3 = readonly [number, number, number];

/**
 * A strip standing proud of a wall: its face `depth` out and its two edges.
 * `a` is the wall's first corner, `t` the wall's direction, `n` its normal;
 * the strip runs `s0..s1` along the wall and `y0..y1` up it. `cap` adds a
 * top, for a ledge you can see from the street below and from towers above.
 */
function proud(
  out: Arrays,
  a: readonly [number, number],
  t: Vec3,
  n: Vec3,
  s0: number,
  s1: number,
  y0: number,
  y1: number,
  depth: number,
  colour: Color,
  cap: boolean,
): void {
  const at = (s: number, y: number, d: number): Vec3 => [
    a[0] + t[0] * s + n[0] * d,
    y,
    a[1] + t[2] * s + n[2] * d,
  ];
  const flat: readonly (readonly [number, number])[] = [
    [0, 0],
    [0, 0],
    [0, 0],
    [0, 0],
  ];
  quad(
    out,
    [at(s0, y0, depth), at(s1, y0, depth), at(s1, y1, depth), at(s0, y1, depth)],
    n,
    flat,
    colour,
  );
  /* The returns see half the sky the face does: baked in, so the edge reads in any light. */
  const side = colour.clone().multiplyScalar(0.68);
  const back: Vec3 = [-t[0], 0, -t[2]];
  quad(out, [at(s0, y0, 0), at(s0, y0, depth), at(s0, y1, depth), at(s0, y1, 0)], back, flat, side);
  quad(out, [at(s1, y0, depth), at(s1, y0, 0), at(s1, y1, 0), at(s1, y1, depth)], t, flat, side);
  if (cap) {
    quad(
      out,
      [at(s0, y1, depth), at(s1, y1, depth), at(s1, y1, 0), at(s0, y1, 0)],
      [0, 1, 0],
      flat,
      colour.clone().multiplyScalar(1.12),
    );
  }
}

/**
 * Real depth on a facade, lined up with its painted tile: stone piers and
 * floor ledges on stone-and-glass, mullion caps on curtain walls, deep
 * bronze fins on the fin family. A normal map cannot cast a shadow or
 * catch the sun along an edge; these do, and that is what stops a tower
 * reading as a painted slab (15 December).
 */
function relief(matte: Arrays, metal: Arrays, box: TowerBox, stone: Color, frame: Color): void {
  const def = TOWER_FACADES[box.facade];
  if (def.skin !== 'curtain' || box.facade === 'diagrid') return;
  const ring = outlineOf(box);
  const shift = box.shift;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length] ?? a;
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const width = Math.hypot(dx, dz);
    if (width < def.bay * 2) return;
    const t: Vec3 = [dx / width, 0, dz / width];
    const n: Vec3 = [-dz / width, 0, dx / width];
    /* Bay edges where the painted tile puts them (`sides` centres the tile on the wall). */
    const every = def.pier > 0 || def.fin ? 1 : 2;
    const first = Math.ceil(shift - width / 2 / def.bay);
    for (let k = first; ; k += 1) {
      const s = width / 2 + (k - shift) * def.bay;
      if (s > width - 0.05) break;
      if (s < 0.05 || ((k % every) + every) % every !== 0) continue;
      if (def.pier > 0) {
        proud(
          matte,
          a,
          t,
          n,
          s - def.pier / 2,
          s + def.pier / 2,
          box.base,
          box.top,
          0.45,
          stone,
          false,
        );
      } else if (def.fin) {
        proud(metal, a, t, n, s - 0.07, s + 0.07, box.base, box.top, 0.7, frame, false);
      } else {
        proud(metal, a, t, n, s - 0.07, s + 0.07, box.base, box.top, 0.22, frame, false);
      }
    }
    if (def.pier > 0) {
      /* A stone ledge at every floor line, over the spandrel. */
      const start = box.floorFrom - shift * box.storey;
      const from = Math.ceil((box.base - start) / box.storey);
      for (let m = from; ; m += 1) {
        const y = start + m * box.storey + def.spandrel;
        if (y > box.top - 0.4) break;
        if (y < box.base + 0.2) continue;
        proud(matte, a, t, n, 0, width, y - 0.3, y, 0.3, stone, true);
      }
    }
  });
}

/** Planting colours: box hedge, grass, the darker shrubs, a flowering bed. */
const LEAVES = ['#4f7a3e', '#3f6b35', '#5d8a44', '#2f5a2c', '#7b8f3e'] as const;

/**
 * A planted roof: a lawn in a stone kerb, and low clipped shrubs on it,
 * placed by a hash of the garden's corner so
 * every roof is planted differently and every device plants it the same.
 */
function garden(out: Arrays, box: TowerBox, shrubs: Arrays | null): void {
  const kerb = new Color('#8d8476');
  const lawn = new Color(LEAVES[0]);
  sides(out, box, 0, 0, 0, 0, kerb);
  lid(out, box, lawn);
  if (shrubs === null) return;
  const w = box.maxX - box.minX;
  const d = box.maxZ - box.minZ;
  const count = Math.min(14, Math.max(2, Math.floor((w * d) / 30)));
  const seed = Math.round(box.minX * 13 + box.minZ * 7);
  const leaf = new Color();
  for (let k = 0; k < count; k += 1) {
    const x = box.minX + 1 + paintHash(seed, k, 3) * Math.max(0.1, w - 2);
    const z = box.minZ + 1 + paintHash(seed, k, 5) * Math.max(0.1, d - 2);
    const tall = 0.8 + paintHash(seed, k, 7) * 2.6;
    const r = 0.5 + paintHash(seed, k, 11) * 0.9;
    leaf.set(LEAVES[1 + (k % (LEAVES.length - 1))] ?? LEAVES[1]);
    /*
     * Low clipped shrubs, knee to waist high, so a roof garden reads as
     * planting behind a parapet and not as a row of cans (15 December).
     */
    const low = 0.5 + tall * 0.18;
    const rr = r * 0.7;
    const shrub: TowerBox = {
      ...box,
      minX: x - rr,
      maxX: x + rr,
      minZ: z - rr,
      maxZ: z + rr,
      base: box.top,
      top: box.top + low,
      chamfer: rr * 0.6,
    };
    sides(shrubs, shrub, 0, 0, 0, 0, leaf);
    lid(shrubs, shrub, leaf);
  }
}

function finish(out: Arrays): readonly BufferGeometry[] {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(out.position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(out.normal), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(out.uv), 2));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(out.colour), 3));
  const count = out.position.length / 3;
  geometry.setIndex(
    new BufferAttribute(
      count > 65_535 ? new Uint32Array(out.index) : new Uint16Array(out.index),
      1,
    ),
  );
  return tileGeometry(geometry, MERGED_TILES.tileM, MERGED_TILES.wholeUnder);
}

/** Each material's faces, cut into tiles the camera can leave undrawn (`perf/tileGeometry.ts`). */
export interface TowerGeometries {
  readonly facades: ReadonlyMap<TowerFacade, readonly BufferGeometry[]>;
  readonly metal: readonly BufferGeometry[];
  readonly glow: readonly BufferGeometry[];
  /** Planted roofs. */
  readonly matte: readonly BufferGeometry[];
  /** What stands proud of the walls and the roofs, seen from near to (`TOWER_RELIEF_NEAR_M`). */
  readonly relief: {
    /** Mullions and fins, in `metal`'s material. */
    readonly metal: readonly BufferGeometry[];
    /** Shrubs, in `matte`'s. */
    readonly matte: readonly BufferGeometry[];
    /** Piers and ledges. */
    readonly stone: readonly BufferGeometry[];
  };
}

/** Crown lights: warm white, the city's gold, and a cool cyan, by tower. */
/* Colour at night as well as white (16 December, follow-up 6): gold, cyan, a violet and a teal among the warm whites. */
const CROWN_LIGHTS = ['#fff1d6', '#ffc24a', '#7fe0ff', '#ffe2b0', '#b48cff', '#5fe3c8'] as const;
/** The widest a lit box is and still a beacon, metres: the mast and needle tips are 0.8 and 0.9. */
const BEACON_MOST = 1;

/** Every tower close enough to be worth its relief. */
const ALL_NEAR = (): boolean => false;

/** `far` says which boxes nobody gets near: they are drawn with painted walls and no relief. */
export function towerGeometries(
  boxes: readonly TowerBox[],
  far: (box: TowerBox) => boolean = ALL_NEAR,
): TowerGeometries {
  const facades = new Map<TowerFacade, Arrays>();
  const metal = empty();
  const glow = empty();
  const matte = empty();
  const stone = empty();
  const mullions = empty();
  const shrubs = empty();
  const tint = new Color();
  const shade = new Color();
  const stoneTint = new Color();
  for (const box of boxes) {
    const def = TOWER_FACADES[box.facade];
    tint.set(box.tint);
    if (box.kind === 'garden') {
      garden(matte, box, far(box) ? null : shrubs);
      continue;
    }
    if (box.kind === 'facade') {
      const arrays = facades.get(box.facade) ?? empty();
      facades.set(box.facade, arrays);
      const tileW = def.bay * def.bays;
      const tileH = box.storey * def.storeys;
      sides(arrays, box, tileW, tileH, box.shift / def.bays, box.shift / def.storeys, tint);
      if (box.facade === 'diagrid') diagrid(metal, box, shade.set(def.frame));
      if (!far(box))
        relief(
          stone,
          mullions,
          box,
          stoneTint.set(def.wall).multiply(tint).multiplyScalar(1.04),
          shade.set(def.frame).multiply(tint),
        );
      /* The roof of a stage: the family's wall, a shade down, in the metal batch. */
      shade.set(def.wall).multiply(tint).multiplyScalar(0.72);
      lid(metal, box, shade);
      continue;
    }
    if (box.kind === 'frame') {
      /* Stone towers finish in stone: their copings and stepped crowns take the wall. */
      shade
        .set(def.pier > 0 ? def.wall : def.frame)
        .multiply(tint)
        .multiplyScalar(0.8);
      sides(metal, box, 0, 0, 0, 0, shade);
      lid(metal, box, shade);
      continue;
    }
    /* A light no wider than a hand span is a beacon (a roof corner, a mast or needle tip): red. */
    const beacon = Math.max(box.maxX - box.minX, box.maxZ - box.minZ) <= BEACON_MOST;
    shade.set(
      beacon
        ? TOWER_NIGHT.beacon.colour
        : (CROWN_LIGHTS[box.shift % CROWN_LIGHTS.length] ?? CROWN_LIGHTS[0]),
    );
    sides(glow, box, 0, 0, 0, 0, shade);
    lid(glow, box, shade);
  }
  const built = new Map<TowerFacade, readonly BufferGeometry[]>();
  for (const [facade, arrays] of facades) built.set(facade, finish(arrays));
  return {
    facades: built,
    metal: finish(metal),
    glow: finish(glow),
    matte: finish(matte),
    relief: { metal: finish(mullions), matte: finish(shrubs), stone: finish(stone) },
  };
}
