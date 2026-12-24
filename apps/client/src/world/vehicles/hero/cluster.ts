/**
 * The instruments behind the wheel: a rev dial and a speed dial with live
 * needles, the speed in figures between them and the gear under it.
 *
 * The faces and the figures are painted once (`cabinTextures.ts`). A frame
 * costs two turns, and the figures are only laid again when they change.
 */

import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  type Texture,
} from 'three';
import { DRIVER_DIALS } from '@roomate/content';
import { DIALS_MOUNT } from './cabin.ts';
import { DIALS_FACE, FIGURES, cabinTextures } from './cabinTextures.ts';

export type Gear = 'P' | 'D' | 'R';

export interface Cluster {
  readonly face: Mesh<PlaneGeometry, MeshStandardMaterial>;
  readonly dispose: () => void;
  /** Lay the needles and the figures for this speed. `lit` is the dash: dark at nought. */
  readonly show: (speedMps: number, gear: Gear, lit: number, seconds: number) => void;
}

const [WIDE] = DIALS_MOUNT.size;
const M_PER_PX = WIDE / DIALS_FACE.width;
/** Paint to face: pixels from the top left, to metres from the middle. */
const across = (px: number): number => (px - DIALS_FACE.width / 2) * M_PER_PX;
const up = (px: number): number => (DIALS_FACE.height / 2 - px) * M_PER_PX;

/** How far round a dial a needle stands, for a share of it, as a turn from pointing right. */
export function needleTurn(share: number): number {
  return Math.PI * 1.25 - Math.min(1, Math.max(0, share)) * DRIVER_DIALS.sweep;
}

/** Where the rev needle is: idling, climbing with the speed, dropping at each change up. */
export function revsAt(speedMps: number): number {
  const { idle, most } = DRIVER_DIALS.revs;
  const kph = Math.abs(speedMps) * 3.6;
  const gears = [0, 14, 28, 46, DRIVER_DIALS.kphMost + 1];
  const top = gears.findIndex((g) => kph < g);
  const from = gears[top - 1] ?? 0;
  const to = gears[top] ?? 1;
  const base = top <= 1 ? idle : 0.34;
  return base + (most - base) * Math.min(1, (kph - from) / (to - from));
}

function needle(): BufferGeometry {
  const long = DIALS_FACE.radius * 0.74 * M_PER_PX;
  const made = new BufferGeometry();
  const at = [-long * 0.16, 0.0014, 0, -long * 0.16, -0.0014, 0, long, -0.0005, 0, long, 0.0005, 0];
  made.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  made.setIndex([0, 1, 2, 0, 2, 3]);
  return made;
}

/** Where one figure stands on a face: its middle, and how tall, in metres. */
export interface Slot {
  readonly x: number;
  readonly y: number;
  readonly tall: number;
}

/** Quads for figures that change, one a slot. */
export function figures(slots: readonly Slot[]): {
  readonly geometry: BufferGeometry;
  readonly set: (slot: number, figure: string) => void;
} {
  const position: number[] = [];
  const index: number[] = [];
  slots.forEach(({ x, y, tall }, i) => {
    const half = (tall * FIGURES.cell[0]) / FIGURES.cell[1] / 2;
    const [l, r, t, b] = [x - half, x + half, y + tall / 2, y - tall / 2];
    position.push(l, b, 0, r, b, 0, r, t, 0, l, t, 0);
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  const uv = new BufferAttribute(new Float32Array((position.length / 3) * 2), 2);
  geometry.setAttribute('uv', uv);
  geometry.setIndex(index);
  return {
    geometry,
    set: (slot, figure) => {
      const cell = Math.max(0, FIGURES.order.indexOf(figure));
      const u0 = cell / FIGURES.order.length;
      const u1 = (cell + 1) / FIGURES.order.length;
      uv.setXY(slot * 4, u0, 0);
      uv.setXY(slot * 4 + 1, u1, 0);
      uv.setXY(slot * 4 + 2, u1, 1);
      uv.setXY(slot * 4 + 3, u0, 1);
      uv.needsUpdate = true;
    },
  };
}

function lamp(colour: string, map: Texture | null): MeshBasicMaterial {
  return new MeshBasicMaterial({
    color: new Color(colour),
    ...(map === null ? {} : { map }),
    transparent: map !== null,
    toneMapped: false,
  });
}

export function buildCluster(): Cluster {
  const t = cabinTextures();
  const material = new MeshStandardMaterial({
    map: t.dials,
    emissiveMap: t.dials,
    emissive: new Color('#ffffff'),
    roughness: 0.25,
  });
  const face = new Mesh(new PlaneGeometry(...DIALS_MOUNT.size), material);
  face.name = 'dials';
  face.userData['roomateNoSnow'] = true;
  face.rotation.set(DIALS_MOUNT.tilt, Math.PI, 0);
  face.position.set(...DIALS_MOUNT.at);

  const amber = lamp('#ff8a3c', null);
  const shape = needle();
  const [revs, speed] = DIALS_FACE.dials.map(([x, y]) => {
    const made = new Mesh(shape, amber);
    made.position.set(across(x), up(y), 0.002);
    face.add(made);
    return made;
  });
  const print = lamp('#ffffff', t.figures);
  /* Tens, units, gear. */
  const laid = figures(
    DIALS_FACE.figures.map(({ x, y, tall }) => ({ x: across(x), y: up(y), tall: tall * M_PER_PX })),
  );
  const figure = new Mesh(laid.geometry, print);
  figure.position.z = 0.0015;
  face.add(figure);

  let shownSpeed = 0;
  let shownRevs = 0;
  let last = '';
  return {
    face,
    show: (speedMps, gear, lit, seconds) => {
      const on = lit > 0.05;
      const kph = Math.abs(speedMps) * 3.6;
      const ease = 1 - Math.exp((-seconds * 1000) / DRIVER_DIALS.needleMs);
      shownSpeed += ((on ? kph / DRIVER_DIALS.kphMost : 0) - shownSpeed) * ease;
      shownRevs += ((on ? revsAt(speedMps) : 0) - shownRevs) * ease;
      if (revs !== undefined) revs.rotation.z = needleTurn(shownRevs);
      if (speed !== undefined) speed.rotation.z = needleTurn(shownSpeed);
      figure.visible = on;
      const whole = Math.min(99, Math.round(kph));
      const tens = whole < 10 ? ' ' : String(Math.floor(whole / 10));
      const text = tens + String(whole % 10) + gear;
      if (text === last) return;
      last = text;
      for (let i = 0; i < 3; i += 1) laid.set(i, text.charAt(i));
    },
    dispose: () => {
      face.geometry.dispose();
      material.dispose();
      shape.dispose();
      amber.dispose();
      print.dispose();
      laid.geometry.dispose();
    },
  };
}
