/**
 * A street of buildings from a list of lots: walk-ups and small blocks with
 * shops at their feet, the kind every district's streets are lined with.
 * Each lot is a body in warm render or plaster; a shop front of lit glass
 * under a fascia, a wordless sign and an awning; windows by bay with frames
 * and rooms behind; balconies on some; air-conditioners; a blade sign up
 * the corner on some; a cornice; and a flat roof with its kit or a tiled
 * pitched roof.
 *
 * Merged per material (`batch.ts`): a whole street is about fifteen draw
 * calls. Fixed by `noise.ts`, so every visit is the same street.
 *
 * Built twice. Beside the camera a window is five bars, a sill and a pane;
 * past a few strides it is a white border round the room, 6 triangles for
 * 78, and the street is the same street (`levelTiles.ts`).
 */

import { useEffect, useMemo } from 'react';
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  MeshStandardMaterial,
  type Material,
} from 'three';
import { LevelTileBatch } from '../../render/LevelTileBatch.tsx';
import type { LevelTile } from '../../render/levelTiles.ts';
import { Batch } from './batch.ts';
import { hash2 } from './noise.ts';
import {
  SIGN_ROWS,
  airConTexture,
  interiorTexture,
  railingTexture,
  signTexture,
} from './facadeTextures.ts';
import { surfaceMaterial } from './surfaceMaterial.ts';

export interface Lot {
  readonly x0: number;
  readonly x1: number;
  /** z of the street face. */
  readonly front: number;
  /** The way the street face looks: +1 toward +z, -1 toward -z. */
  readonly face: 1 | -1;
  readonly depth: number;
  readonly storeys: number;
  readonly shop: boolean;
  readonly roof: 'flat' | 'tile';
  /** A row nobody comes near, seen over the rows in front: only what faces the street, and only in outline. */
  readonly far?: boolean;
  /** Varies colours and details. */
  readonly seed: number;
}

export interface StreetLook {
  readonly renders: readonly string[];
  readonly accents: readonly string[];
  readonly awnings: readonly string[];
  readonly storey: number;
  readonly shopHeight: number;
}

const WHITE = new Color('#e4e0d6');
const FRAME_DARK = new Color('#3a3d40');

type Key =
  | 'walls'
  | 'accents'
  | 'frames'
  | 'glass'
  | 'roomsLit'
  | 'roomsDark'
  | 'shops'
  | 'railings'
  | 'aircon'
  | 'awnings'
  | 'signs'
  | 'metal'
  | 'roof'
  | 'tiles';

type Batches = Record<Key, Batch>;

const KEYS: readonly Key[] = [
  'walls',
  'accents',
  'frames',
  'glass',
  'roomsLit',
  'roomsDark',
  'shops',
  'railings',
  'aircon',
  'awnings',
  'signs',
  'metal',
  'roof',
  'tiles',
];

function pick<T>(list: readonly T[], r: number, fallback: T): T {
  return list[Math.floor(r * list.length) % Math.max(1, list.length)] ?? fallback;
}

/** A pitched roof along x over a lot: two slopes and two gable ends. */
function gable(
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  y: number,
  rise: number,
): BufferGeometry {
  const zm = (z0 + z1) / 2;
  const top = y + rise;
  const p = [
    /* Slope toward z0. */
    [x0, y, z0],
    [x1, y, z0],
    [x1, top, zm],
    [x0, y, z0],
    [x1, top, zm],
    [x0, top, zm],
    /* Slope toward z1. */
    [x1, y, z1],
    [x0, y, z1],
    [x0, top, zm],
    [x1, y, z1],
    [x0, top, zm],
    [x1, top, zm],
    /* Gable ends. */
    [x0, y, z1],
    [x0, y, z0],
    [x0, top, zm],
    [x1, y, z0],
    [x1, y, z1],
    [x1, top, zm],
  ];
  /* Listed inside-out for reading; each triangle is flipped to face out. */
  const faces: number[][] = [];
  for (let t = 0; t < p.length; t += 3) {
    const [a, c, d] = [p[t], p[t + 2], p[t + 1]];
    if (a !== undefined && c !== undefined && d !== undefined) faces.push(a, c, d);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(faces.flat()), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(faces.length * 2), 2));
  g.computeVertexNormals();
  return g;
}

/** What a lot is built to: its bars and brackets, or its outline for a street away. */
type BlockDetail = 'full' | 'plain';

function addLot(b: Batches, lot: Lot, look: StreetLook, detail: BlockDetail): void {
  const { x0, x1, front, face, depth, storeys, seed } = lot;
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  const ground = lot.shop ? look.shopHeight : look.storey;
  const height = ground + (storeys - 1) * look.storey;
  const out = (d: number): number => front + face * d;
  const turn = face === 1 ? 0 : Math.PI;
  const render = new Color(pick(look.renders, hash2(seed, 1.1), '#d8cdb8'));
  const accent = new Color(pick(look.accents, hash2(seed, 2.2), '#9a8f80'));
  const plain = detail === 'plain';

  b.walls.box([cx, height / 2, out(-depth / 2)], [w - 0.05, height, depth], render);
  /* Pilasters at the party walls, and the cornice. */
  b.accents.box([x0 + 0.2, height / 2, out(0.08)], [0.4, height, 0.16], accent);
  b.accents.box([x1 - 0.2, height / 2, out(0.08)], [0.4, height, 0.16], accent);
  b.accents.box([cx, height + 0.2, out(0.12)], [w, 0.4, 0.3], accent);

  if (lot.shop) {
    const glassH = ground - 1.3;
    b.shops.quad([cx, 0.25 + glassH / 2, out(0.02)], w - 1.0, glassH, turn, [
      hash2(seed, 3.3) > 0.5 ? 0 : 0.5,
      0,
      hash2(seed, 3.3) > 0.5 ? 0.5 : 1,
      1,
    ]);
    b.glass.quad([cx, 0.25 + glassH / 2, out(0.04)], w - 1.0, glassH, turn);
    b.frames.box([cx, 0.2, out(0.06)], [w - 0.9, 0.4, 0.1], FRAME_DARK);
    b.frames.box([cx, 0.25 + glassH, out(0.06)], [w - 0.9, 0.1, 0.1], FRAME_DARK);
    for (let k = 1; !plain && k < Math.max(2, Math.round(w / 3)); k++) {
      const x = x0 + 0.5 + ((w - 1) * k) / Math.max(2, Math.round(w / 3));
      b.frames.box([x, 0.25 + glassH / 2, out(0.06)], [0.08, glassH, 0.08], FRAME_DARK);
    }
    /* Fascia with its sign, and an awning under it on most. */
    b.accents.box([cx, ground - 0.55, out(0.12)], [w - 0.5, 0.9, 0.24], accent);
    const row = Math.floor(hash2(seed, 4.4) * SIGN_ROWS);
    b.signs.quad([cx, ground - 0.55, out(0.25)], Math.min(w - 1.2, 7), 0.8, turn, [
      0,
      1 - (row + 1) / SIGN_ROWS,
      1,
      1 - row / SIGN_ROWS,
    ]);
    if (hash2(seed, 5.5) > 0.3) {
      const awning = new Color(pick(look.awnings, hash2(seed, 6.6), '#7a3b2e'));
      b.awnings.box([cx, ground - 1.35, out(0.8)], [w - 1.0, 0.06, 1.6], awning, 0, face * 0.32);
      b.awnings.box([cx, ground - 1.6, out(1.55)], [w - 1.0, 0.3, 0.04], awning);
    }
    /* A blade sign up the corner on a few. */
    if (hash2(seed, 7.7) > 0.62 && storeys > 2) {
      const bx = x1 - 0.7;
      const by = ground + 2.2;
      const r2 = Math.floor(hash2(seed, 8.8) * SIGN_ROWS);
      b.metal.box([bx, by, out(0.5)], [0.16, 4.2, 1.0], new Color('#2a2b2e'));
      const uv: [number, number, number, number] = [
        0,
        1 - (r2 + 1) / SIGN_ROWS,
        1,
        1 - r2 / SIGN_ROWS,
      ];
      /* The sign reads down the blade on both faces. */
      for (const side of [1, -1] as const) {
        const g = new Batch();
        g.quad([0, 0, 0], 4.0, 0.9, 0, uv);
        const built = g.build();
        if (built !== null) {
          built.rotateZ(Math.PI / 2);
          built.rotateY((side * Math.PI) / 2);
          built.translate(bx + side * 0.09, by, out(0.5));
          b.signs.add(built);
        }
      }
    }
  }

  /* The floors above: windows by bay, a balcony on some, a few air-conditioners. */
  const bays = Math.max(2, Math.round(w / 3.2));
  const bayW = w / bays;
  const balconies = hash2(seed, 9.9) > 0.55;
  for (let s = lot.shop ? 1 : 0; s < storeys; s++) {
    const floor = s === 0 ? 0 : ground + (s - 1) * look.storey;
    for (let k = 0; k < bays; k++) {
      const x = x0 + bayW * (k + 0.5);
      const key = seed * 97 + s * 13 + k;
      const tall = balconies && k % 2 === 0;
      const wh = tall ? 2.2 : 1.45;
      const y = floor + (tall ? 0.15 + wh / 2 : 0.95 + wh / 2);
      const ww = Math.min(bayW - 0.9, tall ? 1.8 : 1.5);
      const variant = Math.floor(hash2(key, 3.1) * 4);
      const lit = hash2(key, 7.7) > 0.6;
      (lit ? b.roomsLit : b.roomsDark).quad([x, y, out(plain ? 0.05 : 0.015)], ww, wh, turn, [
        variant / 4,
        0,
        (variant + 1) / 4,
        1,
      ]);
      if (lot.far !== true) b.glass.quad([x, y, out(plain ? 0.08 : 0.03)], ww, wh, turn);
      if (plain) {
        /* The frame is a border behind the room. */
        b.frames.quad([x, y, out(0.02)], ww + 0.18, wh + 0.18, turn, undefined, WHITE);
        if (tall && s > 0 && lot.far !== true) {
          b.accents.box([x, floor + 0.08, out(0.6)], [ww + 0.6, 0.16, 1.2], accent);
          b.railings.quad([x, floor + 0.65, out(1.18)], ww + 0.6, 1.0, turn, [
            0,
            0,
            (ww + 0.6) / 1.2,
            1,
          ]);
        }
        continue;
      }
      b.frames.box([x, y + wh / 2, out(0.05)], [ww + 0.1, 0.07, 0.08], WHITE);
      b.frames.box([x, y - wh / 2, out(0.05)], [ww + 0.1, 0.07, 0.08], WHITE);
      b.frames.box([x - ww / 2, y, out(0.05)], [0.07, wh, 0.08], WHITE);
      b.frames.box([x + ww / 2, y, out(0.05)], [0.07, wh, 0.08], WHITE);
      b.frames.box([x, y, out(0.05)], [0.05, wh, 0.06], WHITE);
      if (!tall) b.accents.box([x, y - wh / 2 - 0.06, out(0.1)], [ww + 0.3, 0.08, 0.2], accent);
      if (tall && s > 0) {
        b.accents.box([x, floor + 0.08, out(0.6)], [ww + 0.6, 0.16, 1.2], accent);
        b.railings.quad([x, floor + 0.65, out(1.18)], ww + 0.6, 1.0, turn, [
          0,
          0,
          (ww + 0.6) / 1.2,
          1,
        ]);
      }
      if (!tall && hash2(key, 2.7) > 0.72) {
        b.aircon.box([x + ww / 2 + 0.55, floor + 0.5, out(0.3)], [0.8, 0.55, 0.3]);
      }
    }
  }

  /* The back and the two ends: plainer windows, room and glass, a sill under each. */
  const back = out(-depth);
  const side = (
    at: (u: number, y: number, d: number) => [number, number, number],
    turn: number,
    length: number,
    key: number,
  ): void => {
    const n = Math.max(1, Math.round(length / 3.4));
    const step = length / n;
    for (let s = 0; s < storeys; s++) {
      const floor = s === 0 ? 0 : ground + (s - 1) * look.storey;
      const sill = floor + (s === 0 && lot.shop ? 1.6 : 0.95);
      for (let k = 0; k < n; k++) {
        const u = step * (k + 0.5);
        const id = key * 131 + s * 17 + k;
        if (hash2(id, 0.7) > 0.82) continue;
        const variant = Math.floor(hash2(id, 3.1) * 4);
        const lit = hash2(id, 7.7) > 0.6;
        (lit ? b.roomsLit : b.roomsDark).quad(
          at(u, sill + 0.7, plain ? 0.05 : 0.015),
          1.2,
          1.4,
          turn,
          [variant / 4, 0, (variant + 1) / 4, 1],
        );
        if (plain) continue;
        b.glass.quad(at(u, sill + 0.7, 0.03), 1.2, 1.4, turn);
        const p = at(u, sill - 0.04, 0.07);
        const along = Math.abs(Math.sin(turn)) < 0.5;
        b.accents.box(p, along ? [1.4, 0.08, 0.14] : [0.14, 0.08, 1.4], accent);
      }
    }
  };
  /* Nobody is ever behind a far row, so it has no back windows. */
  if (lot.far !== true)
    side((u, y, d) => [x0 + u, y, back - face * d], face === 1 ? Math.PI : 0, w, seed * 3 + 1);
  side((u, y, d) => [x0 - d, y, front - face * u], -Math.PI / 2, depth, seed * 3 + 2);
  side((u, y, d) => [x1 + d, y, front - face * u], Math.PI / 2, depth, seed * 3 + 3);

  /* The roof. */
  if (lot.roof === 'tile') {
    const z0 = Math.min(front, back) - 0.5;
    const z1 = Math.max(front, back) + 0.5;
    b.tiles.add(gable(x0 - 0.3, x1 + 0.3, z0, z1, height + 0.4, Math.min(3, depth * 0.3)));
  } else {
    b.roof.box([cx, height + 0.04, out(-depth / 2)], [w - 0.6, 0.08, depth - 0.6]);
    b.walls.box([cx, height + 0.5, out(-depth + 0.15)], [w, 1.0, 0.3], render);
    if (hash2(seed, 12.1) > 0.45) {
      b.walls.box([x0 + w * 0.3, height + 1.2, out(-depth * 0.6)], [2.6, 2.4, 2.8], render);
    }
    for (let v = 0; !plain && v < 2; v++) {
      b.metal.box(
        [x0 + w * (0.35 + v * 0.3), height + 0.4, out(-depth * 0.35)],
        [0.9, 0.7, 0.7],
        new Color('#a4a6a2'),
      );
    }
    if (hash2(seed, 13.3) > 0.6) {
      b.metal.box([x1 - 1.5, height + 3, out(-1.2)], [0.05, 6, 0.05], new Color('#4f5356'));
    }
  }
}

function materials(night: boolean): Record<Key, Material> {
  const rooms = interiorTexture();
  const room = (lit: boolean, strength: number): MeshStandardMaterial =>
    new MeshStandardMaterial({
      map: rooms,
      roughness: 0.9,
      emissive: new Color(lit ? '#ffd29a' : '#000000'),
      emissiveMap: rooms,
      emissiveIntensity: lit ? strength : 0,
    });
  const signs = signTexture();
  return {
    walls: surfaceMaterial('plaster', { vertexColors: true, scale: 1.2, macro: 0.25, ao: 0.4 }),
    accents: surfaceMaterial('concrete', { vertexColors: true, scale: 0.6, macro: 0.3 }),
    frames: new MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3 }),
    glass: new MeshStandardMaterial({
      color: '#4f6670',
      roughness: 0.03,
      metalness: 0.2,
      transparent: true,
      opacity: night ? 0.2 : 0.5,
      envMapIntensity: 1.4,
    }),
    roomsLit: room(night, 1.4),
    roomsDark: room(false, 0),
    shops: room(true, night ? 1.6 : 0.55),
    railings: new MeshStandardMaterial({
      map: railingTexture('#3d4043'),
      alphaTest: 0.4,
      side: DoubleSide,
      roughness: 0.45,
      metalness: 0.4,
    }),
    aircon: new MeshStandardMaterial({ map: airConTexture(), roughness: 0.6 }),
    awnings: new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
    signs: new MeshStandardMaterial({
      map: signs,
      emissive: new Color('#ffffff'),
      emissiveMap: signs,
      emissiveIntensity: night ? 0.8 : 0.25,
      roughness: 0.5,
      side: DoubleSide,
    }),
    metal: new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.5 }),
    roof: surfaceMaterial('concrete', { tint: '#7f7c76', scale: 0.8 }),
    tiles: surfaceMaterial('tiles', { tint: '#b4684e', scale: 0.35, macro: 0.5 }),
  };
}

export interface StreetBlocksProps {
  readonly lots: readonly Lot[];
  readonly look: StreetLook;
  readonly night: boolean;
}

/** Lots change level together by the tile their middle falls in, metres. */
const LOT_TILE_M = 24;

/** Every attribute the batches carry and no picture: what a tile shows of a part it lacks from afar. */
function nothing(): BufferGeometry {
  const g = new BufferGeometry();
  for (const [name, size] of [
    ['position', 3],
    ['normal', 3],
    ['uv', 2],
    ['color', 3],
  ] as const)
    g.setAttribute(name, new BufferAttribute(new Float32Array(size * 3), size));
  return g;
}

function builtFrom(
  lots: readonly Lot[],
  look: StreetLook,
  detail: BlockDetail,
): Record<Key, BufferGeometry | null> {
  const b = Object.fromEntries(KEYS.map((k) => [k, new Batch()])) as Batches;
  for (const lot of lots) addLot(b, lot, look, detail);
  return Object.fromEntries(KEYS.map((k) => [k, b[k].build()])) as Record<
    Key,
    BufferGeometry | null
  >;
}

/** Every part of a street in tiles, each as built and plain (`stationQuarter/quarterCost.test.ts` counts them). */
export function streetTiles(
  lots: readonly Lot[],
  look: StreetLook,
): ReadonlyMap<string, readonly LevelTile[]> {
  const squares = new Map<string, Lot[]>();
  for (const lot of lots) {
    const at = `${String(Math.floor((lot.x0 + lot.x1) / 2 / LOT_TILE_M))}:${String(lot.front)}`;
    squares.set(at, [...(squares.get(at) ?? []), lot]);
  }
  const out = new Map<Key, LevelTile[]>(KEYS.map((k) => [k, []]));
  for (const square of squares.values()) {
    const plain = builtFrom(square, look, 'plain');
    const distant = square.every((lot) => lot.far === true);
    const full = distant ? plain : builtFrom(square, look, 'full');
    for (const key of KEYS) {
      const near = full[key];
      if (near === null) continue;
      out.get(key)?.push({ near, far: plain[key] ?? nothing() });
    }
  }
  return out;
}

export function StreetBlocks({ lots, look, night }: StreetBlocksProps): React.JSX.Element {
  const built = useMemo(() => streetTiles(lots, look), [lots, look]);
  const m = useMemo(() => materials(night), [night]);
  useEffect(
    () => () => {
      for (const tiles of built.values())
        for (const { near, far } of tiles) {
          near.dispose();
          far.dispose();
        }
    },
    [built],
  );
  useEffect(
    () => () => {
      for (const mat of Object.values(m)) mat.dispose();
    },
    [m],
  );
  const solid = new Set<Key>(['walls', 'accents', 'metal', 'awnings', 'tiles']);
  return (
    <group name="street-blocks">
      {KEYS.map((key) => {
        const tiles = built.get(key) ?? [];
        return tiles.length === 0 ? null : (
          <LevelTileBatch
            key={key}
            tiles={tiles}
            material={m[key]}
            castShadow={solid.has(key)}
            receiveShadow
          />
        );
      })}
    </group>
  );
}
