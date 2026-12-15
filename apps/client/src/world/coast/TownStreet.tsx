/**
 * The seafront street around the line (refs 02 and 16): the timber rail
 * fence either side of the track, the town's concrete utility poles with
 * their crossarms, insulators and transformers, and the sagging web of
 * wires between them and down to the houses; lane arrows and a zebra
 * crossing on the coast road; round road signs without words, a convex
 * traffic mirror on an orange post, a vending machine and bins by the halt.
 *
 * Every piece is merged per material (`../districts/batch.ts`), wires
 * included, so the whole street is a handful of draw calls.
 */

import { useEffect, useMemo } from 'react';
import {
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  MeshStandardMaterial,
  Shape,
  ShapeGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
} from 'three';
import { COAST_LAYOUT, COAST_TOWN_STREET } from '@roomate/content';
import { Batch } from '../districts/batch.ts';
import { hash2 } from '../districts/noise.ts';
import { surfaceMaterial } from '../districts/surfaceMaterial.ts';
import { mastXs } from './Overhead.tsx';

const L = COAST_LAYOUT;
const S = COAST_TOWN_STREET;
const C = L.crossing;
const CROSS_W = C.centreX - C.roadWidth / 2 - 1.2;
const CROSS_E = C.centreX + C.roadWidth / 2 + 1.2;

interface Batches {
  readonly timber: Batch;
  readonly poles: Batch;
  readonly steel: Batch;
  readonly wires: Batch;
  readonly paint: Batch;
  readonly insulators: Batch;
  readonly orange: Batch;
  readonly mirror: Batch;
  readonly signBlue: Batch;
  readonly signRed: Batch;
  readonly signWhite: Batch;
  readonly vending: Batch;
  readonly vendingLit: Batch;
  readonly hazard: Batch;
}

/** A wire hanging between two points as a catenary-like parabola of short rods. */
function wire(
  b: Batch,
  a: readonly [number, number, number],
  z: readonly [number, number, number],
  sag: number,
  thickness = 0.022,
): void {
  const steps = 10;
  const p = new Vector3();
  const q = new Vector3();
  const dir = new Vector3();
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps;
    const t1 = (i + 1) / steps;
    p.set(
      a[0] + (z[0] - a[0]) * t0,
      a[1] + (z[1] - a[1]) * t0 - sag * 4 * t0 * (1 - t0),
      a[2] + (z[2] - a[2]) * t0,
    );
    q.set(
      a[0] + (z[0] - a[0]) * t1,
      a[1] + (z[1] - a[1]) * t1 - sag * 4 * t1 * (1 - t1),
      a[2] + (z[2] - a[2]) * t1,
    );
    dir.subVectors(q, p);
    const length = dir.length();
    const mid = p.clone().add(q).multiplyScalar(0.5);
    /* A rod along y, laid along z, then pointed along the span. */
    const rod = new CylinderGeometry(thickness, thickness, length, 4, 1, true);
    rod.rotateX(Math.PI / 2);
    rod.lookAt(dir);
    rod.translate(mid.x, mid.y, mid.z);
    b.add(rod);
  }
}

function inRun(x: number, platform: boolean): boolean {
  if (x > CROSS_W && x < CROSS_E) return false;
  if (platform && x > L.platform.fromX - 2 && x < L.platform.toX + 6) return false;
  return true;
}

/** Timber rail fence: square posts and three rails, broken at the crossing (and the halt, landward). */
function fence(b: Batches, z: number, landward: boolean): void {
  const h = S.fence.height;
  const runs: [number, number][] = [];
  let start: number | null = null;
  for (let x = L.trackFrom; x <= L.trackTo; x += S.fence.postEvery) {
    const ok = inRun(x, landward);
    if (ok && start === null) start = x;
    if ((!ok || x + S.fence.postEvery > L.trackTo) && start !== null) {
      runs.push([start, ok ? x : x - S.fence.postEvery]);
      start = null;
    }
  }
  for (const [a, e] of runs) {
    for (let x = a; x <= e + 0.01; x += S.fence.postEvery) {
      b.timber.box([x, h / 2 + 0.05, z], [0.13, h + 0.1, 0.13]);
      b.timber.box([x, h + 0.11, z], [0.17, 0.04, 0.17]);
    }
    for (let r = 0; r < S.fence.rails; r++) {
      const y = 0.3 + (r * (h - 0.35)) / (S.fence.rails - 1);
      b.timber.box([(a + e) / 2, y, z + (landward ? -0.08 : 0.08)], [e - a, 0.1, 0.06]);
    }
  }
}

interface PoleTop {
  readonly arms: [number, number, number][];
  readonly low: [number, number, number][];
}

/** A tapered concrete pole with two crossarms, insulators, and sometimes a transformer. */
function pole(b: Batches, x: number, z: number, height: number, key: number): PoleTop {
  b.poles.add(new CylinderGeometry(0.13, 0.2, height, 12).translate(x, height / 2, z));
  b.steel.add(new CylinderGeometry(0.2, 0.2, 0.25, 12).translate(x, 2.2, z));
  const arms: [number, number, number][] = [];
  for (const [y, w] of [
    [height - 0.35, 2.2],
    [height - 1.1, 1.8],
  ] as const) {
    b.steel.box([x, y, z], [0.09, 0.09, w]);
    for (const dz of [-w / 2 + 0.12, 0, w / 2 - 0.12]) {
      b.insulators.add(new CylinderGeometry(0.05, 0.07, 0.18, 8).translate(x, y + 0.13, z + dz));
      arms.push([x, y + 0.22, z + dz]);
    }
  }
  if (hash2(key, 2.2) > 0.55) {
    b.steel.add(new CylinderGeometry(0.32, 0.32, 0.95, 14).translate(x + 0.42, height - 2.6, z));
    b.steel.box([x + 0.22, height - 2.6, z], [0.28, 0.1, 0.1]);
  }
  /* The telecom cable lower down, and the steps. */
  const low: [number, number, number][] = [[x, height - 3.6, z + 0.16]];
  b.steel.box([x, height - 3.6, z + 0.12], [0.08, 0.14, 0.14]);
  for (let y = 2.6; y < height - 2; y += 0.45) {
    b.steel.box([x, y, z], [0.03, 0.03, 0.42]);
  }
  if (hash2(key, 5.5) > 0.7) {
    /* A yellow and black guard sleeve at the foot, as by a crossing. */
    b.hazard.add(new CylinderGeometry(0.23, 0.23, 1.6, 14, 1, true).translate(x, 0.85, z));
  }
  return { arms, low };
}

function arrow(b: Batch, x: number, z: number, dir: 1 | -1): void {
  const s = new Shape();
  s.moveTo(-2.2, -0.09);
  s.lineTo(0.9, -0.09);
  s.lineTo(0.9, -0.42);
  s.lineTo(2.2, 0);
  s.lineTo(0.9, 0.42);
  s.lineTo(0.9, 0.09);
  s.lineTo(-2.2, 0.09);
  s.lineTo(-2.2, -0.09);
  const g = new ShapeGeometry(s);
  g.rotateX(-Math.PI / 2);
  if (dir === -1) g.rotateY(Math.PI);
  g.translate(x, 0.012, z);
  b.add(g);
}

function roundSign(b: Batches, x: number, z: number, y: number, kind: 'blue' | 'red'): void {
  b.steel.add(new CylinderGeometry(0.04, 0.04, y, 8).translate(x, y / 2, z));
  const disc = new CircleGeometry(0.32, 24);
  disc.rotateY(Math.PI / 2);
  disc.translate(x + 0.04, y + 0.05, z);
  (kind === 'blue' ? b.signBlue : b.signRed).add(disc);
  const back = new CircleGeometry(0.33, 24);
  back.rotateY(-Math.PI / 2);
  back.translate(x + 0.02, y + 0.05, z);
  b.steel.add(back);
  /* Wordless: a white bar or arrow on the disc. */
  if (kind === 'blue') b.signWhite.box([x + 0.06, y + 0.05, z], [0.01, 0.07, 0.34]);
  else b.signWhite.box([x + 0.06, y + 0.05, z], [0.01, 0.07, 0.42], undefined, 0, Math.PI / 4);
}

function build(): Record<keyof Batches, BufferGeometry | null> {
  const b: Batches = {
    timber: new Batch(),
    poles: new Batch(),
    steel: new Batch(),
    wires: new Batch(),
    paint: new Batch(),
    insulators: new Batch(),
    orange: new Batch(),
    mirror: new Batch(),
    signBlue: new Batch(),
    signRed: new Batch(),
    signWhite: new Batch(),
    vending: new Batch(),
    vendingLit: new Batch(),
    hazard: new Batch(),
  };
  fence(b, S.fence.seaZ, false);
  fence(b, S.fence.landZ, true);

  /* The road-side poles, and the wires strung between them. */
  const masts = new Set(mastXs().map((x) => Math.round(x)));
  let prev: PoleTop | null = null;
  let k = 0;
  for (let x = L.trackFrom + 6; x < L.trackTo; x += S.poles.every) {
    if (x > CROSS_W - 2 && x < CROSS_E + 2) continue;
    const px = masts.has(Math.round(x)) ? x + 3 : x;
    const top = pole(b, px, S.poles.z, S.poles.height + hash2(k, 1) * 0.8, k);
    if (prev !== null) {
      top.arms.forEach((p, i) => {
        const from = prev?.arms[i];
        if (from !== undefined) wire(b.wires, from, p, 0.45 + (i % 3) * 0.08);
      });
      top.low.forEach((p, i) => {
        const from = prev?.low[i];
        if (from !== undefined) wire(b.wires, from, p, 0.6, 0.035);
      });
    }
    prev = top;
    k++;
  }
  /* Land-side poles behind the platform fence, with service drops to the blocks. */
  prev = null;
  for (let x = L.trackFrom + 15; x < L.trackTo; x += S.landPoles.every) {
    if (x > CROSS_W - 4 && x < CROSS_E + 4) {
      prev = null;
      continue;
    }
    const top = pole(b, x, S.landPoles.z, S.landPoles.height, k + 100);
    if (prev !== null) {
      top.arms.slice(0, 3).forEach((p, i) => {
        const from = prev?.arms[i];
        if (from !== undefined) wire(b.wires, from, p, 0.5);
      });
      top.low.forEach((p, i) => {
        const from = prev?.low[i];
        if (from !== undefined) wire(b.wires, from, p, 0.7, 0.035);
      });
    }
    const drop = top.arms[0];
    if (drop !== undefined) {
      wire(b.wires, drop, [x + 4, 7.4, 15.2], 0.35, 0.015);
      wire(b.wires, drop, [x - 5, 6.6, 15.2], 0.35, 0.015);
    }
    /* Across the line to the road-side poles: the wires that make the web. */
    if (hash2(k, 8) > 0.4) {
      const far = top.arms[3];
      if (far !== undefined) wire(b.wires, far, [x + 9, S.poles.height - 1.0, S.poles.z], 0.4, 0.015);
    }
    prev = top;
    k++;
  }

  /* Lane arrows and a zebra crossing on the coast road. */
  const lane = (L.coastRoad.seaKerbZ + L.coastRoad.landKerbZ) / 2;
  for (let x = L.trackFrom + 30; x < L.trackTo - 20; x += 46) {
    if (x > CROSS_W - 20 && x < CROSS_E + 20) continue;
    arrow(b.paint, x, lane + 2.3, 1);
    arrow(b.paint, x + 18, lane - 2.3, -1);
  }
  const zebraX = -46;
  for (let z = L.coastRoad.landKerbZ - 0.9; z > L.coastRoad.seaKerbZ + 0.5; z -= 0.9) {
    b.paint.box([zebraX, 0.012, z], [3.2, 0.01, 0.45]);
  }
  b.paint.box([zebraX + 2.6, 0.012, lane + 2.3], [0.4, 0.01, 4.4]);
  b.paint.box([zebraX - 2.6, 0.012, lane - 2.3], [0.4, 0.01, 4.4]);

  /* Signs: wordless discs by the crossing and the halt. */
  roundSign(b, CROSS_W - 1.5, L.coastRoad.landKerbZ + 0.6, 2.3, 'blue');
  roundSign(b, CROSS_E + 3.5, L.coastRoad.seaKerbZ - 0.5, 2.3, 'red');
  roundSign(b, -60, L.coastRoad.landKerbZ + 0.6, 2.3, 'red');
  roundSign(b, 90, L.coastRoad.seaKerbZ - 0.5, 2.3, 'blue');

  /* A convex mirror on an orange post where the beach road meets the line. */
  const mx = CROSS_E + 1.2;
  const mz = 6.8;
  b.orange.add(new CylinderGeometry(0.05, 0.05, 2.9, 10).translate(mx, 1.45, mz));
  b.orange.add(
    new CylinderGeometry(0.42, 0.42, 0.08, 24).rotateZ(Math.PI / 2).rotateY(0.5).translate(mx, 2.75, mz - 0.1),
  );
  b.mirror.add(
    new CircleGeometry(0.37, 24).rotateY(-Math.PI / 2 + 0.5).translate(mx - 0.05, 2.75, mz - 0.13),
  );

  /* A drinks machine and two bins at the foot of the halt's ramp. */
  const vx = L.platform.toX + 8;
  const vz = 8.6;
  b.vending.box([vx, 0.92, vz], [1.0, 1.84, 0.75], new Color('#e9e9e4'));
  b.vendingLit.box([vx - 0.08, 1.18, vz - 0.38], [0.74, 0.9, 0.02]);
  b.vending.box([vx, 0.4, vz - 0.39], [0.84, 0.22, 0.04], new Color('#3d3f42'));
  b.vending.box([vx + 1.2, 0.92, vz], [1.0, 1.84, 0.75], new Color('#3e6f9b'));
  b.vendingLit.box([vx + 1.12, 1.18, vz - 0.38], [0.74, 0.9, 0.02]);
  for (const dx of [2.3, 2.9]) {
    b.steel.add(new CylinderGeometry(0.24, 0.22, 0.9, 14).translate(vx + dx, 0.45, vz));
  }

  return Object.fromEntries(Object.entries(b).map(([k2, v]) => [k2, (v as Batch).build()])) as Record<
    keyof Batches,
    BufferGeometry | null
  >;
}

function materials(night: boolean): Record<keyof Batches, Material> {
  return {
    timber: surfaceMaterial('deck', { tint: '#e8decb', scale: 0.5, macro: 0.8 }),
    poles: surfaceMaterial('concrete', { tint: '#c8b396', scale: 0.4 }),
    steel: new MeshStandardMaterial({ color: '#6b6e70', roughness: 0.5, metalness: 0.6 }),
    wires: new MeshStandardMaterial({ color: '#1d1c1b', roughness: 0.6, metalness: 0.3 }),
    paint: new MeshStandardMaterial({
      color: '#ecebe6',
      roughness: 0.75,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
    insulators: new MeshStandardMaterial({ color: '#d7d3c7', roughness: 0.25 }),
    orange: new MeshStandardMaterial({ color: '#e0662a', roughness: 0.45 }),
    mirror: new MeshStandardMaterial({ color: '#ffffff', roughness: 0.02, metalness: 1 }),
    signBlue: new MeshStandardMaterial({ color: '#1f5fae', roughness: 0.4, side: DoubleSide }),
    signRed: new MeshStandardMaterial({ color: '#c8262a', roughness: 0.4, side: DoubleSide }),
    signWhite: new MeshStandardMaterial({ color: '#f3f3f0', roughness: 0.4 }),
    vending: new MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.2 }),
    vendingLit: new MeshStandardMaterial({
      color: '#f4f8ff',
      emissive: new Color('#eef6ff'),
      emissiveIntensity: night ? 1.6 : 0.6,
    }),
    hazard: new MeshStandardMaterial({ color: '#e3b324', roughness: 0.55 }),
  };
}

export function TownStreet({ night }: { readonly night: boolean }): React.JSX.Element {
  const geometries = useMemo(build, []);
  const m = useMemo(() => materials(night), [night]);
  useEffect(
    () => () => {
      for (const g of Object.values(geometries)) g?.dispose();
    },
    [geometries],
  );
  useEffect(
    () => () => {
      for (const mat of Object.values(m)) mat.dispose();
    },
    [m],
  );
  const shadows = new Set<keyof Batches>(['timber', 'poles', 'steel', 'vending']);
  return (
    <group name="coast-town-street">
      {(Object.keys(geometries) as (keyof Batches)[]).map((key) => {
        const g = geometries[key];
        if (g === null) return null;
        return (
          <mesh
            key={key}
            geometry={g}
            material={m[key]}
            castShadow={shadows.has(key)}
            receiveShadow={key !== 'wires'}
          />
        );
      })}
    </group>
  );
}
