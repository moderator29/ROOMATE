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

function smooth(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Height above the water at a point in the landform's own frame. */
export function landformHeight(spec: LandformSpec, lx: number, lz: number): number {
  const r = Math.hypot(lx / spec.rx, lz / spec.rz);
  const ragged = r + (fbm2(lx * 0.012 + spec.seed, lz * 0.012 - spec.seed, 3) - 0.5) * 0.45;
  if (ragged >= 1) return -4;
  const body = smooth(1, 1 - spec.cliff * 0.25 - 0.08, ragged);
  const dome = Math.pow(1 - ragged, spec.flatTop ? 0.35 : 0.9);
  const rough = 0.65 + fbm2(lx * 0.02 + spec.seed * 3, lz * 0.02, 4) * 0.7;
  return spec.height * body * dome * rough;
}

interface Built {
  readonly ground: BufferGeometry;
  readonly crowns: Matrix4[];
  readonly crownColours: Color[];
}

function build(specs: readonly LandformSpec[], share: number, groundStep: number): Built {
  const parts: BufferGeometry[] = [];
  const crowns: Matrix4[] = [];
  const crownColours: Color[] = [];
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
      if (spec.beach && h < 1.1) c.copy(SAND).lerp(ROCK_DARK, smooth(0.3, 1.1, h) * 0.6);
      else if (slope > 0.85) c.copy(ROCK).lerp(ROCK_DARK, n);
      else c.copy(GRASS).lerp(WOOD, Math.min(1, spec.forest * 0.8 + n * 0.5));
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
      if (h < 4) continue;
      const slope = Math.abs(landformHeight(spec, lx + 3, lz) - h) / 3;
      if (slope > 0.8) continue;
      const size = spec.crown * (0.7 + rand() * 0.6);
      const m = new Matrix4();
      q.setFromAxisAngle(up, rand() * Math.PI * 2);
      m.compose(
        new Vector3(
          spec.x + lx * cos + lz * sin,
          spec.level + h + size * 0.55,
          spec.z - lx * sin + lz * cos,
        ),
        q,
        new Vector3(size, size * (spec.conifer ? 2.4 : 0.85), size),
      );
      crowns.push(m);
      crownColours.push(
        new Color(spec.conifer ? '#27402a' : '#31492a').offsetHSL(
          (rand() - 0.5) * 0.03,
          0,
          (rand() - 0.5) * 0.08,
        ),
      );
      placed++;
    }
  }
  const ground = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  return { ground, crowns, crownColours };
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
}

const ALL_CROWNS: CrownDraw = { share: 1, detail: 1 };

export function Landforms({
  specs,
  crowns = ALL_CROWNS,
}: {
  readonly specs: readonly LandformSpec[];
  readonly crowns?: CrownDraw;
}): React.JSX.Element {
  const groundStep = crowns.groundStep ?? 6;
  const built = useMemo(
    () => build(specs, crowns.share, groundStep),
    [specs, crowns.share, groundStep],
  );
  const conifer = specs.some((s) => s.conifer);
  const crownGeometry = useMemo(
    () => (conifer ? new ConeGeometry(0.5, 1, 7) : new IcosahedronGeometry(0.55, crowns.detail)),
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

  useEffect(
    () => () => {
      built.ground.dispose();
      crownGeometry.dispose();
      groundMaterial.dispose();
      crownMaterial.dispose();
    },
    [built, crownGeometry, groundMaterial, crownMaterial],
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
    </group>
  );
}
