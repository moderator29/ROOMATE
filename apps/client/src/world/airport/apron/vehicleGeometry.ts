/**
 * The apron's ground vehicles as geometry, each in its own frame: the
 * ground at y 0, facing +z, built from boxes and wheels with UVs in metres
 * and split by material, so a whole fleet of one kind is a few instanced
 * draws. The body is the `paint` slot, coloured per kind by the instance
 * colour; the parts that move (the catering box and its scissor, the
 * stairs) are kinds of their own, drawn where the turnaround puts them.
 */

import { CylinderGeometry, type BufferGeometry } from 'three';
import { Structure, type StructureSlot } from '../buildings/structure.ts';
import { STAIRS_REACH, type VehicleKind } from './groundService.ts';

type Vec3 = readonly [number, number, number];

/** A wheel: a tyre with a hub, its axle across x. */
function wheel(s: Structure, at: Vec3, radius: number, width: number): void {
  const tyre = new CylinderGeometry(radius, radius, width, 14);
  tyre.rotateZ(Math.PI / 2);
  tyre.translate(at[0], at[1], at[2]);
  s.add('dark', tyre);
  const hub = new CylinderGeometry(radius * 0.5, radius * 0.5, width + 0.04, 10);
  hub.rotateZ(Math.PI / 2);
  hub.translate(at[0], at[1], at[2]);
  s.add('steel', hub);
}

/** Four wheels at a track and wheelbase. */
function wheels(
  s: Structure,
  track: number,
  front: number,
  rear: number,
  radius: number,
  width = 0.3,
): void {
  for (const x of [-track / 2, track / 2]) {
    wheel(s, [x, radius, front], radius, width);
    wheel(s, [x, radius, rear], radius, width);
  }
}

/** A box tilted nose-up about x (radians), by its centre. */
function tilted(s: Structure, slot: StructureSlot, centre: Vec3, size: Vec3, pitch: number): void {
  const g = new Structure().box(slot, [0, 0, 0], size).build().get(slot);
  if (g === undefined) return;
  g.rotateX(-pitch);
  g.translate(centre[0], centre[1], centre[2]);
  s.add(slot, g);
}

/** A small cab: body, glass band and roof, its back at z. */
function cab(
  s: Structure,
  z: number,
  width: number,
  base: number,
  height: number,
  depth: number,
): void {
  s.box('paint', [0, base + height * 0.3, z + depth / 2], [width, height * 0.6, depth]);
  s.box(
    'glass',
    [0, base + height * 0.78, z + depth / 2],
    [width - 0.08, height * 0.36, depth - 0.08],
  );
  s.box('paint', [0, base + height - 0.04, z + depth / 2], [width + 0.04, 0.08, depth + 0.04]);
}

const BUILDERS: Readonly<Record<VehicleKind, (s: Structure) => void>> = {
  /* An open baggage tractor: low body, seat, canopy on four posts. */
  tug: (s) => {
    s.box('paint', [0, 0.62, 0], [1.4, 0.6, 2.7]);
    s.box('dark', [0, 0.36, 0], [1.3, 0.2, 2.6]);
    s.box('dark', [0, 1.05, -0.3], [0.7, 0.5, 0.5]);
    for (const [x, z] of [
      [-0.6, 0.4],
      [0.6, 0.4],
      [-0.6, -1.1],
      [0.6, -1.1],
    ] as const) {
      s.box('steel', [x, 1.45, z], [0.06, 1.1, 0.06]);
    }
    s.box('paint', [0, 2.02, -0.35], [1.42, 0.07, 1.7]);
    s.box('hivis', [0, 0.78, 1.36], [1.42, 0.12, 0.04]);
    s.box('lit', [0.5, 0.75, 1.37], [0.18, 0.1, 0.03]);
    s.box('lit', [-0.5, 0.75, 1.37], [0.18, 0.1, 0.03]);
    wheels(s, 1.3, 0.85, -0.9, 0.3);
  },
  /* A covered baggage cart: bed, bags, roof and curtains. */
  cart: (s) => {
    s.box('steel', [0, 0.55, 0], [1.5, 0.12, 2.9]);
    s.box('dark', [0, 1.0, 0.2], [1.3, 0.8, 1.2]);
    s.box('hivis', [0.3, 0.85, -0.9], [0.5, 0.5, 0.7]);
    s.box('cladding', [-0.3, 0.9, -0.9], [0.6, 0.6, 0.8]);
    s.box('paint', [0, 1.9, 0], [1.56, 0.08, 3.0]);
    for (const x of [-0.74, 0.74]) {
      s.box('steel', [x, 1.25, 1.42], [0.06, 1.3, 0.06]);
      s.box('steel', [x, 1.25, -1.42], [0.06, 1.3, 0.06]);
    }
    s.box('steel', [0, 0.45, 1.85], [0.08, 0.08, 0.9]);
    wheels(s, 1.3, 1.0, -1.0, 0.24, 0.2);
  },
  /* A belt loader: a chassis with a cab, the belt rising toward the aircraft. */
  'belt-loader': (s) => {
    s.box('paint', [0, 0.65, -1.5], [2.0, 0.6, 5.4]);
    cab(s, -3.9, 1.3, 0.9, 1.5, 1.4);
    tilted(s, 'dark', [0.25, 2.0, 0.6], [1.0, 0.12, 8.2], 0.32);
    tilted(s, 'paint', [0.85, 2.15, 0.6], [0.1, 0.45, 8.2], 0.32);
    tilted(s, 'paint', [-0.35, 2.15, 0.6], [0.1, 0.45, 8.2], 0.32);
    s.box('steel', [0.25, 1.4, 1.2], [0.6, 1.4, 0.2]);
    s.box('hivis', [0, 0.95, 1.21], [2.02, 0.12, 0.02]);
    wheels(s, 1.8, 0.6, -3.3, 0.38);
  },
  /* A fuel truck: cab, tank and the hose reel behind. */
  'fuel-truck': (s) => {
    cab(s, 2.4, 2.4, 0.9, 2.3, 2.2);
    s.box('dark', [0, 0.75, -0.6], [2.2, 0.4, 7.4]);
    const tank = new CylinderGeometry(1.15, 1.15, 5.6, 20);
    tank.rotateX(Math.PI / 2);
    tank.translate(0, 2.15, -1.0);
    s.add('paint', tank);
    s.box('steel', [0, 1.4, -4.1], [2.3, 1.4, 0.9]);
    s.box('dark', [0, 1.6, -4.58], [1.2, 0.9, 0.06]);
    s.box('hivis', [0, 1.05, 4.62], [2.42, 0.12, 0.03]);
    s.box('lit', [0.85, 1.1, 4.63], [0.3, 0.16, 0.03]);
    s.box('lit', [-0.85, 1.1, 4.63], [0.3, 0.16, 0.03]);
    wheels(s, 2.1, 3.3, -2.6, 0.52, 0.4);
    wheels(s, 2.1, -3.8, -3.8, 0.52, 0.4);
  },
  /* A catering truck's chassis and cab; its box and scissor ride above. */
  'catering-truck': (s) => {
    cab(s, -4.2, 2.3, 0.9, 2.1, 1.9);
    s.box('dark', [0, 0.65, 0.4], [2.3, 0.4, 7.2]);
    s.box('steel', [0, 0.86, 0.6], [2.2, 0.08, 5.6]);
    s.box('hivis', [0, 0.95, 3.98], [2.32, 0.12, 0.03]);
    wheels(s, 2.0, 2.4, -2.8, 0.48, 0.38);
  },
  /* The catering box: its floor at y 0, the platform reaching for the door. */
  'catering-box': (s) => {
    s.box('paint', [0, 1.3, 0.2], [2.4, 2.5, 5.2]);
    s.box('steel', [0, 0.08, 0.4], [2.5, 0.16, 5.8]);
    s.box('steel', [0, 0.06, 3.6], [2.0, 0.12, 1.2]);
    s.box('steel', [0.95, 0.6, 3.6], [0.05, 1.0, 1.2]);
    s.box('steel', [-0.95, 0.6, 3.6], [0.05, 1.0, 1.2]);
    s.box('dark', [0, 1.2, 2.82], [1.0, 2.0, 0.04]);
    s.box('hivis', [0, 0.5, -2.42], [2.42, 0.12, 0.03]);
  },
  /* The scissor: crossed arms from y 0 to y 1, stretched to the box. */
  scissor: (s) => {
    for (const x of [-0.9, 0.9]) {
      tilted(s, 'steel', [x, 0.5, 0.6], [0.1, 0.1, 4.2], 0.24);
      tilted(s, 'steel', [x, 0.5, 0.6], [0.1, 0.1, 4.2], -0.24);
    }
  },
  /* A stair truck's chassis and cab, beside the stairs. */
  'stair-truck': (s) => {
    s.box('paint', [0, 0.7, 0], [2.2, 0.5, 6.0]);
    cab(s, -3.2, 1.6, 0.95, 1.6, 1.4);
    wheels(s, 2.0, 1.9, -1.9, 0.44, 0.34);
  },
  /* Stairs from the ground at the back to a platform at STAIRS_REACH at the front. */
  stairs: (s) => {
    const run = 4.4;
    const pitch = Math.atan2(STAIRS_REACH - 0.9, run);
    tilted(
      s,
      'steel',
      [0, (STAIRS_REACH + 0.9) / 2, 0.4],
      [1.3, 0.12, Math.hypot(run, STAIRS_REACH - 0.9)],
      pitch,
    );
    for (const x of [-0.7, 0.7]) {
      tilted(
        s,
        'paint',
        [x, (STAIRS_REACH + 0.9) / 2 + 0.55, 0.4],
        [0.08, 1.0, Math.hypot(run, STAIRS_REACH - 0.9)],
        pitch,
      );
    }
    s.box('steel', [0, STAIRS_REACH - 0.05, 3.0], [1.4, 0.1, 1.0]);
    s.box('paint', [0.7, STAIRS_REACH + 0.5, 3.0], [0.06, 1.0, 1.0]);
    s.box('paint', [-0.7, STAIRS_REACH + 0.5, 3.0], [0.06, 1.0, 1.0]);
  },
  /* A towbarless pushback tug: a low wide slab, a cab at one end. */
  pushback: (s) => {
    s.box('paint', [0, 0.85, 0], [3.2, 0.9, 6.2]);
    s.box('dark', [0, 0.38, 0], [3.0, 0.3, 6.0]);
    s.box('dark', [0, 1.32, 1.4], [1.6, 0.06, 2.4]);
    s.box('paint', [1.0, 1.75, -2.2], [1.1, 0.9, 1.5]);
    s.box('glass', [1.0, 2.0, -2.2], [1.06, 0.45, 1.46]);
    s.box('hivis', [0, 1.0, 3.11], [3.22, 0.16, 0.03]);
    s.box('lit', [0, 2.3, -2.2], [0.3, 0.14, 0.3]);
    wheels(s, 2.6, 2.1, -2.1, 0.55, 0.45);
  },
  /* The follow-me car: a hatchback with the sign bar on the roof. */
  'follow-me': (s) => {
    s.box('paint', [0, 0.7, 0], [1.8, 0.7, 4.3]);
    s.box('paint', [0, 1.3, -0.4], [1.66, 0.55, 2.3]);
    s.box('glass', [0, 1.32, -0.4], [1.7, 0.42, 2.0]);
    s.box('dark', [0, 1.72, -0.4], [1.5, 0.3, 0.55]);
    s.box('lit', [0, 1.72, -0.12], [1.3, 0.2, 0.02]);
    s.box('lit', [0.6, 1.92, -0.4], [0.25, 0.12, 0.25]);
    s.box('lit', [-0.6, 1.92, -0.4], [0.25, 0.12, 0.25]);
    s.box('dark', [0, 0.45, 2.16], [1.8, 0.24, 0.04]);
    wheels(s, 1.6, 1.35, -1.35, 0.33, 0.24);
  },
  /* A safety cone with a reflective band. */
  cone: (s) => {
    s.box('dark', [0, 0.02, 0], [0.42, 0.04, 0.42]);
    s.cylinder('paint', [0, 0.04, 0], 0.03, 0.17, 0.7, 10);
    s.cylinder('white', [0, 0.36, 0], 0.085, 0.105, 0.12, 10);
  },
};

/** Each kind's geometry, by material slot. */
export function buildVehicle(kind: VehicleKind): Map<StructureSlot, BufferGeometry> {
  const s = new Structure();
  BUILDERS[kind](s);
  return s.build();
}

/** Each kind's body colour: workhorse yellows and whites, the tug in grey, the cones orange. */
export const VEHICLE_PAINT: Readonly<Record<VehicleKind, string>> = {
  tug: '#d8a531',
  cart: '#7c858d',
  'belt-loader': '#d8a531',
  'fuel-truck': '#e9e6df',
  'catering-truck': '#e9e6df',
  'catering-box': '#e2e0da',
  scissor: '#9aa1a8',
  'stair-truck': '#d8a531',
  stairs: '#b9bec4',
  pushback: '#3d454d',
  'follow-me': '#e3b52e',
  cone: '#e2621f',
};
