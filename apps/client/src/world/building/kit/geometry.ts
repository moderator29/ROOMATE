/**
 * Kit parts into vertex buffers, one set per family.
 *
 * Everything a building is made of is merged by family, and the families of
 * every building in view are merged again, so a street of houses costs one
 * draw call per family however many houses stand in it. UVs are written in
 * world metres along each face, so a texture runs on across the jambs and
 * sills of a wall as if the openings were cut out of one panel; the material
 * scales metres to its texture's tile.
 *
 * No React and no GPU here: plain typed arrays, measurable in a unit test.
 */

import { BufferAttribute, BufferGeometry, Color, IcosahedronGeometry } from 'three';
import type { KitFamily } from '@roomate/content';
import type {
  KitBlobPart,
  KitBoxPart,
  KitCylinderPart,
  KitParts,
  KitPrismPart,
  KitQuadPart,
} from '@roomate/world';

/** Room styles the interior shader knows, by storey use. */
const ROOM_STYLE: Readonly<Record<string, number>> = {
  residential: 0,
  office: 1,
  shop: 2,
  lobby: 3,
  core: 4,
};

/** How opaque each glass tint is: clear glazing, dark spandrel glass. */
const GLASS_ALPHA: Readonly<Record<string, number>> = { '#4f6572': 0.92 };
const CLEAR_GLASS = 0.42;

/** One family's vertices, growable. */
export class FamilyBuffers {
  readonly position: number[] = [];
  readonly normal: number[] = [];
  readonly uv: number[] = [];
  readonly colour: number[] = [];
  readonly index: number[] = [];
  /** Interior family only: room-plane metres, the room box and its style. */
  readonly roomUv: number[] = [];
  readonly roomBox: number[] = [];
  readonly roomStyle: number[] = [];
  readonly quadUv: number[] = [];
  /** Far family only: the window grid. */
  readonly grid: number[] = [];

  get vertices(): number {
    return this.position.length / 3;
  }

  get triangles(): number {
    return this.index.length / 3;
  }
}

const scratch = new Color();

function rgba(tint: string, alpha: number): [number, number, number, number] {
  scratch.set(tint);
  return [scratch.r, scratch.g, scratch.b, alpha];
}

/** Turn about Y then tilt about the turned X: the order every kit part is posed in. */
function pose(
  x: number,
  y: number,
  z: number,
  rotationY: number,
  tiltX: number,
): [number, number, number] {
  const ct = Math.cos(tiltX);
  const st = Math.sin(tiltX);
  const y1 = y * ct - z * st;
  const z1 = y * st + z * ct;
  const cr = Math.cos(rotationY);
  const sr = Math.sin(rotationY);
  return [x * cr + z1 * sr, y1, -x * sr + z1 * cr];
}

/** Planar UV in metres for a point with a face normal: along the face and up it. */
function planarUv(p: readonly number[], n: readonly number[]): [number, number] {
  const [px = 0, py = 0, pz = 0] = p;
  const [nx = 0, ny = 0, nz = 0] = n;
  if (Math.abs(ny) > 0.5) return [px, pz];
  const len = Math.hypot(nz, nx) || 1;
  return [(px * nz - pz * nx) / len, py];
}

/** The six faces of a unit box: normal, then the two in-plane axes. */
const BOX_FACES: readonly (readonly [readonly number[], readonly number[], readonly number[]])[] = [
  [
    [1, 0, 0],
    [0, 0, -1],
    [0, 1, 0],
  ],
  [
    [-1, 0, 0],
    [0, 0, 1],
    [0, 1, 0],
  ],
  [
    [0, 1, 0],
    [1, 0, 0],
    [0, 0, -1],
  ],
  [
    [0, -1, 0],
    [1, 0, 0],
    [0, 0, 1],
  ],
  [
    [0, 0, 1],
    [1, 0, 0],
    [0, 1, 0],
  ],
  [
    [0, 0, -1],
    [-1, 0, 0],
    [0, 1, 0],
  ],
];

export function writeBox(out: FamilyBuffers, part: KitBoxPart): void {
  const half = [part.sx / 2, part.sy / 2, part.sz / 2];
  const colour = rgba(part.tint, 1);
  const grounded = part.y - part.sy / 2 < 0.02 && part.tiltX === 0;
  for (const [n, a, b] of BOX_FACES) {
    /* The underside of anything standing on the ground is never seen. */
    if (grounded && n[1] === -1) continue;
    const base = out.vertices;
    const worldNormal = pose(n[0] ?? 0, n[1] ?? 0, n[2] ?? 0, part.rotationY, part.tiltX);
    for (const [su, sv] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const) {
      const lx = ((n[0] ?? 0) + (a[0] ?? 0) * su + (b[0] ?? 0) * sv) * (half[0] ?? 0);
      const ly = ((n[1] ?? 0) + (a[1] ?? 0) * su + (b[1] ?? 0) * sv) * (half[1] ?? 0);
      const lz = ((n[2] ?? 0) + (a[2] ?? 0) * su + (b[2] ?? 0) * sv) * (half[2] ?? 0);
      const [wx, wy, wz] = pose(lx, ly, lz, part.rotationY, part.tiltX);
      const p = [part.x + wx, part.y + wy, part.z + wz];
      out.position.push(...p);
      out.normal.push(...worldNormal);
      out.uv.push(...planarUv(p, worldNormal));
      out.colour.push(...colour);
      if (part.grid !== undefined) {
        out.grid.push(part.grid.bay, part.grid.storey, part.grid.glass, part.grid.base);
      }
    }
    out.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}

const SEGMENTS = 12;

export function writeCylinder(out: FamilyBuffers, part: KitCylinderPart): void {
  const colour = rgba(part.tint, 1);
  const segments = part.segments ?? SEGMENTS;
  const y0 = part.y - part.height / 2;
  const y1 = part.y + part.height / 2;
  const base = out.vertices;
  for (let i = 0; i <= segments; i += 1) {
    const angle = (i / segments) * Math.PI * 2;
    const nx = Math.cos(angle);
    const nz = Math.sin(angle);
    for (const y of [y0, y1]) {
      out.position.push(part.x + nx * part.radius, y, part.z + nz * part.radius);
      out.normal.push(nx, 0, nz);
      out.uv.push(angle * part.radius, y);
      out.colour.push(...colour);
    }
  }
  for (let i = 0; i < segments; i += 1) {
    const a = base + i * 2;
    out.index.push(a, a + 1, a + 3, a, a + 3, a + 2);
  }
  const cap = (y: number, up: boolean): void => {
    const centre = out.vertices;
    out.position.push(part.x, y, part.z);
    out.normal.push(0, up ? 1 : -1, 0);
    out.uv.push(part.x, part.z);
    out.colour.push(...colour);
    for (let i = 0; i <= segments; i += 1) {
      const angle = (i / segments) * Math.PI * 2;
      const px = part.x + Math.cos(angle) * part.radius;
      const pz = part.z + Math.sin(angle) * part.radius;
      out.position.push(px, y, pz);
      out.normal.push(0, up ? 1 : -1, 0);
      out.uv.push(px, pz);
      out.colour.push(...colour);
    }
    for (let i = 0; i < segments; i += 1) {
      if (up) out.index.push(centre, centre + 2 + i, centre + 1 + i);
      else out.index.push(centre, centre + 1 + i, centre + 2 + i);
    }
  };
  cap(y1, true);
  /* Seen from below (a tower's cab, a canopy disc): close the bottom too. */
  if (part.under === true) cap(y0, false);
}

/** A unit blob, built once: a twice-subdivided icosahedron. */
const BLOB = (() => {
  const geometry = new IcosahedronGeometry(1, 2);
  const position = geometry.getAttribute('position');
  const points: number[] = [];
  for (let i = 0; i < position.count; i += 1) {
    points.push(position.getX(i), position.getY(i), position.getZ(i));
  }
  geometry.dispose();
  return points;
})();

export function writeBlob(out: FamilyBuffers, part: KitBlobPart): void {
  const colour = rgba(part.tint, 1);
  const base = out.vertices;
  for (let i = 0; i < BLOB.length; i += 3) {
    const ux = BLOB[i] ?? 0;
    const uy = BLOB[i + 1] ?? 0;
    const uz = BLOB[i + 2] ?? 0;
    /* A little lumpiness so a crown is not a ball: a fixed ripple over the surface. */
    const lump = 1 + 0.09 * Math.sin(ux * 5.1 + uz * 3.7) * Math.cos(uy * 4.3 - ux * 2.1);
    const px = part.x + ux * part.rx * lump;
    const py = part.y + uy * part.ry * lump;
    const pz = part.z + uz * part.rz * lump;
    out.position.push(px, py, pz);
    const nx = ux / part.rx;
    const ny = uy / part.ry;
    const nz = uz / part.rz;
    const len = Math.hypot(nx, ny, nz) || 1;
    out.normal.push(nx / len, ny / len, nz / len);
    out.uv.push(px + pz * 0.7, py);
    out.colour.push(...colour);
  }
  for (let i = 0; i < BLOB.length / 3; i += 1) out.index.push(base + i);
}

export function writeQuad(out: FamilyBuffers, part: KitQuadPart): void {
  const alpha = part.family === 'glass' ? (GLASS_ALPHA[part.tint] ?? CLEAR_GLASS) : 1;
  const colour = rgba(part.tint, alpha);
  const base = out.vertices;
  const normal = pose(0, 0, 1, part.rotationY, part.tiltX);
  const hw = part.width / 2;
  const hh = part.height / 2;
  for (const [su, sv] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const) {
    const [wx, wy, wz] = pose(su * hw, sv * hh, 0, part.rotationY, part.tiltX);
    out.position.push(part.x + wx, part.y + wy, part.z + wz);
    out.normal.push(...normal);
    out.uv.push((su + 1) * hw, (sv + 1) * hh);
    out.colour.push(...colour);
    if (part.room !== undefined) {
      const room = part.room;
      out.roomUv.push(room.u + (su + 1) * hw, room.v + (sv + 1) * hh);
      out.roomBox.push(room.width, room.height, room.depth, room.seed);
      out.roomStyle.push(ROOM_STYLE[room.use] ?? 0);
      out.quadUv.push((su + 1) / 2, (sv + 1) / 2);
    }
  }
  out.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

/** A gable end: two triangles and the two sloping faces between them. */
export function writePrism(out: FamilyBuffers, part: KitPrismPart): void {
  const colour = rgba(part.tint, 1);
  const w = part.width / 2;
  const h = part.height;
  const d = part.depth / 2;
  const slope = Math.hypot(h, w) || 1;
  /* Each face: its corners in the part's own frame, and its outward normal. */
  const faces: readonly (readonly [readonly (readonly number[])[], readonly number[]])[] = [
    [
      [
        [-w, 0, d],
        [w, 0, d],
        [0, h, d],
      ],
      [0, 0, 1],
    ],
    [
      [
        [w, 0, -d],
        [-w, 0, -d],
        [0, h, -d],
      ],
      [0, 0, -1],
    ],
    [
      [
        [w, 0, d],
        [w, 0, -d],
        [0, h, -d],
        [0, h, d],
      ],
      [h / slope, w / slope, 0],
    ],
    [
      [
        [-w, 0, -d],
        [-w, 0, d],
        [0, h, d],
        [0, h, -d],
      ],
      [-h / slope, w / slope, 0],
    ],
  ];
  for (const [corners, n] of faces) {
    const base = out.vertices;
    const normal = pose(n[0] ?? 0, n[1] ?? 0, n[2] ?? 0, part.rotationY, 0);
    for (const corner of corners) {
      const [wx, wy, wz] = pose(corner[0] ?? 0, corner[1] ?? 0, corner[2] ?? 0, part.rotationY, 0);
      const p = [part.x + wx, part.y + wy, part.z + wz];
      out.position.push(...p);
      out.normal.push(...normal);
      out.uv.push(...planarUv(p, normal));
      out.colour.push(...colour);
    }
    out.index.push(base, base + 1, base + 2);
    if (corners.length === 4) out.index.push(base, base + 2, base + 3);
  }
}

/** Every part of a building, sorted into its families. */
export function bakeParts(parts: KitParts): Map<KitFamily, FamilyBuffers> {
  const out = new Map<KitFamily, FamilyBuffers>();
  const buffers = (family: KitFamily): FamilyBuffers => {
    let found = out.get(family);
    if (found === undefined) {
      found = new FamilyBuffers();
      out.set(family, found);
    }
    return found;
  };
  for (const part of parts.boxes) writeBox(buffers(part.family), part);
  for (const part of parts.cylinders) writeCylinder(buffers(part.family), part);
  for (const part of parts.blobs) writeBlob(buffers(part.family), part);
  for (const part of parts.quads) writeQuad(buffers(part.family), part);
  for (const part of parts.prisms ?? []) writePrism(buffers(part.family), part);
  return out;
}

function concat(lists: readonly (readonly number[])[]): Float32Array {
  const size = lists.reduce((sum, list) => sum + list.length, 0);
  const out = new Float32Array(size);
  let at = 0;
  for (const list of lists) {
    out.set(list, at);
    at += list.length;
  }
  return out;
}

/** Several buildings' buffers of one family, as one geometry. */
export function mergeFamily(family: KitFamily, parts: readonly FamilyBuffers[]): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(concat(parts.map((p) => p.position)), 3));
  geometry.setAttribute('normal', new BufferAttribute(concat(parts.map((p) => p.normal)), 3));
  geometry.setAttribute('uv', new BufferAttribute(concat(parts.map((p) => p.uv)), 2));
  geometry.setAttribute('color', new BufferAttribute(concat(parts.map((p) => p.colour)), 4));
  if (family === 'interior') {
    geometry.setAttribute('aRoomUv', new BufferAttribute(concat(parts.map((p) => p.roomUv)), 2));
    geometry.setAttribute('aRoomBox', new BufferAttribute(concat(parts.map((p) => p.roomBox)), 4));
    geometry.setAttribute(
      'aRoomStyle',
      new BufferAttribute(concat(parts.map((p) => p.roomStyle)), 1),
    );
    geometry.setAttribute('aQuadUv', new BufferAttribute(concat(parts.map((p) => p.quadUv)), 2));
  }
  if (family === 'far') {
    geometry.setAttribute('aGrid', new BufferAttribute(concat(parts.map((p) => p.grid)), 4));
  }
  const vertices = parts.reduce((sum, p) => sum + p.vertices, 0);
  const IndexArray = vertices > 65535 ? Uint32Array : Uint16Array;
  const index = new IndexArray(parts.reduce((sum, p) => sum + p.index.length, 0));
  let at = 0;
  let offset = 0;
  for (const p of parts) {
    for (const i of p.index) index[at++] = i + offset;
    offset += p.vertices;
  }
  geometry.setIndex(new BufferAttribute(index, 1));
  geometry.computeBoundingSphere();
  geometry.computeBoundingBox();
  return geometry;
}
