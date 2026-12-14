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
function facadeTexture(wall: string, frame: string, bay: number, storey: number): CanvasTexture {
  const w = 128;
  const h = Math.round((128 * storey) / bay);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = wall;
    g.fillRect(0, 0, w, h);
    g.fillStyle = frame;
    g.fillRect(w * 0.14, h * 0.2, w * 0.72, h * 0.62);
    g.fillStyle = '#1b2025';
    g.fillRect(w * 0.17, h * 0.23, w * 0.66, h * 0.56);
  }
  const t = new CanvasTexture(canvas);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.repeat.set(1 / bay, 1 / storey);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/*
 * Quiet on purpose: dark, plausible massing so a frame is judged on its
 * road. The buildings themselves are Lane 10's.
 */
const STYLE = {
  stone: { wall: '#6f6a62', frame: '#2c2b29', bay: 3.2, storey: 3.5 },
  brick: { wall: '#5d4a42', frame: '#2a2725', bay: 3.0, storey: 3.2 },
  glass: { wall: '#3f474d', frame: '#1c2024', bay: 1.6, storey: 3.5 },
  duplex: { wall: '#bdb6a9', frame: '#1f2124', bay: 3.4, storey: 3.0 },
} as const;

function styleMaterial(style: keyof typeof STYLE): MeshStandardMaterial {
  const s = STYLE[style];
  return new MeshStandardMaterial({
    map: facadeTexture(s.wall, s.frame, s.bay, s.storey),
    roughness: style === 'glass' ? 0.35 : 0.9,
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
  readonly drives: Box[];
} {
  const houses: Box[] = [];
  const bases: Box[] = [];
  const lawns: Box[] = [];
  const hedges: Box[] = [];
  const drives: Box[] = [];
  const lotWidth = 20;
  const yard = 7;
  for (const seg of layout.segments) {
    const cls = ROAD_CLASSES[seg.cls.id];
    const front = seg.halfWidth + KERB.width + cls.verge + cls.pavement;
    const def = layout.network.segments.find((x) => x.id === seg.id);
    /* A lot starts at each driveway; without driveways, lots run on a rhythm. */
    const lots: { readonly at: number; readonly side: 1 | -1; readonly drive: number }[] =
      def?.driveways && def.driveways.length > 0
        ? def.driveways.map((d) => ({
            at: d.along,
            side: d.side === 'left' ? -1 : 1,
            drive: d.width,
          }))
        : Array.from({ length: Math.max(0, Math.floor((seg.length - 16) / 19)) }, (_, k) => [
            { at: 8 + k * 19, side: -1 as const, drive: 0 },
            { at: 8 + k * 19, side: 1 as const, drive: 0 },
          ]).flat();
    for (const lot of lots) {
      const centreAt =
        lot.drive > 0 ? lot.at + lot.drive / 2 + (lotWidth - lot.drive) / 2 - 0.5 : lot.at;
      const sample = (along: number): { at: P2; r: P2; rot: number } => {
        const { points, dirs } = resample(seg.centre, along, along + 0.01, 1);
        const d = dirs[0] ?? p2(1, 0);
        return { at: points[0] ?? p2(0, 0), r: rightOf(d), rot: Math.atan2(d.z, d.x) };
      };
      const { at, r, rot } = sample(centreAt);
      const side = lot.side;
      const width = lot.drive > 0 ? lotWidth - lot.drive - 1.5 : lotWidth - 4;
      lawns.push({
        c: add(at, scale(r, side * (front + yard / 2))),
        w: width,
        d: yard,
        y0: 0,
        h: 0.12,
        rot,
      });
      hedges.push({
        c: add(at, scale(r, side * (front + 0.6))),
        w: width - 1.2,
        d: 0.8,
        y0: 0.1,
        h: 1.05,
        rot,
      });
      const houseC = add(at, scale(r, side * (front + yard + 5)));
      bases.push({ c: houseC, w: 11, d: 10, y0: 0, h: 3.0, rot });
      houses.push({ c: add(houseC, scale(r, side * -0.6)), w: 12, d: 11, y0: 3.0, h: 3.2, rot });
      if (lot.drive > 0) {
        const dr = sample(lot.at);
        drives.push({
          c: add(dr.at, scale(dr.r, side * (front + (yard + 3) / 2))),
          w: lot.drive,
          d: yard + 3,
          y0: 0,
          h: 0.135,
          rot: dr.rot,
        });
      }
    }
  }
  return { houses, bases, lawns, hedges, drives };
}

export function HarnessContext({
  layout,
  massing,
  residential,
}: {
  readonly layout: RoadLayout;
  readonly massing: readonly Massing[];
  readonly lawns: readonly Lawn[];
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
    const guardhouses: Box[] = layout.gates.map((g) => ({
      c: p2(g.house.x, g.house.z),
      w: g.house.width,
      d: g.house.depth,
      y0: 0.14,
      h: 2.7,
      rot: -g.house.rot,
    }));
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
            drives: merge(lots.drives, true),
          }
        : null,
      skyline: merge(skyline, true),
      guardhouses: merge(guardhouses, true),
    };
  }, [layout, massing, residential]);

  const materials = useMemo(
    () => ({
      stone: styleMaterial('stone'),
      brick: styleMaterial('brick'),
      glass: styleMaterial('glass'),
      duplex: styleMaterial('duplex'),
      base: new MeshStandardMaterial({ color: '#3c3d40', roughness: 0.8 }),
      hedge: new MeshStandardMaterial({
        color: '#5b8a45',
        roughness: 0.95,
        map: roadMaterials().verge.map,
      }),
      far: styleMaterial('glass'),
      ground: new MeshStandardMaterial({ color: '#6d6a63', roughness: 0.95 }),
      field: new MeshStandardMaterial({ color: '#4f6338', roughness: 0.95 }),
    }),
    [],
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
          <mesh geometry={meshes.lots.drives} material={roadMaterials().kerb} receiveShadow />
        </>
      ) : null}
      <mesh geometry={meshes.skyline} material={materials.far} />
      <mesh geometry={meshes.guardhouses} material={materials.base} castShadow receiveShadow />
    </group>
  );
}
