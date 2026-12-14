/**
 * The quarter's buildings, drawn in one call.
 *
 * Every block and every skyline tower is one merged geometry with the
 * building's own numbers in vertex attributes (its material, its night
 * wash, how many windows are lit, a seed), and one shader that draws the
 * facade from world position: a 4.5 m shop ground floor and 3.0 m storeys
 * above (`QUARTER_STOREY`), 3 m window bays with frames and floor bands,
 * a parapet, brick or stone or render or concrete, and at night the lit
 * windows, the colour wash thrown up each street face and the LED strips
 * on the floor bands that the boulevard reference reads by.
 *
 * Nothing is textured from a file, so the quarter costs no download and no
 * texture memory for its walls, and a 12-storey tower costs what a
 * 3-storey one does. Lane 10's kit replaces the shells; the wash and the
 * windows are the part that stays.
 */

import { BufferGeometry, Color, Float32BufferAttribute, ShaderMaterial, Vector3 } from 'three';
import {
  QUARTER_STOREY,
  quarterHeight,
  type Face,
  type FacadeMaterial,
  type QuarterBuilding,
} from '@roomate/content';
import { GLSL_COMMON } from './glsl.ts';
import type { QuarterMood } from './mood.ts';

/** Material slots in the shader. */
const MATERIAL_SLOT: Readonly<Record<FacadeMaterial | 'glass' | 'roof' | 'trim' | 'rail', number>> =
  {
    stone: 0,
    'dark-brick': 1,
    'red-brick': 2,
    render: 3,
    concrete: 4,
    glass: 5,
    roof: 6,
    trim: 7,
    rail: 8,
  };

/** Day albedo of each slot, in sRGB. */
const MATERIAL_COLOUR = [
  '#c7b79c',
  '#55413a',
  '#8b4a37',
  '#e2ddd2',
  '#a6a49e',
  '#4d6276',
  '#3d4147',
  '#d8d0c0',
  '#1c1f24',
] as const;

/** What a face is to the shader: a back wall, a street face, a tower, a street face with no shops. */
const FACE_KIND = { back: 0, street: 1, tower: 2, blankStreet: 3 } as const;

interface Corner {
  readonly x: number;
  readonly z: number;
}

interface Writer {
  readonly position: number[];
  readonly normal: number[];
  readonly wash: number[];
  readonly info: number[];
  readonly height: number[];
}

interface Paint {
  readonly wash: Color;
  readonly slot: number;
  readonly lit: number;
  readonly seed: number;
  readonly height: number;
}

function vertex(w: Writer, p: Vector3, n: Vector3, paint: Paint, kind: number): void {
  w.position.push(p.x, p.y, p.z);
  w.normal.push(n.x, n.y, n.z);
  w.wash.push(paint.wash.r, paint.wash.g, paint.wash.b);
  w.info.push(paint.slot, paint.lit, paint.seed, kind);
  w.height.push(paint.height);
}

/** One triangle, wound so its front faces along `n` whatever order it came in. */
function triangle(
  w: Writer,
  a: Vector3,
  b: Vector3,
  c: Vector3,
  n: Vector3,
  paint: Paint,
  kind: number,
): void {
  const ab = b.clone().sub(a);
  const ac = c.clone().sub(a);
  const facing = ab.cross(ac).dot(n);
  const [p, q, r] = facing >= 0 ? [a, b, c] : [a, c, b];
  vertex(w, p, n, paint, kind);
  vertex(w, q, n, paint, kind);
  vertex(w, r, n, paint, kind);
}

function quad(
  w: Writer,
  a: Vector3,
  b: Vector3,
  c: Vector3,
  d: Vector3,
  n: Vector3,
  paint: Paint,
  kind: number,
): void {
  triangle(w, a, b, c, n, paint, kind);
  triangle(w, a, c, d, n, paint, kind);
}

function faceOf(nx: number, nz: number): Face | null {
  if (nz < -0.9) return 'north';
  if (nz > 0.9) return 'south';
  if (nx > 0.9) return 'east';
  if (nx < -0.9) return 'west';
  return null;
}

/** The footprint, counter-clockwise from above, with the street corner cut. */
function footprint(building: QuarterBuilding): Corner[] {
  const [x0, x1] = building.x;
  const [z0, z1] = building.z;
  const cut = building.chamfer ?? 0;
  const has = (face: Face): boolean => building.street.includes(face);
  const corners: { at: Corner; faces: readonly [Face, Face]; from: Corner; to: Corner }[] = [
    { at: { x: x0, z: z0 }, faces: ['north', 'west'], from: { x: 0, z: 1 }, to: { x: 1, z: 0 } },
    { at: { x: x1, z: z0 }, faces: ['north', 'east'], from: { x: -1, z: 0 }, to: { x: 0, z: 1 } },
    { at: { x: x1, z: z1 }, faces: ['south', 'east'], from: { x: 0, z: -1 }, to: { x: -1, z: 0 } },
    { at: { x: x0, z: z1 }, faces: ['south', 'west'], from: { x: 1, z: 0 }, to: { x: 0, z: -1 } },
  ];
  const out: Corner[] = [];
  for (const corner of corners) {
    if (cut > 0 && has(corner.faces[0]) && has(corner.faces[1])) {
      out.push({ x: corner.at.x + corner.from.x * cut, z: corner.at.z + corner.from.z * cut });
      out.push({ x: corner.at.x + corner.to.x * cut, z: corner.at.z + corner.to.z * cut });
    } else {
      out.push(corner.at);
    }
  }
  return out;
}

function prism(
  w: Writer,
  corners: readonly Corner[],
  bottom: number,
  top: number,
  paint: Paint,
  streetOf: (nx: number, nz: number, chamfer: boolean) => number,
  roofSlot: number | null,
): void {
  for (let i = 0; i < corners.length; i += 1) {
    const a = corners[i];
    const b = corners[(i + 1) % corners.length];
    if (a === undefined || b === undefined) continue;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const length = Math.hypot(dx, dz);
    if (length < 1e-4) continue;
    const n = new Vector3(dz / length, 0, -dx / length);
    const chamfer = Math.abs(n.x) > 0.1 && Math.abs(n.z) > 0.1;
    quad(
      w,
      new Vector3(a.x, bottom, a.z),
      new Vector3(b.x, bottom, b.z),
      new Vector3(b.x, top, b.z),
      new Vector3(a.x, top, a.z),
      n,
      paint,
      streetOf(n.x, n.z, chamfer),
    );
  }
  if (roofSlot === null) return;
  const up = new Vector3(0, 1, 0);
  const roofPaint: Paint = { ...paint, slot: roofSlot };
  const first = corners[0];
  if (first === undefined) return;
  for (let i = 1; i < corners.length - 1; i += 1) {
    const b = corners[i];
    const c = corners[i + 1];
    if (b === undefined || c === undefined) continue;
    triangle(
      w,
      new Vector3(first.x, top, first.z),
      new Vector3(b.x, top, b.z),
      new Vector3(c.x, top, c.z),
      up,
      roofPaint,
      FACE_KIND.back,
    );
  }
}

/** A shallow barrel along the building's long side, for the old baths. */
function barrel(w: Writer, building: QuarterBuilding, top: number, paint: Paint): void {
  const [x0, x1] = building.x;
  const [z0, z1] = building.z;
  const half = (x1 - x0) / 2;
  const cx = (x0 + x1) / 2;
  const rise = 3.4;
  const steps = 14;
  const roofPaint: Paint = { ...paint, slot: MATERIAL_SLOT.roof };
  for (let i = 0; i < steps; i += 1) {
    const t0 = (i / steps) * Math.PI;
    const t1 = ((i + 1) / steps) * Math.PI;
    const ax = cx - Math.cos(t0) * half;
    const bx = cx - Math.cos(t1) * half;
    const ay = top + Math.sin(t0) * rise;
    const by = top + Math.sin(t1) * rise;
    const mid = (t0 + t1) / 2;
    const n = new Vector3(-Math.cos(mid) * rise, Math.sin(mid) * half, 0).normalize();
    quad(
      w,
      new Vector3(ax, ay, z0),
      new Vector3(bx, by, z0),
      new Vector3(bx, by, z1),
      new Vector3(ax, ay, z1),
      n,
      roofPaint,
      FACE_KIND.back,
    );
  }
  /* The two gable ends, as fans: the brick goes up into the curve. */
  for (const [z, nz] of [
    [z0, -1],
    [z1, 1],
  ] as const) {
    const n = new Vector3(0, 0, nz);
    for (let i = 0; i < steps; i += 1) {
      const t0 = (i / steps) * Math.PI;
      const t1 = ((i + 1) / steps) * Math.PI;
      triangle(
        w,
        new Vector3(cx, top, z),
        new Vector3(cx - Math.cos(t0) * half, top + Math.sin(t0) * rise, z),
        new Vector3(cx - Math.cos(t1) * half, top + Math.sin(t1) * rise, z),
        n,
        paint,
        FACE_KIND.back,
      );
    }
  }
}

/** Plant on the roofs: units, a water tank, a lift overrun. Small, honest clutter. */
function roofPlant(w: Writer, building: QuarterBuilding, top: number, paint: Paint): void {
  const [x0, x1] = building.x;
  const [z0, z1] = building.z;
  const plant: Paint = { ...paint, slot: MATERIAL_SLOT.roof };
  const seed = paint.seed;
  const boxes = [
    { u: 0.22, v: 0.3, w: 3.2, d: 2.2, h: 1.6 },
    { u: 0.62, v: 0.55, w: 2.4, d: 2.4, h: 1.2 },
    { u: 0.4, v: 0.72, w: 4.2, d: 3.2, h: 3.0 },
  ];
  boxes.forEach((box, index) => {
    const jitter = ((seed * 7 + index * 3) % 10) / 40;
    const cx = x0 + (x1 - x0) * (box.u + jitter);
    const cz = z0 + (z1 - z0) * (box.v - jitter * 0.5);
    prism(
      w,
      [
        { x: cx - box.w / 2, z: cz - box.d / 2 },
        { x: cx + box.w / 2, z: cz - box.d / 2 },
        { x: cx + box.w / 2, z: cz + box.d / 2 },
        { x: cx - box.w / 2, z: cz + box.d / 2 },
      ],
      top,
      top + box.h,
      { ...plant, height: 0 },
      () => FACE_KIND.back,
      MATERIAL_SLOT.roof,
    );
  });
}

/** A box standing out from a wall: `along` the wall, `out` from it, `y0` to `y1`. */
function wallBox(
  w: Writer,
  origin: Corner,
  t: Corner,
  n: Corner,
  along: readonly [number, number],
  out: readonly [number, number],
  y0: number,
  y1: number,
  paint: Paint,
  kind: number,
): void {
  const at = (a: number, o: number): Corner => ({
    x: origin.x + t.x * a + n.x * o,
    z: origin.z + t.z * a + n.z * o,
  });
  const corners = [
    at(along[0], out[0]),
    at(along[1], out[0]),
    at(along[1], out[1]),
    at(along[0], out[1]),
  ];
  /* Wound counter-clockwise from above whichever way the wall faces. */
  const area = corners.reduce((sum, c, i) => {
    const d = corners[(i + 1) % corners.length] ?? c;
    return sum + (c.x * d.z - d.x * c.z);
  }, 0);
  const ccw = area < 0 ? corners : [...corners].reverse();
  prism(w, ccw, y0, y1, paint, () => kind, paint.slot);
  /* The underside, so a cornice or a slab seen from the street has a soffit. */
  const first = ccw[0];
  if (first === undefined) return;
  const down = new Vector3(0, -1, 0);
  for (let i = 1; i < ccw.length - 1; i += 1) {
    const b = ccw[i];
    const c = ccw[i + 1];
    if (b === undefined || c === undefined) continue;
    triangle(
      w,
      new Vector3(first.x, y0, first.z),
      new Vector3(b.x, y0, b.z),
      new Vector3(c.x, y0, c.z),
      down,
      paint,
      kind,
    );
  }
}

/** Each wall of a footprint, with its own along and out vectors. */
function walls(corners: readonly Corner[]): { a: Corner; t: Corner; n: Corner; length: number }[] {
  const out: { a: Corner; t: Corner; n: Corner; length: number }[] = [];
  for (let i = 0; i < corners.length; i += 1) {
    const a = corners[i];
    const b = corners[(i + 1) % corners.length];
    if (a === undefined || b === undefined) continue;
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    if (length < 1e-4) continue;
    const t = { x: (b.x - a.x) / length, z: (b.z - a.z) / length };
    out.push({ a, t, n: { x: t.z, z: -t.x }, length });
  }
  return out;
}

/**
 * Depth on the facade, as geometry: a cornice over the shop floor and one
 * under the parapet, both running round the building, and on the street
 * faces of render and concrete blocks a balcony (slab and rail) on every
 * other bay, aligned with the shader's 3 m window bays.
 */
function facadeDepth(
  w: Writer,
  building: QuarterBuilding,
  corners: readonly Corner[],
  height: number,
  paint: Paint,
  streetOf: (nx: number, nz: number, chamfer: boolean) => number,
): void {
  const trim: Paint = { ...paint, slot: MATERIAL_SLOT.trim };
  const rail: Paint = { ...paint, slot: MATERIAL_SLOT.rail };
  const balconied =
    building.balconies !== false &&
    (building.material === 'render' || building.material === 'concrete') &&
    building.storeys >= 5;
  for (const wall of walls(corners)) {
    const chamfer = Math.abs(wall.n.x) > 0.1 && Math.abs(wall.n.z) > 0.1;
    const kind = streetOf(wall.n.x, wall.n.z, chamfer);
    const reach: readonly [number, number] = [-0.3, wall.length + 0.3];
    wallBox(
      w,
      wall.a,
      wall.t,
      wall.n,
      reach,
      [0, 0.32],
      QUARTER_STOREY.ground,
      QUARTER_STOREY.ground + 0.28,
      trim,
      kind,
    );
    wallBox(w, wall.a, wall.t, wall.n, reach, [0, 0.42], height - 1.25, height - 0.9, trim, kind);
    if (!balconied || kind === FACE_KIND.back || chamfer) continue;
    /* Bay centres in the shader's own coordinate: u = dot(p, (n.z, -n.x)). */
    const tu = wall.n.z * wall.t.x - wall.n.x * wall.t.z;
    const u0 = wall.n.z * wall.a.x - wall.n.x * wall.a.z;
    for (let floor = 2; floor < building.storeys; floor += 1) {
      const y = QUARTER_STOREY.ground + (floor - 1) * QUARTER_STOREY.upper;
      const uFrom = Math.min(u0, u0 + tu * wall.length);
      const uTo = Math.max(u0, u0 + tu * wall.length);
      for (let k = Math.ceil((uFrom - 1.5) / 3); 3 * k + 1.5 < uTo; k += 1) {
        if ((k + floor + paint.seed) % 2 !== 0) continue;
        const along = (3 * k + 1.5 - u0) / tu;
        if (along < 2 || along > wall.length - 2) continue;
        wallBox(
          w,
          wall.a,
          wall.t,
          wall.n,
          [along - 1.25, along + 1.25],
          [0, 1.15],
          y,
          y + 0.16,
          trim,
          kind,
        );
        wallBox(
          w,
          wall.a,
          wall.t,
          wall.n,
          [along - 1.25, along + 1.25],
          [1.1, 1.15],
          y + 0.16,
          y + 1.12,
          rail,
          kind,
        );
      }
    }
  }
}

export interface SkylineTower {
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
  readonly h: number;
}

function emptyWriter(): Writer {
  return { position: [], normal: [], wash: [], info: [], height: [] };
}

/** Every building of the quarter and every tower behind it, as one geometry. */
export function buildQuarterGeometry(
  buildings: readonly QuarterBuilding[],
  skyline: readonly SkylineTower[],
): BufferGeometry {
  const w = emptyWriter();
  buildings.forEach((building, index) => {
    const height = quarterHeight(building.storeys);
    const paint: Paint = {
      wash: new Color(building.wash),
      slot: MATERIAL_SLOT[building.material],
      lit: building.lit,
      seed: index + 1,
      height,
    };
    const streetKind = building.groundFloor === 'blank' ? FACE_KIND.blankStreet : FACE_KIND.street;
    const streetOf = (nx: number, nz: number, chamfer: boolean): number => {
      if (chamfer) return streetKind;
      const face = faceOf(nx, nz);
      return face !== null && building.street.includes(face) ? streetKind : FACE_KIND.back;
    };
    const corners = footprint(building);
    prism(w, corners, 0, height, paint, streetOf, MATERIAL_SLOT.roof);
    facadeDepth(w, building, corners, height, paint, streetOf);
    if (building.roof === 'barrel') barrel(w, building, height, paint);
    else roofPlant(w, building, height, paint);
  });
  skyline.forEach((tower, index) => {
    const paint: Paint = {
      wash: new Color('#2c3c7a'),
      slot: MATERIAL_SLOT.glass,
      lit: 0.35 + ((index * 37) % 40) / 100,
      seed: 50 + index,
      height: tower.h,
    };
    prism(
      w,
      [
        { x: tower.x - tower.w / 2, z: tower.z - tower.d / 2 },
        { x: tower.x + tower.w / 2, z: tower.z - tower.d / 2 },
        { x: tower.x + tower.w / 2, z: tower.z + tower.d / 2 },
        { x: tower.x - tower.w / 2, z: tower.z + tower.d / 2 },
      ],
      0,
      tower.h,
      paint,
      () => FACE_KIND.tower,
      MATERIAL_SLOT.roof,
    );
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(w.position, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(w.normal, 3));
  geometry.setAttribute('aWash', new Float32BufferAttribute(w.wash, 3));
  geometry.setAttribute('aInfo', new Float32BufferAttribute(w.info, 4));
  geometry.setAttribute('aHeight', new Float32BufferAttribute(w.height, 1));
  geometry.computeBoundingSphere();
  return geometry;
}

const VERTEX = /* glsl */ `
attribute vec3 aWash;
attribute vec4 aInfo;
attribute float aHeight;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vWash;
varying vec4 vInfo;
varying float vHeight;
varying float vDepth;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vWash = aWash;
  vInfo = aInfo;
  vHeight = aHeight;
  vec4 view = viewMatrix * world;
  vDepth = -view.z;
  gl_Position = projectionMatrix * view;
}
`;

const FRAGMENT = /* glsl */ `
uniform float uNight;
uniform vec3 uSunDir;
uniform vec3 uSun;
uniform float uSunStrength;
uniform vec3 uHemiSky;
uniform vec3 uHemiGround;
uniform float uHemiStrength;
uniform vec3 uBase[9];
uniform vec3 uSkyTop;
uniform vec3 uSkyHorizon;
uniform vec3 uFog;
uniform float uFogDensity;
uniform float uGround;
uniform float uUpper;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vWash;
varying vec4 vInfo;
varying float vHeight;
varying float vDepth;
${GLSL_COMMON}

/* A line of width w (metres) at every multiple of 'step', faded out with distance. */
float joint(float coord, float step, float w) {
  float f = abs(fract(coord / step + 0.5) - 0.5) * step;
  float aa = fwidth(coord) * 1.2;
  return 1.0 - smoothstep(w, w + aa, f);
}

vec3 windowLight(float h, float tone) {
  vec3 warm = vec3(1.0, 0.62, 0.3);
  vec3 cool = vec3(0.62, 0.78, 1.0);
  vec3 tv = vec3(0.45, 0.55, 1.0);
  vec3 c = tone < 0.62 ? warm : (tone < 0.9 ? cool : tv);
  return c * (0.55 + 0.75 * h);
}

void main() {
  vec3 n = normalize(vNormal);
  int slot = int(vInfo.x + 0.5);
  float lit = vInfo.y;
  /* Rounded: an interpolated attribute wobbles in its last bits, and a hash would sparkle. */
  float seed = floor(vInfo.z + 0.5);
  float kind = vInfo.w;
  float y = vWorld.y;
  vec3 albedo = uBase[slot];
  vec3 emit = vec3(0.0);
  float gloss = 0.0;
  bool roof = slot == 6;
  /* Trim (cornices, balcony slabs) and rails are solid parts with no facade drawn on them. */
  bool plain = slot >= 7;

  if (plain) {
    bool streetPart = vInfo.w > 0.5 && vInfo.w < 1.5 || vInfo.w > 2.5;
    if (slot == 8) gloss = 0.4;
    if (streetPart) emit += uNight * vWash * albedo * (slot == 8 ? 0.1 : 0.5);
    /* A cornice's underside sits in its own shadow. */
    if (n.y < -0.5) albedo *= 0.45;
  } else if (!roof) {
    vec2 t = normalize(vec2(n.z, -n.x));
    float u = dot(vWorld.xz, t);
    bool tower = kind > 1.5 && kind < 2.5;
    bool street = (kind > 0.5 && kind < 1.5) || kind > 2.5;
    bool blankGround = kind > 2.5;
    float storey = tower ? 3.6 : uUpper;
    float ground = tower ? 5.4 : uGround;
    float floorIdx = y < ground ? 0.0 : 1.0 + floor((y - ground) / storey);
    float fy = y < ground ? y : mod(y - ground, storey);
    float top = vHeight - (tower ? 0.6 : 0.9);
    bool parapet = y > top;

    /* The wall's own surface. */
    float fade = 1.0 - clamp(fwidth(y) * 6.0, 0.0, 1.0);
    if (slot == 1 || slot == 2) {
      float course = floor(y / 0.25);
      float bond = u + mod(course, 2.0) * 0.25;
      float mortar = max(joint(y, 0.25, 0.012), joint(bond, 0.5, 0.012));
      float brick = qHash(vec2(floor(bond / 0.5), course) + seed);
      albedo *= mix(0.82 + 0.3 * brick, 1.25, mortar * fade);
    } else if (slot == 0) {
      float row = floor(y / 0.6);
      float block = u + mod(row, 2.0) * 0.6;
      float seam = max(joint(y, 0.6, 0.01), joint(block, 1.2, 0.01));
      albedo *= mix(0.9 + 0.15 * qHash(vec2(floor(block / 1.2), row) + seed), 0.72, seam * fade);
    } else if (slot == 4) {
      float seam = max(joint(y, 1.5, 0.012), joint(u, 3.0, 0.012));
      albedo *= mix(0.95, 0.7, seam * fade);
    }
    albedo *= 0.86 + 0.28 * qNoise(vec2(u * 0.35, y * 0.5) + seed * 3.1);
    albedo *= mix(0.72, 1.0, smoothstep(0.0, 1.6, y));

    if (tower) {
      /* A curtain wall: 1.5 m panels, a spandrel at each floor. */
      float panel = floor(u / 1.5);
      float px = fract(u / 1.5) * 1.5;
      bool mullion = px < 0.07 || fy < 0.55 || parapet;
      if (!mullion) {
        float sky = clamp(fy / storey, 0.0, 1.0);
        albedo = mix(uSkyHorizon, uSkyTop, sky) * 0.55 + vec3(0.03, 0.04, 0.06);
        gloss = 0.35;
        float floorOn = step(qHash(vec2(floorIdx, seed)), lit + 0.12);
        float on = floorOn * step(qHash(vec2(panel, floorIdx) + seed * 1.7), 0.85);
        emit += uNight * on * windowLight(qHash(vec2(panel * 0.3, floorIdx)), 0.7) * 0.9;
      } else {
        albedo = vec3(0.16, 0.17, 0.19);
      }
    } else if (floorIdx < 0.5) {
      /* The ground floor: a shopfront on a street face, a plain base behind. */
      float bay6 = floor(u / 6.0);
      float bx = fract(u / 6.0) * 6.0;
      if (street && !blankGround) {
        bool pier = bx < 0.55;
        bool fascia = fy > 3.55;
        bool glass = !pier && !fascia && fy > 0.35;
        if (fascia) {
          albedo = vec3(0.08, 0.08, 0.09);
          emit += uNight * vWash * 0.35 * smoothstep(4.3, 4.45, fy);
        } else if (glass) {
          albedo = vec3(0.05, 0.06, 0.07);
          gloss = 0.5;
          bool mullion = abs(bx - 3.3) < 0.04 || abs(fy - 2.7) < 0.04;
          if (mullion) albedo = vec3(0.05);
          float open = step(qHash(vec2(bay6, seed)), 0.8);
          vec3 inside = mix(vec3(1.0, 0.58, 0.28), vec3(0.95, 0.85, 0.7), qHash(vec2(bay6 + 3.0, seed)));
          /* An interior, not a lightbox: a dark counter and figures against a lit back wall. */
          float depth = 0.3 + 0.7 * smoothstep(0.5, 2.9, fy);
          float counter = fy < 1.15 ? 0.3 : 1.0;
          float figures = 1.0 - 0.75 * step(0.62, qNoise(vec2(bx * 2.2 + bay6 * 7.0, fy * 0.6))) * step(fy, 2.1);
          emit += uNight * open * inside * (mullion ? 0.0 : 1.0) * 0.6 * depth * counter * figures;
          emit += (1.0 - uNight) * open * vec3(0.06, 0.05, 0.04) * (mullion ? 0.0 : 1.0);
        }
      } else {
        bool door = bx > 2.4 && bx < 3.6 && fy < 2.3 && mod(bay6, 3.0) < 0.5;
        if (door && !street) albedo = vec3(0.12, 0.11, 0.1);
      }
    } else if (!parapet) {
      /* Upper floors: windows in 3 m bays, a band at each floor. */
      float bay = floor(u / 3.0);
      float bx = fract(u / 3.0) * 3.0;
      bool every = street || mod(bay, 2.0) < 0.5;
      bool band = fy < 0.24;
      float wx = abs(bx - 1.5);
      float wy = abs(fy - 1.62);
      bool inWindow = every && wx < 0.88 && wy < 0.86;
      bool sill = every && wx < 1.0 && fy > 0.62 && fy < 0.76;
      if (band) {
        albedo = mix(albedo, vec3(0.86, 0.84, 0.8), slot == 3 ? 0.0 : 0.35);
        if (street) emit += uNight * vWash * 2.1 * (1.0 - smoothstep(0.03, 0.09, fy));
      } else if (sill) {
        albedo *= 1.18;
      }
      /* An architrave round each opening on stone and render. */
      bool surround = every && !inWindow && wx < 1.02 && wy < 0.98 && (slot == 0 || slot == 3);
      if (surround) albedo = mix(albedo, vec3(0.9, 0.87, 0.8), 0.45);
      if (inWindow) {
        /*
         * The opening is set back in the wall: a reveal of wall shows round the
         * frame, in shadow along the head and the left jamb, lit on the right.
         */
        bool reveal = wx > 0.76 || fy > 2.36;
        bool frame = !reveal && (wx > 0.7 || fy > 2.3 || fy < 0.84 || wx < 0.035);
        if (reveal) {
          bool shaded = fy > 2.36 || bx < 1.5;
          albedo *= shaded ? 0.32 : 0.7;
        } else if (frame) {
          albedo = vec3(0.07, 0.07, 0.08);
        } else {
          float sky = clamp((fy - 0.84) / 1.46, 0.0, 1.0);
          albedo = mix(uSkyHorizon, uSkyTop, sky) * 0.42 + vec3(0.02);
          gloss = 0.35;
          float h = qHash(vec2(bay, floorIdx) + seed * 1.31);
          float on = step(h, lit);
          float tone = qHash(vec2(bay * 1.7, floorIdx * 3.1) + seed);
          float blind = step(0.72, qHash(vec2(bay + 9.0, floorIdx) + seed)) * smoothstep(1.4, 1.5, fy);
          vec3 inside = windowLight(qHash(vec2(bay, floorIdx + 7.0)), tone);
          inside *= 0.75 + 0.45 * smoothstep(0.8, 2.3, fy);
          emit += uNight * on * inside * (1.0 - 0.6 * blind);
        }
      }
    } else {
      /* The parapet: a coping, and at night a lit edge on a street face. */
      albedo *= 1.12;
      if (street) emit += uNight * vWash * 2.4 * smoothstep(vHeight - 0.16, vHeight - 0.06, y);
    }

    /* The wash: each building's own colour thrown up its street faces. */
    if (street) {
      float lift = 0.08 + 0.92 * exp(-max(y - ground, 0.0) / 9.0);
      emit += uNight * vWash * albedo * 0.38 * lift;
      emit += uNight * vec3(1.0, 0.6, 0.3) * albedo * 0.55 * exp(-y / 2.0);
    } else if (!tower) {
      emit += uNight * vWash * albedo * 0.08;
    }
  } else {
    albedo *= 0.85 + 0.25 * qNoise(vWorld.xz * 0.3);
  }

  float ndl = max(dot(n, uSunDir), 0.0);
  vec3 hemi = mix(uHemiGround, uHemiSky, n.y * 0.5 + 0.5) * uHemiStrength;
  vec3 colour = albedo * (uSun * uSunStrength * ndl + hemi) + emit;
  colour += gloss * (1.0 - uNight) * vec3(0.08, 0.1, 0.12);
  gl_FragColor = vec4(qFog(colour, vDepth, uFog, uFogDensity), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function facadeMaterial(mood: QuarterMood): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      uNight: { value: mood.night },
      uSunDir: { value: mood.sunDirection.clone() },
      uSun: { value: mood.sun.clone() },
      uSunStrength: { value: mood.sunStrength },
      uHemiSky: { value: mood.hemiSky.clone() },
      uHemiGround: { value: mood.hemiGround.clone() },
      uHemiStrength: { value: mood.hemiStrength },
      uBase: { value: MATERIAL_COLOUR.map((hex) => new Color(hex)) },
      uSkyTop: { value: mood.skyTop.clone() },
      uSkyHorizon: { value: mood.skyHorizon.clone() },
      uFog: { value: mood.fog.clone() },
      uFogDensity: { value: mood.fogDensity },
      uGround: { value: QUARTER_STOREY.ground },
      uUpper: { value: QUARTER_STOREY.upper },
    },
  });
}
