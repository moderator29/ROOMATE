/**
 * Kestrel Rise's viaduct and the station on it (ref 13): a concrete deck on
 * paired piers, with parapets, two tracks on ballast and sleepers, and the
 * island platform between them. The platform has a coping edge, a yellow
 * tactile strip and a white line, half-height edge screens with a red band
 * that stop at the doors, a steel canopy on a row of columns with cross
 * beams, purlins and strip lights, drinks machines, benches, bins, hanging
 * departure boards and the station's name boards. Masts carry the overhead
 * wire over both tracks.
 *
 * Merged per material (`../districts/batch.ts`).
 */

import { useEffect, useMemo } from 'react';
import {
  Color,
  CylinderGeometry,
  MeshStandardMaterial,
  type BufferGeometry,
  type Material,
} from 'three';
import { REST, STATION_QUARTER } from '@roomate/content';
import { Batch } from '../districts/batch.ts';
import { hash2 } from '../districts/noise.ts';
import { boardTexture, nameBoardTexture, vendingTexture } from '../districts/facadeTextures.ts';
import { surfaceMaterial } from '../districts/surfaceMaterial.ts';
import { wire } from '../districts/utility.ts';
import { STOP_X } from '../rail/Platforms.tsx';
import { carCentres } from '../rail/Train.tsx';

const Q = STATION_QUARTER;
const R = Q.railTop;
/** The platform surface. */
export const PLATFORM_TOP = R + Q.platformHeight;
const DECK_TOP = R - 0.45;
const NAME = 'Kestrel Rise';
const LINE_BAND = '#5f8a4c';

type Key =
  | 'deck'
  | 'ballast'
  | 'sleepers'
  | 'rails'
  | 'platform'
  | 'paving'
  | 'tactile'
  | 'paint'
  | 'screens'
  | 'red'
  | 'steel'
  | 'roofSheet'
  | 'lights'
  | 'vending'
  | 'vendingFront'
  | 'timber'
  | 'boards'
  | 'names'
  | 'wires';

const KEYS: readonly Key[] = [
  'deck',
  'ballast',
  'sleepers',
  'rails',
  'platform',
  'paving',
  'tactile',
  'paint',
  'screens',
  'red',
  'steel',
  'roofSheet',
  'lights',
  'vending',
  'vendingFront',
  'timber',
  'boards',
  'names',
  'wires',
];

type Batches = Record<Key, Batch>;

/** Door centres along one edge, for the stopped train on that side. */
function doorXs(heading: 1 | -1): number[] {
  return carCentres(heading * STOP_X, heading, 4).flatMap((cx) =>
    [-6.2, 0, 6.2].map((dx) => cx + dx),
  );
}

function viaduct(b: Batches): void {
  const len = Q.viaductTo - Q.viaductFrom;
  const mid = (Q.viaductTo + Q.viaductFrom) / 2;
  b.deck.box([mid, DECK_TOP - Q.deckDepth / 2, 0], [len, Q.deckDepth, Q.viaductHalf * 2]);
  /* Parapets, with a cap. */
  for (const s of [-1, 1] as const) {
    b.deck.box([mid, DECK_TOP + 0.55, s * (Q.viaductHalf - 0.15)], [len, 1.1, 0.3]);
    b.paint.box(
      [mid, DECK_TOP + 1.12, s * (Q.viaductHalf - 0.15)],
      [len, 0.05, 0.36],
      new Color('#c9c5bc'),
    );
  }
  /* Piers in pairs, a cross-head on each, clear of the cross street. */
  for (let x = Q.viaductFrom + 9; x < Q.viaductTo; x += Q.pierEvery) {
    if (Math.abs(x - Q.crossStreetX) < Q.crossStreetHalf + 1.5) continue;
    for (const s of [-1, 1] as const) {
      b.deck.box([x, (DECK_TOP - Q.deckDepth) / 2, s * 4.2], [1.3, DECK_TOP - Q.deckDepth, 1.6]);
    }
    b.deck.box([x, DECK_TOP - Q.deckDepth - 0.5, 0], [1.6, 1.0, Q.viaductHalf * 2 - 1]);
  }
  /* Over the cross street, a deeper girder each side. */
  for (const s of [-1, 1] as const) {
    b.deck.box(
      [Q.crossStreetX, DECK_TOP - Q.deckDepth - 0.4, s * (Q.viaductHalf - 0.6)],
      [Q.crossStreetHalf * 2 + 4, 0.8, 1.0],
    );
  }
  /* Ballast, sleepers and rails for both tracks. */
  for (const s of [-1, 1] as const) {
    const z = s * Q.trackZ;
    b.ballast.box([mid, DECK_TOP + 0.12, z], [len, 0.24, 3.4]);
    /* Bedded in the ballast: no underside, and none past where the rails close up in the haze. */
    for (let x = -Q.sleepersTo; x < Q.sleepersTo; x += 0.65) {
      b.sleepers.sides([x, R - 0.24, z], [0.26, 0.16, 2.5], ['+y', '+x', '-x']);
    }
    for (const r of [-0.72, 0.72]) {
      b.rails.box([mid, R - 0.08, z + r], [len, 0.15, 0.07]);
    }
  }
}

function platform(b: Batches): void {
  const len = Q.to - Q.from;
  const mid = (Q.to + Q.from) / 2;
  const h = Q.islandHalf;
  b.platform.box([mid, (DECK_TOP + PLATFORM_TOP) / 2, 0], [len, PLATFORM_TOP - DECK_TOP, h * 2]);
  b.paving.box([mid, PLATFORM_TOP + 0.01, 0], [len - 0.2, 0.02, h * 2 - 1.1]);
  for (const s of [-1, 1] as const) {
    /* Coping, the tactile strip and the line. */
    b.paint.box(
      [mid, PLATFORM_TOP + 0.015, s * (h - 0.28)],
      [len, 0.03, 0.56],
      new Color('#d8d5cc'),
    );
    b.tactile.box([mid, PLATFORM_TOP + 0.03, s * (h - 1.0)], [len - 1, 0.03, 0.4]);
    b.paint.box(
      [mid, PLATFORM_TOP + 0.022, s * (h - 1.45)],
      [len - 1, 0.02, 0.08],
      new Color('#f1efe8'),
    );
    /* Half-height screens at the edge, with gaps at the doors. */
    const heading: 1 | -1 = s === 1 ? 1 : -1;
    const doors = doorXs(heading);
    const screenZ = s * (h - 0.42);
    for (let x = Q.from + 1.2; x < Q.to - 1.2; x += 2.0) {
      if (doors.some((d) => Math.abs(d - x) < 1.6)) continue;
      b.screens.box([x, PLATFORM_TOP + 0.62, screenZ], [1.9, 1.24, 0.32], new Color('#ece9df'));
      b.red.box([x, PLATFORM_TOP + 0.95, screenZ + s * 0.165], [1.9, 0.14, 0.02]);
      b.steel.box([x, PLATFORM_TOP + 1.25, screenZ], [1.92, 0.04, 0.36], new Color('#9ea2a4'));
    }
  }
}

function canopy(b: Batches): void {
  const C = Q.canopy;
  const len = C.to - C.from;
  const mid = (C.to + C.from) / 2;
  const top = PLATFORM_TOP + C.height;
  const steel = new Color('#3b3e42');
  for (let x = C.from; x <= C.to + 0.01; x += C.bay) {
    b.steel.box([x, (PLATFORM_TOP + top) / 2, 0], [0.32, C.height, 0.32], steel);
    b.steel.box([x, PLATFORM_TOP + 0.5, 0], [0.5, 1.0, 0.5], new Color('#8e9194'));
    /* The cross beam, deep at the column and shallow at the tips, with braces. */
    b.steel.box([x, top + 0.15, 0], [0.22, 0.42, C.half * 2], steel);
    for (const s of [-1, 1] as const) {
      b.steel.box([x, top - 0.6, s * 0.9], [0.1, 0.1, 2.4], steel, 0, s * 0.55);
    }
  }
  /* The spine, the purlins and the roof sheet over them. */
  b.steel.box([mid, top - 0.05, 0], [len, 0.5, 0.26], steel);
  for (const z of [-4.1, -2.6, -1.2, 1.2, 2.6, 4.1]) {
    b.steel.box([mid, top + 0.42, z], [len, 0.14, 0.1], steel);
  }
  b.roofSheet.box([mid, top + 0.55, 0], [len + 1, 0.06, C.half * 2 + 0.6]);
  for (const s of [-1, 1] as const) {
    b.paint.box([mid, top + 0.45, s * (C.half + 0.3)], [len + 1, 0.4, 0.06], new Color('#d9d6cd'));
  }
  /* Strip lights in two rows under the purlins. */
  for (let x = C.from + 1; x < C.to - 1; x += 3.2) {
    for (const z of [-1.9, 1.9]) {
      b.lights.box([x, top + 0.3, z], [1.5, 0.06, 0.16]);
      b.steel.box([x, top + 0.36, z], [1.6, 0.04, 0.2], new Color('#b9bcbe'));
    }
  }
  /* Departure boards and name boards hanging from the beams. */
  for (const x of [C.from + C.bay * 2.5, C.to - C.bay * 2.5]) {
    for (const s of [-1, 1] as const) {
      const z = s * 1.6;
      b.steel.box([x, top - 0.25, z], [0.04, 0.5, 0.04], steel);
      b.steel.box([x, top - 0.85, z], [0.2, 0.7, 2.8], new Color('#1b1c1f'));
      for (const f of [-1, 1] as const) {
        b.boards.quad([x + f * 0.11, top - 0.85, z], 2.6, 0.6, (f * Math.PI) / 2);
      }
    }
  }
  for (const x of [C.from + 2, C.to - 2, -C.bay * 0.5]) {
    for (const s of [-1, 1] as const) {
      const z = s * 2.6;
      b.steel.box([x, top - 0.3, z - 1.4], [0.04, 0.6, 0.04], steel);
      b.steel.box([x, top - 0.3, z + 1.4], [0.04, 0.6, 0.04], steel);
      b.steel.box([x, top - 1.15, z], [0.05, 1.2, 3.7], new Color('#d9d6cd'));
      for (const f of [-1, 1] as const) {
        b.names.quad([x + f * 0.03, top - 1.15, z], 3.6, 1.12, (f * Math.PI) / 2);
      }
    }
  }
}

function furniture(b: Batches): void {
  /* Drinks machines in pairs, facing across the platform. */
  for (const [x, s] of [
    [-38, -1],
    [-35.8, -1],
    [6, 1],
    [8.2, 1],
    [30, -1],
  ] as const) {
    const z = s * -1.3;
    b.vending.box(
      [x, PLATFORM_TOP + 0.92, z],
      [1.05, 1.84, 0.8],
      new Color(hash2(x, 1) > 0.5 ? '#e4e3dd' : '#2f5f8f'),
    );
    b.vendingFront.quad([x, PLATFORM_TOP + 1.05, z + s * 0.41], 0.9, 1.6, s === 1 ? 0 : Math.PI);
  }
  /* Bins along the centreline. */
  for (const x of [-40.2, 10.4, 32.2, -12, 20]) {
    b.vending.box([x, PLATFORM_TOP + 0.5, 1.2], [0.9, 1.0, 0.55], new Color('#3c3f44'));
    b.paint.box([x, PLATFORM_TOP + 1.01, 1.2], [0.92, 0.03, 0.57], new Color('#8b8f93'));
  }
  /* Benches between the columns, back to back along the centreline. */
  const seat = REST.seat.cut.cushionM;
  for (let x = Q.canopy.from + 4; x < Q.canopy.to; x += Q.canopy.bay * 2) {
    for (const s of [-1, 1] as const) {
      const z = s * 0.75;
      for (let slat = 0; slat < 3; slat++) {
        b.timber.box([x, PLATFORM_TOP + seat - 0.025, z + s * slat * 0.13], [2.4, 0.05, 0.11]);
      }
      b.timber.box([x, PLATFORM_TOP + seat + 0.27, z - s * 0.05], [2.4, 0.3, 0.05]);
      for (const dx of [-1, 1]) {
        b.steel.box(
          [x + dx, PLATFORM_TOP + (seat - 0.05) / 2, z + s * 0.12],
          [0.06, seat - 0.05, 0.4],
          new Color('#585c60'),
        );
      }
    }
  }
}

function overhead(b: Batches): void {
  const top = R + 7.2;
  const contactY = R + Q.contactHeight;
  const masts: number[] = [];
  for (let x = Q.viaductFrom + 6; x < Q.viaductTo; x += Q.mastEvery) masts.push(x);
  for (const x of masts) {
    for (const s of [-1, 1] as const) {
      b.steel.box(
        [x, (DECK_TOP + top) / 2, s * Q.mastZ],
        [0.3, top - DECK_TOP, 0.3],
        new Color('#6f7376'),
      );
    }
    b.steel.box([x, top - 0.2, 0], [0.25, 0.4, Q.mastZ * 2 + 0.4], new Color('#6f7376'));
    b.steel.box([x, top - 0.75, 0], [0.12, 0.12, Q.mastZ * 2], new Color('#6f7376'));
    for (const s of [-1, 1] as const) {
      b.steel.box(
        [x, (top - 0.8 + contactY) / 2, s * Q.trackZ],
        [0.05, top - 0.8 - contactY, 0.05],
        new Color('#5b5e61'),
      );
      b.steel.add(
        new CylinderGeometry(0.06, 0.08, 0.4, 8).translate(x, top - 0.6, s * Q.trackZ),
        new Color('#8b6a4b'),
      );
    }
  }
  for (let i = 0; i + 1 < masts.length; i++) {
    const a = masts[i];
    const e = masts[i + 1];
    if (a === undefined || e === undefined) continue;
    for (const s of [-1, 1] as const) {
      const z = s * Q.trackZ;
      wire(b.wires, [a, contactY, z], [e, contactY, z], 0.04, 0.012);
      wire(b.wires, [a, top - 0.8, z], [e, top - 0.8, z], 0.9, 0.012);
      /* Feeders along the mast tops. */
      wire(b.wires, [a, top + 0.1, s * Q.mastZ], [e, top + 0.1, s * Q.mastZ], 0.7, 0.02);
    }
  }
}

/** The line on its viaduct, by material. */
export function viaductParts(): [Key, BufferGeometry | null][] {
  const b = Object.fromEntries(KEYS.map((k) => [k, new Batch()])) as Batches;
  viaduct(b);
  platform(b);
  canopy(b);
  furniture(b);
  overhead(b);
  return KEYS.map((k) => [k, b[k].build()]);
}

function materials(night: boolean): Record<Key, Material> {
  const vend = vendingTexture();
  const boards = boardTexture();
  const names = nameBoardTexture(NAME, LINE_BAND);
  return {
    deck: surfaceMaterial('concrete', { tint: '#cfc9be', scale: 0.8, macro: 0.5 }),
    ballast: surfaceMaterial('asphalt', { tint: '#9b8f80', scale: 0.25, normalScale: 2 }),
    sleepers: surfaceMaterial('concrete', { tint: '#b7b2a8', scale: 0.4 }),
    rails: new MeshStandardMaterial({ color: '#6d6660', roughness: 0.35, metalness: 0.8 }),
    platform: surfaceMaterial('concrete', { tint: '#c4beb2', scale: 0.8 }),
    paving: surfaceMaterial('tiles', { tint: '#b9b4aa', scale: 0.7, macro: 0.35 }),
    tactile: surfaceMaterial('tiles', {
      tint: '#e3b23a',
      scale: 0.25,
      normalScale: 2.2,
      macro: 0.2,
    }),
    paint: new MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }),
    screens: new MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.2 }),
    red: new MeshStandardMaterial({ color: '#b3362e', roughness: 0.5 }),
    steel: new MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.6 }),
    roofSheet: surfaceMaterial('concrete', { tint: '#6a6c6e', scale: 0.5, metalness: 0.3 }),
    lights: new MeshStandardMaterial({
      color: '#f4f6f2',
      emissive: new Color('#f2f6ff'),
      emissiveIntensity: night ? 2.4 : 1.2,
    }),
    vending: new MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.3 }),
    vendingFront: new MeshStandardMaterial({
      map: vend,
      emissive: new Color('#ffffff'),
      emissiveMap: vend,
      emissiveIntensity: night ? 1.0 : 0.45,
      roughness: 0.2,
    }),
    timber: surfaceMaterial('deck', { tint: '#c99a6a', scale: 0.4 }),
    boards: new MeshStandardMaterial({
      map: boards,
      emissive: new Color('#ffffff'),
      emissiveMap: boards,
      emissiveIntensity: 1.2,
      roughness: 0.4,
    }),
    names: new MeshStandardMaterial({
      map: names,
      emissive: new Color('#ffffff'),
      emissiveMap: names,
      emissiveIntensity: night ? 0.9 : 0.15,
      roughness: 0.5,
    }),
    wires: new MeshStandardMaterial({ color: '#2a2b2c', roughness: 0.6, metalness: 0.4 }),
  };
}

export function Viaduct({ night }: { readonly night: boolean }): React.JSX.Element {
  const built = useMemo(viaductParts, []);
  const m = useMemo(() => materials(night), [night]);
  useEffect(
    () => () => {
      for (const [, g] of built) g?.dispose();
    },
    [built],
  );
  useEffect(
    () => () => {
      for (const mat of Object.values(m)) mat.dispose();
    },
    [m],
  );
  const casts = new Set<Key>(['deck', 'platform', 'steel', 'roofSheet', 'screens', 'vending']);
  return (
    <group name="kestrel-viaduct">
      {built.map(([key, g]) =>
        g === null ? null : (
          <mesh
            key={key}
            geometry={g}
            material={m[key]}
            castShadow={casts.has(key)}
            receiveShadow
          />
        ),
      )}
    </group>
  );
}
