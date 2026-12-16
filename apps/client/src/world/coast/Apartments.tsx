/**
 * The apartment blocks on the land side of the line (refs 02 and 16): low
 * three- and four-storey blocks in warm render, every flat with a balcony to
 * the sea. Each balcony has a concrete slab with a white edge, a bar railing,
 * party fins either side, a sliding glass door with curtains or blinds behind
 * it, and often an air-conditioner. Ground floors have windows and a lit
 * entrance under a canopy; roofs have parapets, a water tank, plant boxes
 * and aerials. A second row stands behind a lane.
 *
 * Everything is merged per material (`../districts/batch.ts`): the whole
 * town is about a dozen draw calls. The layout is fixed (`noise.ts`), the
 * same on every visit.
 */

import { useEffect, useMemo } from 'react';
import {
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  LOD,
  Mesh,
  MeshStandardMaterial,
  type BufferGeometry,
  type Material,
} from 'three';
import { COAST_CARD_FROM_M, COAST_LAYOUT, COAST_TOWN_BLOCKS } from '@roomate/content';
import { addCard, balconyBayTextures, type CardBatches } from './blockCard.ts';
import { Batch } from '../districts/batch.ts';
import { hash2 } from '../districts/noise.ts';
import { airConTexture, interiorTexture, railingTexture } from '../districts/facadeTextures.ts';
import { surfaceMaterial } from '../districts/surfaceMaterial.ts';

const B = COAST_TOWN_BLOCKS;
const L = COAST_LAYOUT;
const SEA_FACE = Math.PI;

const RENDERS = ['#e6dccb', '#dccab0', '#e3d3b8', '#d8d4cc', '#e0cbad'].map((c) => new Color(c));
const ACCENTS = ['#b98a66', '#a99278', '#8f9a92', '#b59b72'].map((c) => new Color(c));
const WHITE = new Color('#e4e0d6');

interface Batches {
  readonly walls: Batch;
  readonly accents: Batch;
  readonly concrete: Batch;
  readonly frames: Batch;
  readonly glass: Batch;
  readonly roomsLit: Batch;
  readonly roomsDark: Batch;
  readonly railings: Batch;
  readonly aircon: Batch;
  readonly metal: Batch;
  readonly doors: Batch;
  readonly roof: Batch;
}

function batches(): Batches {
  return {
    walls: new Batch(),
    accents: new Batch(),
    concrete: new Batch(),
    frames: new Batch(),
    glass: new Batch(),
    roomsLit: new Batch(),
    roomsDark: new Batch(),
    railings: new Batch(),
    aircon: new Batch(),
    metal: new Batch(),
    doors: new Batch(),
    roof: new Batch(),
  };
}

/** A window or glazed door on a face: the room behind, the glass, a frame and a mullion. */
function opening(
  b: Batches,
  key: number,
  centre: readonly [number, number, number],
  width: number,
  height: number,
  turn: number,
  sliding: boolean,
): void {
  const out = turn === SEA_FACE ? -1 : turn === 0 ? 1 : 0;
  const side = turn === Math.PI / 2 ? 1 : turn === -Math.PI / 2 ? -1 : 0;
  const at = (d: number): [number, number, number] => [
    centre[0] + side * d,
    centre[1],
    centre[2] + out * d,
  ];
  const variant = Math.floor(hash2(key, 3.1) * 4);
  const lit = hash2(key, 7.7) > 0.58;
  (lit ? b.roomsLit : b.roomsDark).quad(at(0.015), width, height, turn, [
    variant / 4,
    0,
    (variant + 1) / 4,
    1,
  ]);
  b.glass.quad(at(0.03), width, height, turn);
  const t = 0.06;
  const across = side === 0;
  /* A frame bar is a flat strip a hair proud of the glass: as boxes, five
     to a window across the whole seafront, they were 112k triangles. */
  const frame = (dx: number, dy: number, w: number, h: number): void => {
    const p = at(0.06);
    b.frames.quad(
      [p[0] + (across ? dx : 0), p[1] + dy, p[2] + (across ? 0 : dx)],
      w,
      h,
      turn,
      undefined,
      WHITE,
    );
  };
  frame(0, height / 2, width + t, t);
  frame(0, -height / 2, width + t, t);
  frame(-width / 2, 0, t, height);
  frame(width / 2, 0, t, height);
  if (sliding) frame(0.1, 0, t * 0.8, height);
  else frame(0, height * 0.12, width, t * 0.7);
}

function airCon(b: Batches, at: readonly [number, number, number], facing: number): void {
  b.metal.box([at[0], at[1], at[2]], [0.82, 0.58, 0.28]);
  b.aircon.quad(
    [at[0], at[1], at[2] + facing * 0.145],
    0.8,
    0.56,
    facing < 0 ? SEA_FACE : 0,
    [0, 0, 1, 1],
  );
}

function block(
  b: Batches,
  x0: number,
  x1: number,
  front: number,
  storeys: number,
  i: number,
): void {
  const width = x1 - x0;
  const cx = (x0 + x1) / 2;
  const height = B.ground + storeys * B.storey;
  const back = front + B.depth;
  const render = RENDERS[i % RENDERS.length] ?? WHITE;
  const accent = ACCENTS[Math.floor(hash2(i, 9) * ACCENTS.length)] ?? WHITE;
  const accentEnd = hash2(i, 4.4) > 0.45;

  /* The body, its plinth and the parapet cap. */
  b.walls.box([cx, height / 2, (front + back) / 2], [width, height, B.depth], render);
  b.concrete.box([cx, 0.3, (front + back) / 2], [width + 0.12, 0.6, B.depth + 0.12]);
  b.walls.box([cx, height + 0.45, front + 0.1], [width, 0.9, 0.2], render);
  b.walls.box([cx, height + 0.45, back - 0.1], [width, 0.9, 0.2], render);
  b.walls.box([x0 + 0.1, height + 0.45, (front + back) / 2], [0.2, 0.9, B.depth], render);
  b.walls.box([x1 - 0.1, height + 0.45, (front + back) / 2], [0.2, 0.9, B.depth], render);
  b.concrete.box([cx, height + 0.93, front + 0.1], [width + 0.08, 0.07, 0.3]);
  b.concrete.box([cx, height + 0.93, back - 0.1], [width + 0.08, 0.07, 0.3]);

  /* Bays to the sea. */
  const bays = Math.max(3, Math.round(width / 3.7));
  const bayW = width / bays;
  for (let s = 0; s < storeys; s++) {
    const floor = B.ground + s * B.storey;
    for (let k = 0; k < bays; k++) {
      const bx = x0 + bayW * (k + 0.5);
      const key = i * 1000 + s * 50 + k;
      if (s === 0) {
        if (k === Math.floor(bays / 2)) {
          /* The entrance: a glazed door, a canopy and a lamp. */
          opening(b, key, [bx, floor + 1.15, front], 1.6, 2.2, SEA_FACE, true);
          b.concrete.box([bx, floor + 2.5, front - 0.7], [2.4, 0.14, 1.4]);
          b.doors.box([bx, floor + 2.38, front - 1.36], [2.3, 0.08, 0.06]);
        } else {
          opening(b, key, [bx, floor + 1.5, front], Math.min(2, bayW - 1), 1.3, SEA_FACE, false);
        }
        continue;
      }
      const depth = B.balconyDepth;
      /* The slab with its white edge, and the fins either side. */
      b.concrete.box([bx, floor - 0.08, front - depth / 2], [bayW - 0.02, 0.16, depth]);
      b.frames.box([bx, floor - 0.08, front - depth - 0.01], [bayW - 0.02, 0.18, 0.04], WHITE);
      const fin = (x: number): void => {
        const finColour = accentEnd && (k === 0 || k === bays - 1) ? accent : render;
        b.walls.box(
          [x, floor + B.storey / 2 - 0.08, front - depth / 2],
          [0.18, B.storey, depth],
          finColour,
        );
      };
      fin(bx - bayW / 2 + 0.09);
      if (k === bays - 1) fin(bx + bayW / 2 - 0.09);
      /* The railing along the front, bars every 11 cm. */
      const span = bayW - 0.22;
      b.railings.quad([bx, floor + 0.55, front - depth + 0.02], span, 1.0, SEA_FACE, [
        0,
        0,
        span,
        1,
      ]);
      b.frames.box([bx, floor + 1.06, front - depth + 0.02], [span, 0.05, 0.07], WHITE);
      /* The sliding door, sometimes a window beside it. */
      opening(
        b,
        key,
        [bx - 0.25, floor + 1.15, front],
        Math.min(2.3, bayW - 1.1),
        2.1,
        SEA_FACE,
        true,
      );
      if (hash2(key, 1.3) > 0.45) {
        airCon(b, [bx + bayW / 2 - 0.65, floor + 0.32, front - depth + 0.4], -1);
      }
      /* The soffit of the slab above reads as a lit underside at night: nothing extra. */
    }
  }
  /* The top slab over the highest balconies. */
  b.concrete.box([cx, height - 0.08, front - B.balconyDepth / 2], [width, 0.16, B.balconyDepth]);
  b.frames.box([cx, height - 0.08, front - B.balconyDepth - 0.01], [width, 0.18, 0.04], WHITE);

  /* The ends and the back: windows on every storey, a stair core behind. */
  for (let s = 0; s < storeys; s++) {
    const y = B.ground + s * B.storey + 1.5;
    for (const [x, turn] of [
      [x0, -Math.PI / 2],
      [x1, Math.PI / 2],
    ] as const) {
      for (const dz of [B.depth * 0.3, B.depth * 0.7]) {
        opening(b, i * 999 + s * 7 + dz, [x, y, front + dz], 0.9, 1.2, turn, false);
      }
    }
    for (let k = 0; k < bays; k++) {
      const bx = x0 + bayW * (k + 0.5);
      opening(b, i * 777 + s * 31 + k, [bx, y, back], 1.3, 1.2, 0, false);
    }
  }
  b.walls.box(
    [cx + width * 0.18, (height + 1.6) / 2, back + 1.2],
    [3.2, height + 1.6, 2.4],
    render,
  );

  /* The roof: a membrane inside the parapets with its drainage strips,
     solar panels on most blocks, vents, a water tank on legs, aerials. */
  b.roof.box([cx, height + 0.03, (front + back) / 2], [width - 0.4, 0.06, B.depth - 0.4]);
  for (let r = 1; r < 4; r++) {
    b.roof.box(
      [x0 + (width * r) / 4, height + 0.07, (front + back) / 2],
      [0.25, 0.04, B.depth - 0.5],
      new Color('#9b968c'),
    );
  }
  if (hash2(i, 7.7) > 0.3) {
    const rows = Math.max(2, Math.floor((width - 8) / 2.2));
    for (let r = 0; r < rows; r++) {
      b.frames.box(
        [x0 + 1.6 + r * 2.2, height + 0.55, front + 2.6],
        [2.0, 0.05, 2.6],
        new Color('#1f2a36'),
        0,
        -0.42,
      );
      b.metal.box(
        [x0 + 1.6 + r * 2.2, height + 0.3, front + 3.5],
        [0.06, 0.6, 0.06],
        new Color('#7d807e'),
      );
    }
  }
  for (let v = 0; v < 3; v++) {
    const vx = x0 + width * (0.2 + v * 0.27 + hash2(i, v) * 0.08);
    b.metal.box([vx, height + 0.35, back - 1.4], [0.5, 0.7, 0.5], new Color('#a4a6a2'));
  }
  const tankX = x0 + width * (0.25 + hash2(i, 5) * 0.2);
  b.metal.add(
    new CylinderGeometry(0.9, 0.9, 1.6, 14).translate(tankX, height + 1.9, back - 3),
    new Color('#c9cbc8'),
  );
  for (const [dx, dz] of [
    [-0.6, -0.6],
    [0.6, -0.6],
    [-0.6, 0.6],
    [0.6, 0.6],
  ] as const) {
    b.metal.box([tankX + dx, height + 0.6, back - 3 + dz], [0.08, 1.2, 0.08], new Color('#7d807e'));
  }
  b.walls.box([x1 - 3, height + 1.3, back - 3.5], [3, 2.6, 3], render);
  for (let a = 0; a < 3; a++) {
    const ax = x0 + width * (0.55 + a * 0.12);
    b.metal.box([ax, height + 2.2, front + 2.5 + a], [0.04, 3.4, 0.04], new Color('#5e6264'));
    b.metal.box([ax, height + 3.3, front + 2.5 + a], [1.2, 0.03, 0.03], new Color('#5e6264'));
  }
}

/** The blocks are batched in strips this long, so the camera culls the ones behind it. */
const STRIP = 90;

interface Strip {
  /** Where the strip's middle is along the front: its geometry is built about it. */
  readonly x: number;
  readonly near: Record<keyof Batches, BufferGeometry | null>;
  readonly far: Record<keyof CardBatches, BufferGeometry | null>;
}

interface Built {
  /** One set of batches per strip of seafront, near and far. */
  readonly strips: readonly Strip[];
}

function build(): Built {
  const byStrip = new Map<number, { near: Batches; far: CardBatches }>();
  const stripOf = (x: number): { near: Batches; far: CardBatches } => {
    const key = Math.floor(x / STRIP);
    const found = byStrip.get(key);
    if (found !== undefined) return found;
    const made = { near: batches(), far: { body: new Batch(), face: new Batch() } };
    byStrip.set(key, made);
    return made;
  };
  const clear = L.crossing.centreX;
  let i = 0;
  for (const [front, offset] of [
    [B.frontZ, 0],
    [B.backRowZ, 9],
  ] as const) {
    let x = L.trackFrom + 25 + offset;
    while (x < L.trackTo - 25) {
      const width = B.width[0] + hash2(i, 1.9) * (B.width[1] - B.width[0]);
      const gap = B.gap[0] + hash2(i, 2.7) * (B.gap[1] - B.gap[0]);
      const x0 = x;
      const x1 = x + width;
      x = x1 + gap;
      i++;
      if (x1 > clear - B.roadClear && x0 < clear + B.roadClear) continue;
      const storeys = hash2(i, 6.1) > 0.5 ? B.storeys[1] : B.storeys[0];
      const z = front + hash2(i, 8.2) * 2;
      const strip = stripOf((x0 + x1) / 2);
      block(strip.near, x0, x1, z, storeys, i);
      addCard(strip.far, x0, x1, z, storeys, RENDERS[i % RENDERS.length] ?? WHITE);
    }
  }
  const built = <K extends string>(
    b: Record<K, Batch>,
    x: number,
  ): Record<K, BufferGeometry | null> =>
    Object.fromEntries(
      Object.entries(b).map(([k, v]) => [k, (v as Batch).build()?.translate(-x, 0, 0) ?? null]),
    ) as Record<K, BufferGeometry | null>;
  const strips = [...byStrip.entries()].map(([key, b]) => {
    const x = (key + 0.5) * STRIP;
    return { x, near: built(b.near, x), far: built(b.far, x) };
  });
  return { strips };
}

function materials(night: boolean): Record<keyof Batches, Material> {
  const rooms = interiorTexture();
  const railing = railingTexture();
  const room = (lit: boolean): MeshStandardMaterial =>
    new MeshStandardMaterial({
      color: '#ffffff',
      map: rooms,
      roughness: 0.9,
      emissive: new Color(lit && night ? '#ffd29a' : '#000000'),
      emissiveMap: rooms,
      emissiveIntensity: lit && night ? 1.4 : 0,
    });
  return {
    walls: surfaceMaterial('plaster', { vertexColors: true, scale: 1.2, macro: 0.25, ao: 0.4 }),
    accents: surfaceMaterial('plaster', { vertexColors: true }),
    concrete: surfaceMaterial('concrete', { tint: '#dcd8d0', scale: 0.6 }),
    roof: surfaceMaterial('concrete', { vertexColors: true, tint: '#7f7c76', scale: 0.8 }),
    frames: new MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3 }),
    glass: new MeshStandardMaterial({
      color: '#4f6670',
      roughness: 0.03,
      metalness: 0.2,
      transparent: true,
      opacity: night ? 0.25 : 0.55,
      envMapIntensity: 1.4,
    }),
    roomsLit: room(true),
    roomsDark: room(false),
    railings: new MeshStandardMaterial({
      map: railing,
      alphaTest: 0.4,
      side: DoubleSide,
      roughness: 0.45,
      metalness: 0.3,
    }),
    aircon: new MeshStandardMaterial({ map: airConTexture(), roughness: 0.6 }),
    metal: new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.5 }),
    doors: new MeshStandardMaterial({ color: '#3b3f42', roughness: 0.5, metalness: 0.6 }),
  };
}

/** What a lean tier leaves off the blocks: the window frames, the roof plant and the air-con boxes. */
const FINE = new Set<keyof Batches>(['frames', 'metal', 'aircon']);

export function Apartments({
  night,
  lean = false,
}: {
  readonly night: boolean;
  /** A phone's tier: the blocks without their fine detail (`COAST_DETAIL`). */
  readonly lean?: boolean;
}): React.JSX.Element {
  const built = useMemo(build, []);
  const m = useMemo(() => materials(night), [night]);
  const cards = useMemo(() => cardMaterials(night), [night]);
  useEffect(
    () => () => {
      for (const strip of built.strips) {
        for (const g of Object.values(strip.near)) g?.dispose();
        for (const g of Object.values(strip.far)) g?.dispose();
      }
    },
    [built],
  );
  useEffect(
    () => () => {
      for (const mat of [...Object.values(m), cards.body, cards.face]) mat.dispose();
    },
    [m, cards],
  );
  /*
   * Each strip is a level of detail: the full blocks near, the far cards
   * (`blockCard.ts`) once the strip's nearest end is `COAST_CARD_FROM_M`
   * off. Three swaps them each frame by the strip's distance from the camera.
   */
  const levels = useMemo(
    () =>
      built.strips.map((strip) => {
        const lod = new LOD();
        lod.position.set(strip.x, 0, B.frontZ + B.depth);
        const near = new Group();
        (Object.keys(strip.near) as (keyof Batches)[]).forEach((key) => {
          const g = strip.near[key];
          if (g === null || (lean && FINE.has(key))) return;
          const mesh = new Mesh(g, m[key]);
          /* Frames and metal are thin: their shadows are a few pixels and cost the whole shadow pass. */
          mesh.castShadow = SOLID.has(key);
          mesh.receiveShadow = true;
          mesh.position.z = -(B.frontZ + B.depth);
          near.add(mesh);
        });
        const far = new Group();
        (Object.keys(strip.far) as (keyof CardBatches)[]).forEach((key) => {
          const g = strip.far[key];
          if (g === null) return;
          const mesh = new Mesh(g, cards[key]);
          mesh.position.z = -(B.frontZ + B.depth);
          far.add(mesh);
        });
        lod.addLevel(near, 0);
        lod.addLevel(far, COAST_CARD_FROM_M + STRIP / 2);
        return lod;
      }),
    [built, m, cards, lean],
  );
  return (
    <group name="coast-apartments">
      {levels.map((lod, n) => (
        <primitive key={String(n)} object={lod} />
      ))}
    </group>
  );
}

/** Walls and roofs that cast: the rest is thin. */
const SOLID = new Set<keyof Batches>(['walls', 'accents', 'concrete']);

function cardMaterials(night: boolean): Record<keyof CardBatches, Material> {
  const bay = balconyBayTextures();
  return {
    body: surfaceMaterial('plaster', { vertexColors: true, scale: 1.2, macro: 0.25, ao: 0.4 }),
    face: new MeshStandardMaterial({
      vertexColors: true,
      map: bay?.map ?? null,
      roughness: 0.85,
      emissive: new Color(night ? '#ffd29a' : '#000000'),
      emissiveMap: bay?.glow ?? null,
      emissiveIntensity: night ? 0.8 : 0,
    }),
  };
}
