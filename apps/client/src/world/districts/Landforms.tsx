/**
 * The land a district sits in: a wooded headland running out to sea, rocky
 * islands on the horizon, the green hills behind the town, a forest ridge
 * round a lake. Each is a height field shaped from its spec in
 * `packages/content` (`LandformSpec`), coloured by height and slope (sand at
 * the water, bare rock on the cliffs, grass and dark woodland above), and
 * wooded with instanced crowns where the slope allows.
 *
 * Everything here is seen from hundreds of metres, so it is built for
 * silhouette and colour, and the fog's aerial perspective does the rest.
 * Two draw calls for all of it: the ground, and the crowns.
 */

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  BufferAttribute,
  Color,
  ConeGeometry,
  IcosahedronGeometry,
  type InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
  type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { LandformSpec } from '@roomate/content';
import { fbm2, seeded } from './noise.ts';

const SAND = new Color('#cdb894');
const ROCK = new Color('#7d7466');
const ROCK_DARK = new Color('#5a5249');
const GRASS = new Color('#6f8a4a');
const WOOD = new Color('#334a2b');
/* Weathered granite: pale grey with a warm cast, darker veins, and wet near black at the water. */
const GRANITE = new Color('#8b857c');
const GRANITE_DARK = new Color('#4d4944');
const GRANITE_WET = new Color('#272523');
const SCRUB = new Color('#77805a');

function smooth(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Height above the water at a point in the landform's own frame. */
export function landformHeight(spec: LandformSpec, lx: number, lz: number): number {
  const r = Math.hypot(lx / spec.rx, lz / spec.rz);
  const ragged = r + (fbm2(lx * 0.012 + spec.seed, lz * 0.012 - spec.seed, 3) - 0.5) * 0.45;
  if (ragged >= 1) return -4;
  const granite = spec.granite ?? 0;
  /* A granite shore stands straight up out of the water; other land slopes in. */
  const body = smooth(1, 1 - (granite > 0 ? 0.03 : spec.cliff * 0.25 + 0.08), ragged);
  const dome = Math.pow(1 - ragged, spec.flatTop ? 0.35 : 0.9);
  const rough = 0.65 + fbm2(lx * 0.02 + spec.seed * 3, lz * 0.02, 4) * 0.7;
  const land = spec.height * body * dome * rough;
  if (granite <= 0) return land;
  /* The rock wall: crags and slabs to about the granite's height, then the land above. */
  const crag = fbm2(lx * 0.09 + spec.seed, lz * 0.09 - spec.seed, 3);
  return Math.max(land, body * granite * (0.45 + crag * 0.95));
}

export interface Built {
  readonly ground: BufferGeometry;
  readonly crowns: Matrix4[];
  readonly crownColours: Color[];
  readonly boulders: Matrix4[];
  readonly boulderColours: Color[];
}

/** Sand at the water, bare rock on the cliffs, grass and woodland above. */
function landColour(out: Color, spec: LandformSpec, h: number, slope: number, n: number): void {
  if (spec.beach && h < 1.1) out.copy(SAND).lerp(ROCK_DARK, smooth(0.3, 1.1, h) * 0.6);
  else if (slope > 0.85) out.copy(ROCK).lerp(ROCK_DARK, n);
  else out.copy(GRASS).lerp(WOOD, Math.min(1, spec.forest * 0.8 + n * 0.5));
}

/** The granite shore's colour at a height, slope and two noises (0 to 1). */
function graniteColour(
  out: Color,
  granite: number,
  h: number,
  slope: number,
  n: number,
  vein: number,
): boolean {
  const top = granite * (0.8 + n * 0.4);
  if (h > top + 1.5 && slope < 0.45) return false;
  out.copy(GRANITE).lerp(GRANITE_DARK, smooth(0.35, 0.75, vein) * 0.8 + n * 0.2);
  out.lerp(GRANITE_WET, 1 - smooth(0.1, 1.8, h));
  /* Above the bare rock, a short fringe of scrub into the grass. */
  if (h > top && slope < 0.45) out.lerp(SCRUB, smooth(top, top + 1.5, h));
  return true;
}

/** One weathered boulder, faceted: an icosahedron pushed in and out by noise, flatter underneath. */
function chunkyBoulder(detail: 0 | 1): BufferGeometry {
  const geometry = new IcosahedronGeometry(1, detail);
  const pos = geometry.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const k = 0.78 + fbm2(x * 1.7 + z, y * 1.7 - z, 2) * 0.5;
    pos.setXYZ(i, x * k, (y < 0 ? y * 0.55 : y) * k, z * k);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Boulders along a granite shore: where the land meets the water, all the way round. */
function placeBoulders(
  spec: LandformSpec,
  eyes: CrownDraw['eyes'],
  out: Matrix4[],
  colours: Color[],
): void {
  const granite = spec.granite ?? 0;
  if (granite <= 0) return;
  const rand = seeded(Math.round(spec.seed * 1000) + 31);
  const cos = Math.cos(spec.turn);
  const sin = Math.sin(spec.turn);
  const perimeter = 2 * Math.PI * Math.sqrt((spec.rx * spec.rx + spec.rz * spec.rz) / 2);
  const samples = Math.min(700, Math.round(perimeter / 6));
  const q = new Quaternion();
  const axis = new Vector3();
  const put = (m: Matrix4, colour: Color): void => {
    const at = [m.elements[12], m.elements[13] + 2, m.elements[14]] as const;
    if (eyes?.every((eye) => buriedM(spec, eye, at) > BURIED_M) === true) return;
    out.push(m);
    colours.push(colour);
  };
  for (let i = 0; i < samples; i++) {
    const a = ((i + rand() * 0.8) / samples) * Math.PI * 2;
    const dx = Math.cos(a) * spec.rx;
    const dz = Math.sin(a) * spec.rz;
    /* Walk out from the middle to the first point below the spray line. */
    let r = 0.55;
    while (r < 1.35 && landformHeight(spec, dx * r, dz * r) > 0.4) r += 0.01;
    if (r >= 1.35) continue;
    /* Now and then a sea stack stands off the shore, tall and narrow. */
    if (rand() < 0.07) {
      const off = r + (8 + rand() * 22) / Math.max(spec.rx, spec.rz);
      const lx = dx * off;
      const lz = dz * off;
      const width = 3 + rand() * 4;
      q.setFromAxisAngle(axis.set(0, 1, 0), rand() * Math.PI);
      put(
        new Matrix4().compose(
          new Vector3(spec.x + lx * cos + lz * sin, spec.level - 1, spec.z - lx * sin + lz * cos),
          q,
          new Vector3(width, 6 + rand() * granite * 0.45, width * (0.7 + rand() * 0.5)),
        ),
        GRANITE.clone().lerp(GRANITE_DARK, 0.3 + rand() * 0.4),
      );
    }
    for (let k = 0; k < 3; k++) {
      const out1 = r + (rand() - 0.2) * (12 / Math.max(spec.rx, spec.rz));
      const lx = dx * out1;
      const lz = dz * out1;
      const size = 1.1 + rand() * rand() * 4.6;
      axis.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize();
      q.setFromAxisAngle(axis, rand() * Math.PI);
      put(
        new Matrix4().compose(
          new Vector3(
            spec.x + lx * cos + lz * sin,
            spec.level - size * 0.25 + rand() * 0.6,
            spec.z - lx * sin + lz * cos,
          ),
          q,
          new Vector3(
            size * (0.8 + rand() * 0.6),
            size * (0.5 + rand() * 0.4),
            size * (0.8 + rand() * 0.6),
          ),
        ),
        GRANITE.clone().lerp(GRANITE_DARK, 0.2 + rand() * 0.6),
      );
    }
  }
}

/** A crown is left out only where the hill stands this far over the line to it, metres. */
const BURIED_M = 5;
/** How far from a crown towards the eye the hill is looked at, metres: closest together where the crest is. */
const CREST_M = [12, 25, 40, 60, 85, 120, 165, 220, 290, 380] as const;

/** How deep the hill itself buries a point on it, seen from an eye, metres: nought or less is in plain view. */
export function buriedM(
  spec: LandformSpec,
  eye: readonly [number, number, number],
  top: readonly [number, number, number],
): number {
  const cos = Math.cos(spec.turn);
  const sin = Math.sin(spec.turn);
  const [ex, ey, ez] = eye;
  const [tx, ty, tz] = top;
  const far = Math.hypot(ex - tx, ez - tz);
  let deepest = -Infinity;
  for (const out of CREST_M) {
    if (out >= far) break;
    const t = out / far;
    const dx = tx + (ex - tx) * t - spec.x;
    const dz = tz + (ez - tz) * t - spec.z;
    const h = spec.level + landformHeight(spec, dx * cos - dz * sin, dx * sin + dz * cos);
    deepest = Math.max(deepest, h - (ty + (ey - ty) * t));
    if (deepest > BURIED_M) break;
  }
  return deepest;
}

export function buildLand(
  specs: readonly LandformSpec[],
  { share, groundStep = 6, clump = 1, eyes }: CrownDraw,
): Built {
  const parts: BufferGeometry[] = [];
  const crowns: Matrix4[] = [];
  const crownColours: Color[] = [];
  const boulders: Matrix4[] = [];
  const boulderColours: Color[] = [];
  const q = new Quaternion();
  const up = new Vector3(0, 1, 0);
  for (const spec of specs) {
    const segX = Math.min(160, Math.max(24, Math.round(spec.rx / groundStep)));
    const segZ = Math.min(160, Math.max(24, Math.round(spec.rz / groundStep)));
    const plane = new PlaneGeometry(spec.rx * 2.4, spec.rz * 2.4, segX, segZ);
    plane.rotateX(-Math.PI / 2);
    const pos = plane.getAttribute('position');
    const colours = new Float32Array(pos.count * 3);
    const cos = Math.cos(spec.turn);
    const sin = Math.sin(spec.turn);
    const heights = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      heights[i] = landformHeight(spec, pos.getX(i), pos.getZ(i));
    }
    const step = (spec.rx * 2.4) / segX;
    const c = new Color();
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const lz = pos.getZ(i);
      const h = heights[i] ?? 0;
      const col = i % (segX + 1);
      const hx = heights[i + (col < segX ? 1 : -1)] ?? h;
      const slope = Math.abs(hx - h) / step;
      const n = fbm2(lx * 0.05, lz * 0.05 + spec.seed, 2);
      const granite = spec.granite ?? 0;
      const rocky =
        granite > 0 && graniteColour(c, granite, h, slope, n, fbm2(lx * 0.21, lz * 0.07, 2));
      if (!rocky) landColour(c, spec, h, slope, n);
      colours.set([c.r, c.g, c.b], i * 3);
      /* Into the world: turned, then moved to the spec's centre. */
      pos.setXYZ(i, spec.x + lx * cos + lz * sin, spec.level + h, spec.z - lx * sin + lz * cos);
    }
    plane.setAttribute('color', new BufferAttribute(colours, 3));
    plane.computeVertexNormals();
    parts.push(plane);

    /* Crowns where it is green, gentle and above the spray. */
    const rand = seeded(Math.round(spec.seed * 1000) + 7);
    const wanted = Math.round(((spec.rx * spec.rz) / 28) * spec.forest * share);
    let tries = wanted * 3;
    let placed = 0;
    while (placed < Math.min(wanted, 5000) && tries-- > 0) {
      const lx = (rand() * 2 - 1) * spec.rx;
      const lz = (rand() * 2 - 1) * spec.rz;
      const h = landformHeight(spec, lx, lz);
      if (h < Math.max(4, (spec.granite ?? 0) * 1.15)) continue;
      const slope = Math.abs(landformHeight(spec, lx + 3, lz) - h) / 3;
      if (slope > 0.8) continue;
      const size = spec.crown * clump * (0.7 + rand() * 0.6);
      const m = new Matrix4();
      q.setFromAxisAngle(up, rand() * Math.PI * 2);
      m.compose(
        new Vector3(
          spec.x + lx * cos + lz * sin,
          /* A clump sits down into the hill: raised like a single tree, the crest's stood off it. */
          spec.level + h + (size * 0.55) / clump,
          spec.z - lx * sin + lz * cos,
        ),
        q,
        new Vector3(size, size * (spec.conifer ? 2.4 : 0.85), size),
      );
      const colour = new Color(spec.conifer ? '#27402a' : '#31492a').offsetHSL(
        (rand() - 0.5) * 0.03,
        0,
        (rand() - 0.5) * 0.08,
      );
      placed++;
      const top = [m.elements[12], m.elements[13] + size * 0.5, m.elements[14]] as const;
      if (eyes?.every((eye) => buriedM(spec, eye, top) > BURIED_M) === true) continue;
      crowns.push(m);
      crownColours.push(colour);
    }
    placeBoulders(spec, eyes, boulders, boulderColours);
  }
  const ground = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  return { ground, crowns, crownColours, boulders, boulderColours };
}

/**
 * How the far woods are drawn: `share` of the crowns a slope would carry,
 * and the round crowns' subdivision. A district whose hills are only ever
 * seen across water (the coast) draws fewer, plainer crowns; the default is
 * every crown, subdivided once, as before.
 */
export interface CrownDraw {
  readonly share: number;
  readonly detail: 0 | 1;
  /** Metres between the ground's grid lines, over the default six. */
  readonly groundStep?: number;
  /** The shore's boulders' subdivision, over the default one: nought where nobody comes near them. */
  readonly boulderDetail?: 0 | 1;
  /** Each crown stands for a clump this many times as wide, over the default one. */
  readonly clump?: number;
  /**
   * Everywhere the hills are looked at from, metres. A crown that none of
   * these can see over the ridge in front of it is not planted.
   */
  readonly eyes?: readonly (readonly [number, number, number])[] | undefined;
}

const ALL_CROWNS: CrownDraw = { share: 1, detail: 1 };

export function Landforms({
  specs,
  crowns = ALL_CROWNS,
}: {
  readonly specs: readonly LandformSpec[];
  readonly crowns?: CrownDraw;
}): React.JSX.Element {
  const built = useMemo(() => buildLand(specs, crowns), [specs, crowns]);
  const conifer = specs.some((s) => s.conifer);
  const crownGeometry = useMemo(
    () =>
      /* A conifer stands on its hem: its underside was half of its triangles and faced the ground. */
      conifer ? new ConeGeometry(0.5, 1, 7, 1, true) : new IcosahedronGeometry(0.55, crowns.detail),
    [conifer, crowns.detail],
  );
  const groundMaterial = useMemo(
    () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 }),
    [],
  );
  const crownMaterial = useMemo(
    () => new MeshStandardMaterial({ roughness: 0.9, metalness: 0, flatShading: true }),
    [],
  );
  const crownsRef = useRef<InstancedMesh>(null);
  const bouldersRef = useRef<InstancedMesh>(null);
  const boulderDetail = crowns.boulderDetail ?? 1;
  const boulderGeometry = useMemo(() => chunkyBoulder(boulderDetail), [boulderDetail]);
  const boulderMaterial = useMemo(
    () => new MeshStandardMaterial({ roughness: 0.88, metalness: 0, flatShading: true }),
    [],
  );

  useLayoutEffect(() => {
    const mesh = crownsRef.current;
    if (mesh === null) return;
    built.crowns.forEach((m, i) => {
      mesh.setMatrixAt(i, m);
      const colour = built.crownColours[i];
      if (colour !== undefined) mesh.setColorAt(i, colour);
    });
    mesh.count = built.crowns.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [built]);

  useLayoutEffect(() => {
    const mesh = bouldersRef.current;
    if (mesh === null) return;
    built.boulders.forEach((m, i) => {
      mesh.setMatrixAt(i, m);
      const colour = built.boulderColours[i];
      if (colour !== undefined) mesh.setColorAt(i, colour);
    });
    mesh.count = built.boulders.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [built]);

  useEffect(
    () => () => {
      built.ground.dispose();
      crownGeometry.dispose();
      groundMaterial.dispose();
      crownMaterial.dispose();
      boulderGeometry.dispose();
      boulderMaterial.dispose();
    },
    [built, crownGeometry, groundMaterial, crownMaterial, boulderGeometry, boulderMaterial],
  );

  return (
    <group name="landforms">
      <mesh geometry={built.ground} material={groundMaterial} receiveShadow />
      {built.crowns.length > 0 ? (
        <instancedMesh
          ref={crownsRef}
          args={[crownGeometry, crownMaterial, built.crowns.length]}
          castShadow={false}
          receiveShadow
        />
      ) : null}
      {built.boulders.length > 0 ? (
        <instancedMesh
          ref={bouldersRef}
          args={[boulderGeometry, boulderMaterial, built.boulders.length]}
          castShadow={false}
          receiveShadow
        />
      ) : null}
    </group>
  );
}
