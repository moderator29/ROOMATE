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
import { TOWER_FACADES, type TowerFacade } from '@roomate/content';
import type { TowerBox } from '@roomate/world';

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
 * The four sides of a box, mapped so `u` runs left to right as you face the
 * wall from outside and `v` is height over the tile. `tileW` and `tileH`
 * of 0 give every face the same corner of the texture.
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
  const { minX, maxX, minZ, maxZ, base, top } = box;
  const faces: readonly {
    a: readonly [number, number];
    b: readonly [number, number];
    n: readonly [number, number, number];
  }[] = [
    { a: [minX, maxZ], b: [maxX, maxZ], n: [0, 0, 1] },
    { a: [maxX, maxZ], b: [maxX, minZ], n: [1, 0, 0] },
    { a: [maxX, minZ], b: [minX, minZ], n: [0, 0, -1] },
    { a: [minX, minZ], b: [minX, maxZ], n: [-1, 0, 0] },
  ];
  for (const face of faces) {
    const width = Math.hypot(face.b[0] - face.a[0], face.b[1] - face.a[1]);
    /* Centred on the face, so both corners cut a bay the same. */
    const u0 = tileW > 0 ? -width / 2 / tileW + shiftU : 0;
    const u1 = tileW > 0 ? width / 2 / tileW + shiftU : 0;
    const v0 = tileH > 0 ? (base - box.floorFrom) / tileH + shiftV : 0;
    const v1 = tileH > 0 ? (top - box.floorFrom) / tileH + shiftV : 0;
    quad(
      out,
      [
        [face.a[0], base, face.a[1]],
        [face.b[0], base, face.b[1]],
        [face.b[0], top, face.b[1]],
        [face.a[0], top, face.a[1]],
      ],
      face.n,
      [
        [u0, v0],
        [u1, v0],
        [u1, v1],
        [u0, v1],
      ],
      colour,
    );
  }
}

function lid(out: Arrays, box: TowerBox, colour: Color): void {
  quad(
    out,
    [
      [box.minX, box.top, box.maxZ],
      [box.maxX, box.top, box.maxZ],
      [box.maxX, box.top, box.minZ],
      [box.minX, box.top, box.minZ],
    ],
    [0, 1, 0],
    [
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0],
    ],
    colour,
  );
}

function finish(out: Arrays): BufferGeometry {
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
  geometry.computeBoundingSphere();
  return geometry;
}

export interface TowerGeometries {
  readonly facades: ReadonlyMap<TowerFacade, BufferGeometry>;
  readonly metal: BufferGeometry;
  readonly glow: BufferGeometry;
}

/** Crown lights: warm white, the city's gold, and a cool cyan, by tower. */
const CROWN_LIGHTS = ['#fff1d6', '#ffcf6a', '#9fe8ff', '#ffe2b0'] as const;

export function towerGeometries(boxes: readonly TowerBox[]): TowerGeometries {
  const facades = new Map<TowerFacade, Arrays>();
  const metal = empty();
  const glow = empty();
  const tint = new Color();
  const shade = new Color();
  for (const box of boxes) {
    const def = TOWER_FACADES[box.facade];
    tint.set(box.tint);
    if (box.kind === 'facade') {
      const arrays = facades.get(box.facade) ?? empty();
      facades.set(box.facade, arrays);
      const tileW = def.bay * def.bays;
      const tileH = box.storey * def.storeys;
      sides(arrays, box, tileW, tileH, box.shift / def.bays, box.shift / def.storeys, tint);
      /* The roof of a stage: the family's wall, a shade down, in the metal batch. */
      shade.set(def.wall).multiply(tint).multiplyScalar(0.72);
      lid(metal, box, shade);
      continue;
    }
    if (box.kind === 'frame') {
      shade.set(def.frame).multiply(tint).multiplyScalar(0.8);
      sides(metal, box, 0, 0, 0, 0, shade);
      lid(metal, box, shade);
      continue;
    }
    shade.set(CROWN_LIGHTS[box.shift % CROWN_LIGHTS.length] ?? CROWN_LIGHTS[0]);
    sides(glow, box, 0, 0, 0, 0, shade);
    lid(glow, box, shade);
  }
  const built = new Map<TowerFacade, BufferGeometry>();
  for (const [facade, arrays] of facades) built.set(facade, finish(arrays));
  return { facades: built, metal: finish(metal), glow: finish(glow) };
}
