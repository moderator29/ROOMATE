/**
 * Wheels: a tyre turned on a lathe, a rim in the maker's style, a brake
 * disc and a caliper behind the spokes.
 *
 * The founder's rule is "no square wheels, no floating tyres". The tyre's
 * section has a bead, a bulging sidewall, a rounded shoulder and a tread
 * with two grooves; its centre is exactly one radius off the road, so it
 * touches the road on its tread. The wheel is built with its face towards
 * +X; a right-hand wheel is turned round.
 *
 * Each wheel is a small tree: `root` (at the hub) → `steer` (turned about
 * Y for the front wheels) → `spin` (turned about X as the car rolls). The
 * caliper hangs on `steer`, so it stays put while the wheel turns.
 */

import {
  BoxGeometry,
  CircleGeometry,
  type BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  RingGeometry,
  ShapeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  Path,
  Shape,
  Vector2,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { VehicleDims, WheelStyle } from '@roomate/content';
import type { Detail, Slot, VehicleMaterials } from './materials.ts';

interface WheelDetail {
  readonly radial: number;
  readonly spokes: boolean;
  /** Spokes with depth, or flat cut-outs for the middle distance. */
  readonly solid: boolean;
  readonly brakes: boolean;
}

const DETAIL: Readonly<Record<Detail, WheelDetail>> = {
  near: { radial: 24, spokes: true, solid: true, brakes: true },
  mid: { radial: 12, spokes: true, solid: false, brakes: false },
  far: { radial: 8, spokes: false, solid: false, brakes: false },
};

/**
 * A lathe about the axle (X), from a section drawn as (radius, offset along
 * X) from the outer face inwards. three's lathe faces outwards when its
 * section climbs, so the section is read backwards.
 */
function lathe(section: readonly (readonly [number, number])[], radial: number): BufferGeometry {
  const geometry = new LatheGeometry(
    [...section].reverse().map(([r, x]) => new Vector2(r, x)),
    radial,
    // Start the turn with a vertex straight down, so even a coarse tyre
    // stands on the road rather than on a flat a centimetre above it.
    Math.PI / 2,
  );
  // LatheGeometry turns about Y; lay the axle along X.
  geometry.rotateZ(-Math.PI / 2);
  return geometry;
}

function tyre(dims: VehicleDims, detail: Detail, radial: number): BufferGeometry {
  const R = dims.wheelRadiusM;
  const r = dims.rimRadiusM;
  const w = dims.tyreWidthM / 2;
  const wall = R - r;
  if (detail === 'far') {
    // One closed lathe: the face, the sidewall and the tread.
    return lathe(
      [
        [0.001, w * 0.6],
        [R, w * 0.6],
        [R, -w * 0.6],
        [0.001, -w * 0.6],
      ],
      radial,
    );
  }
  const half: [number, number][] =
    detail === 'near'
      ? [
          [r - 0.004, w * 0.86],
          [r + wall * 0.5, w * 1.0],
          [R - wall * 0.12, w * 0.95],
          [R - 0.006, w * 0.82],
          [R, w * 0.66],
        ]
      : [
          [r - 0.004, w * 0.86],
          [r + wall * 0.5, w],
          [R, w * 0.7],
        ];
  const mirrored = [...half].reverse().map(([a, b]): [number, number] => [a, -b]);
  return lathe([...half, ...mirrored], radial);
}

/** The rim's barrel and lip, open in the middle for the face. */
function barrel(dims: VehicleDims, d: WheelDetail): BufferGeometry {
  const r = dims.rimRadiusM;
  const w = dims.tyreWidthM / 2;
  return lathe(
    [
      [r - 0.02, -w * 0.8],
      [r - 0.01, w * 0.7],
      [r + 0.008, w * 0.86],
      [r - 0.03, w * 0.8],
    ],
    d.radial,
  );
}

/** A spoke, from the hub out, as a flat outline in the wheel's face (y, z). */
function spokeShape(style: WheelStyle, r: number, angle: number): Shape[] {
  const inner = r * 0.3;
  const outer = r * 0.95;
  const at = (rad: number, a: number): Vector2 => new Vector2(Math.cos(a) * rad, Math.sin(a) * rad);
  const quad = (a: number, wIn: number, wOut: number, twist = 0): Shape =>
    new Shape([
      at(inner, a - wIn),
      at(outer, a - wOut + twist),
      at(outer, a + wOut + twist),
      at(inner, a + wIn),
    ]);
  switch (style) {
    case 'multi-spoke':
      return [quad(angle, 0.09, 0.035)];
    case 'split-five':
      return [quad(angle - 0.1, 0.07, 0.05, 0.08), quad(angle + 0.1, 0.07, 0.05, 0.08)];
    case 'six-chunky':
      return [quad(angle, 0.26, 0.13)];
    default:
      return [];
  }
}

const SPOKES: Readonly<Record<WheelStyle, number>> = {
  'multi-spoke': 10,
  'split-five': 5,
  'six-chunky': 6,
  'aero-disc': 0,
  steel: 0,
};

/** The wheel's face: spokes, or a disc with openings, and the hub. */
function face(style: WheelStyle, dims: VehicleDims, d: WheelDetail): BufferGeometry {
  const r = dims.rimRadiusM;
  const w = dims.tyreWidthM / 2;
  const depth = 0.03;
  const parts: BufferGeometry[] = [];
  if (style === 'aero-disc' || style === 'steel') {
    const disc = new Shape();
    disc.absarc(0, 0, r * 0.97, 0, Math.PI * 2, false);
    const holes = style === 'steel' ? 8 : 6;
    for (let k = 0; k < holes; k += 1) {
      const a = (Math.PI * 2 * k) / holes;
      const hole = new Path();
      const rad = style === 'steel' ? r * 0.12 : r * 0.14;
      const at = style === 'steel' ? r * 0.62 : r * 0.68;
      hole.absellipse(
        Math.cos(a) * at,
        Math.sin(a) * at,
        rad,
        style === 'steel' ? rad : rad * 0.55,
        0,
        Math.PI * 2,
        false,
        a,
      );
      disc.holes.push(hole);
    }
    parts.push(
      d.solid
        ? new ExtrudeGeometry(disc, { depth, bevelEnabled: false, curveSegments: d.radial / 2 })
        : new ShapeGeometry(disc, d.radial / 2).translate(0, 0, depth),
    );
  } else {
    const count = SPOKES[style];
    const shapes: Shape[] = [];
    for (let k = 0; k < count; k += 1)
      shapes.push(...spokeShape(style, r, (Math.PI * 2 * k) / count));
    parts.push(
      d.solid
        ? new ExtrudeGeometry(shapes, { depth, bevelEnabled: false })
        : new ShapeGeometry(shapes).translate(0, 0, depth),
    );
  }
  if (d.solid) {
    const hub = new CylinderGeometry(r * 0.3, r * 0.32, depth * 1.6, Math.max(8, d.radial / 2));
    hub.rotateX(Math.PI / 2);
    hub.translate(0, 0, depth * 0.5);
    parts.push(hub);
  } else {
    parts.push(new CircleGeometry(r * 0.31, 8).translate(0, 0, depth * 1.2));
  }
  const merged = mergeGeometries(
    parts.map((p) => (p.index === null ? p : p.toNonIndexed())),
    false,
  );
  // The face's drawing is in (x, y) with depth along Z: turn it to face +X.
  merged.rotateY(Math.PI / 2);
  merged.translate(w * 0.5, 0, 0);
  return merged;
}

export interface WheelRig {
  readonly root: Group;
  readonly steer: Group;
  readonly spin: Group;
}

/** One wheel, its face to +X (`face` 1) or to -X (`face` -1). */
export function buildWheel(
  dims: VehicleDims,
  style: WheelStyle,
  materials: VehicleMaterials,
  detail: Detail,
  facing: 1 | -1,
): WheelRig {
  const d = DETAIL[detail];
  const root = new Group();
  const steer = new Group();
  const turn = new Group();
  const spin = new Group();
  root.add(steer);
  steer.add(turn);
  turn.add(spin);
  if (facing === -1) turn.rotation.y = Math.PI;
  const mesh = (geometry: BufferGeometry, slot: Slot): Mesh => {
    const m = new Mesh(geometry, materials[slot]);
    m.name = slot;
    m.castShadow = detail !== 'far';
    m.receiveShadow = detail === 'near';
    return m;
  };
  spin.add(mesh(tyre(dims, detail, d.radial), 'rubber'));
  if (d.spokes) {
    spin.add(mesh(barrel(dims, d), 'rim'));
    spin.add(mesh(face(style, dims, d), style === 'six-chunky' ? 'rimDark' : 'rim'));
  } else {
    const disc = new CircleGeometry(dims.rimRadiusM * 0.92, d.radial);
    disc.rotateY(Math.PI / 2);
    disc.translate(dims.tyreWidthM * 0.32, 0, 0);
    spin.add(mesh(disc, 'rim'));
  }
  if (d.brakes) {
    const r = dims.rimRadiusM;
    const disc = new RingGeometry(r * 0.3, r * 0.82, d.radial, 1);
    disc.rotateY(Math.PI / 2);
    disc.translate(-0.005, 0, 0);
    spin.add(mesh(disc, 'disc'));
    const caliper = new BoxGeometry(0.07, r * 0.42, r * 0.26);
    caliper.translate(0.02, r * 0.5, -r * 0.5);
    caliper.rotateX(-0.5);
    turn.add(mesh(caliper, 'caliper'));
  }
  return { root, steer, spin };
}
