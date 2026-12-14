/**
 * The road harness's surroundings: building stand-ins, front gardens,
 * hedges and a far skyline, so a shot of the road ends in a street.
 *
 * Harness props only. The city's buildings are Lane 10's kit and its
 * gardens Lane 2's; these are just enough mass and light around the road to
 * judge the road by day, by night and in the rain. Each style is one merged
 * mesh with UVs in metres, so a façade texture of one bay and one storey
 * repeats at true size.
 */

import { useMemo } from 'react';
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three';
import { KERB, ROAD_CLASSES } from '@roomate/content';
import { add, p2, resample, rightOf, scale, type P2 } from '../geometry2d.ts';
import type { RoadLayout } from '../layout.ts';
import { roadMaterials } from '../roadMaterials.ts';
import type { Lawn, Massing } from './scenes.ts';

/** A box stand-in, turned about its centre. */
interface Box {
  readonly c: P2;
  readonly w: number;
  readonly d: number;
  readonly y0: number;
  readonly h: number;
  readonly rot: number;
}

function merge(boxes: readonly Box[], roof: boolean): BufferGeometry {
  const pos: number[] = [];
  const nrm: number[] = [];
  const uv: number[] = [];
  for (const b of boxes) {
    const cos = Math.cos(b.rot);
    const sin = Math.sin(b.rot);
    const at = (lx: number, lz: number): P2 =>
      p2(b.c.x + lx * cos - lz * sin, b.c.z + lx * sin + lz * cos);
    const hx = b.w / 2;
    const hz = b.d / 2;
    const corners = [at(-hx, -hz), at(hx, -hz), at(hx, hz), at(-hx, hz)];
    const y1 = b.y0 + b.h;
    for (let i = 0; i < 4; i += 1) {
      const a = corners[i] ?? p2(0, 0);
      const c = corners[(i + 1) % 4] ?? p2(0, 0);
      const len = Math.hypot(c.x - a.x, c.z - a.z);
      const nx = (c.z - a.z) / len;
      const nz = -(c.x - a.x) / len;
      const v = [
        [a.x, b.y0, a.z, 0, b.y0],
        [c.x, b.y0, c.z, len, b.y0],
        [c.x, y1, c.z, len, y1],
        [a.x, b.y0, a.z, 0, b.y0],
        [c.x, y1, c.z, len, y1],
        [a.x, y1, a.z, 0, y1],
      ];
      /* Wound to face outward. */
      for (const k of [0, 2, 1, 3, 5, 4]) {
        const q = v[k];
        if (!q) continue;
        pos.push(q[0] ?? 0, q[1] ?? 0, q[2] ?? 0);
        nrm.push(nx, 0, nz);
        uv.push(q[3] ?? 0, q[4] ?? 0);
      }
    }
    if (roof) {
      const [a, c, d, e] = corners;
      if (a && c && d && e) {
        for (const q of [a, d, c, a, e, d]) {
          pos.push(q.x, y1, q.z);
          nrm.push(0, 1, 0);
          uv.push(q.x, q.z);
        }
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nrm), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.computeBoundingSphere();
  return g;
}

/** A façade tile: one bay wide and one storey high, a window in a wall. */
function facadeTexture(
  wall: string,
  frame: string,
  bay: number,
  storey: number,
  lit: boolean,
): CanvasTexture {
  const w = 128;
  const h = Math.round((128 * storey) / bay);
  const canvas = document.createElement('canvas');
  canvas.width = w * 4;
  canvas.height = h * 4;
  const g = canvas.getContext('2d');
  if (g) {
    for (let by = 0; by < 4; by += 1) {
      for (let bx = 0; bx < 4; bx += 1) {
        const ox = bx * w;
        const oy = by * h;
        g.fillStyle = lit ? '#000000' : wall;
        g.fillRect(ox, oy, w, h);
        const on = (bx * 3 + by * 5 + bx * by) % 7 < 2;
        g.fillStyle = lit ? (on ? '#c98f4e' : '#000000') : frame;
        g.fillRect(ox + w * 0.14, oy + h * 0.2, w * 0.72, h * 0.62);
        if (!lit) {
          g.fillStyle = '#26313a';
          g.fillRect(ox + w * 0.17, oy + h * 0.23, w * 0.66, h * 0.56);
          g.fillStyle = 'rgba(255,255,255,0.08)';
          g.fillRect(ox + w * 0.17, oy + h * 0.23, w * 0.66, h * 0.12);
        }
      }
    }
  }
  const t = new CanvasTexture(canvas);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.repeat.set(1 / (bay * 4), 1 / (storey * 4));
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const STYLE = {
  stone: { wall: '#b6ab98', frame: '#3b3a37', bay: 3.2, storey: 3.5 },
  brick: { wall: '#8e5b45', frame: '#e7e0d2', bay: 3.0, storey: 3.2 },
  glass: { wall: '#5e6d78', frame: '#20262b', bay: 1.6, storey: 3.5 },
  duplex: { wall: '#ddd3c1', frame: '#1f2124', bay: 3.4, storey: 3.0 },
} as const;

function styleMaterial(style: keyof typeof STYLE, night: number): MeshStandardMaterial {
  const s = STYLE[style];
  return new MeshStandardMaterial({
    map: facadeTexture(s.wall, s.frame, s.bay, s.storey, false),
    emissiveMap: facadeTexture(s.wall, s.frame, s.bay, s.storey, true),
    emissive: '#ffffff',
    emissiveIntensity: night * 0.75,
    roughness: style === 'glass' ? 0.25 : 0.85,
    metalness: style === 'glass' ? 0.3 : 0,
  });
}

/**
 * Houses along a curved residential street: a front lawn behind the
 * footway with a clipped hedge, a pale driveway gap, and a two-storey
 * stand-in of the reference duplex (cream above, charcoal below).
 */
function residentialLots(layout: RoadLayout): {
  readonly houses: Box[];
  readonly bases: Box[];
  readonly lawns: Box[];
  readonly hedges: Box[];
} {
  const houses: Box[] = [];
  const bases: Box[] = [];
  const lawns: Box[] = [];
  const hedges: Box[] = [];
  for (const seg of layout.segments) {
    const cls = ROAD_CLASSES[seg.cls.id];
    const front = seg.halfWidth + KERB.width + cls.verge + cls.pavement;
    const lot = 19;
    for (let s = 8; s < seg.length - 8; s += lot) {
      const { points, dirs } = resample(seg.centre, s, s + 0.01, 1);
      const at = points[0] ?? p2(0, 0);
      const d = dirs[0] ?? p2(1, 0);
      const r = rightOf(d);
      const rot = Math.atan2(d.z, d.x);
      for (const side of [-1, 1]) {
        const yard = 6;
        const lawnC = add(at, scale(r, side * (front + yard / 2)));
        lawns.push({ c: lawnC, w: lot - 4.2, d: yard, y0: 0, h: 0.12, rot });
        const hedgeC = add(at, scale(r, side * (front + 0.6)));
        hedges.push({ c: hedgeC, w: lot - 5.5, d: 0.8, y0: 0.1, h: 1.05, rot });
        const houseC = add(at, scale(r, side * (front + yard + 5)));
        bases.push({ c: houseC, w: 11, d: 10, y0: 0, h: 3.0, rot });
        const upperC = add(houseC, scale(r, side * -0.6));
        houses.push({ c: upperC, w: 12, d: 11, y0: 3.0, h: 3.2, rot });
      }
    }
  }
  return { houses, bases, lawns, hedges };
}

export function HarnessContext({
  layout,
  massing,
  night,
  residential,
}: {
  readonly layout: RoadLayout;
  readonly massing: readonly Massing[];
  readonly lawns: readonly Lawn[];
  readonly night: number;
  readonly residential: boolean;
}): React.JSX.Element {
  const meshes = useMemo(() => {
    const byStyle = new Map<keyof typeof STYLE, Box[]>();
    for (const m of massing) {
      const list = byStyle.get(m.style) ?? [];
      list.push({ c: p2(m.x, m.z), w: m.w, d: m.d, y0: 0, h: m.h, rot: 0 });
      byStyle.set(m.style, list);
    }
    const lots = residential ? residentialLots(layout) : null;
    /* A far skyline in the haze, so no view ends in nothing. */
    const skyline: Box[] = [];
    for (let i = 0; i < 48; i += 1) {
      const a = (i / 48) * Math.PI * 2;
      const r = (residential ? 520 : 320) + ((i * 37) % 90);
      skyline.push({
        c: p2(Math.cos(a) * r, Math.sin(a) * r),
        w: 24 + (i % 4) * 8,
        d: 24,
        y0: 0,
        h: 40 + ((i * 53) % 110),
        rot: a,
      });
    }
    return {
      styles: [...byStyle.entries()].map(([style, boxes]) => ({
        style,
        geometry: merge(boxes, true),
      })),
      lots: lots
        ? {
            houses: merge(lots.houses, true),
            bases: merge(lots.bases, false),
            lawns: merge(lots.lawns, true),
            hedges: merge(lots.hedges, true),
          }
        : null,
      skyline: merge(skyline, true),
    };
  }, [layout, massing, residential]);

  const materials = useMemo(
    () => ({
      stone: styleMaterial('stone', night),
      brick: styleMaterial('brick', night),
      glass: styleMaterial('glass', night),
      duplex: styleMaterial('duplex', night),
      base: new MeshStandardMaterial({ color: '#3c3d40', roughness: 0.8 }),
      hedge: new MeshStandardMaterial({
        color: '#5b8a45',
        roughness: 0.95,
        map: roadMaterials().verge.map,
      }),
      far: styleMaterial('glass', night),
      ground: new MeshStandardMaterial({ color: '#6d6a63', roughness: 0.95 }),
      field: new MeshStandardMaterial({ color: '#4f6338', roughness: 0.95 }),
    }),
    [night],
  );

  return (
    <group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.04, 0]}
        receiveShadow
        material={residential ? materials.field : materials.ground}
      >
        <planeGeometry args={[1400, 1400]} />
      </mesh>
      {meshes.styles.map(({ style, geometry }) => (
        <mesh
          key={style}
          geometry={geometry}
          material={materials[style]}
          castShadow
          receiveShadow
        />
      ))}
      {meshes.lots ? (
        <>
          <mesh
            geometry={meshes.lots.houses}
            material={materials.duplex}
            castShadow
            receiveShadow
          />
          <mesh geometry={meshes.lots.bases} material={materials.base} castShadow receiveShadow />
          <mesh geometry={meshes.lots.lawns} material={roadMaterials().verge} receiveShadow />
          <mesh geometry={meshes.lots.hedges} material={materials.hedge} castShadow receiveShadow />
        </>
      ) : null}
      <mesh geometry={meshes.skyline} material={materials.far} />
    </group>
  );
}
