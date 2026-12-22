/**
 * The things in the crowd's hands (`pastimeOf`, `PASTIMES`): a phone, a
 * coffee, a bag of shopping, a broom. One instanced mesh per kind, so the
 * whole street's props cost four draw calls; each prop is a handful of
 * triangles, sized for a figure `FIGURE_HEIGHT_M` tall and scaled with the
 * person.
 *
 * `placeProp` says where a prop sits on a body, from the body's place and
 * facing: in the hand that hangs at the side, or held up in front of the
 * chest when the full model has raised its arm to read.
 */

import {
  BoxGeometry,
  BufferAttribute,
  CylinderGeometry,
  Euler,
  type Matrix4,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PASTIMES } from '@roomate/content';
import type { Pastime } from '@roomate/sim';

/**
 * A broom held `gripY` up, leant so its bristles come to the ground: the
 * handle's drop is `length * cos(lean)`, and the bristles are the rest.
 */
export const BROOM = { length: 1.02, gripY: 0.66, lean: 0.92 } as const;

export const PROP_KINDS: readonly Pastime[] = [
  'phone',
  'coffee',
  'shopping',
  'sweeping',
  'case',
  'grit',
  'parcel',
  'onion',
];

function painted(geometry: BufferGeometry, hex: number): BufferGeometry {
  const flat = geometry.index === null ? geometry : geometry.toNonIndexed();
  const count = flat.getAttribute('position').count;
  const colours = new Float32Array(count * 3);
  const r = ((hex >> 16) & 255) / 255;
  const g = ((hex >> 8) & 255) / 255;
  const b = (hex & 255) / 255;
  for (let i = 0; i < count; i += 1) colours.set([r, g, b], i * 3);
  flat.setAttribute('color', new BufferAttribute(colours, 3));
  return flat;
}

function joined(parts: readonly BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries([...parts]);
  for (const part of parts) part.dispose();
  return merged;
}

/** Each prop with its origin at the hand that holds it. */
export function propGeometry(kind: Pastime): BufferGeometry {
  switch (kind) {
    case 'phone': {
      const body = new BoxGeometry(0.052, 0.1, 0.008);
      const screen = new BoxGeometry(0.044, 0.088, 0.002);
      screen.translate(0, 0, 0.005);
      return joined([painted(body, 0x1d2027), painted(screen, 0x8fb4d9)]);
    }
    case 'coffee': {
      const cup = new CylinderGeometry(0.03, 0.024, 0.09, 8);
      cup.translate(0, 0.02, 0);
      const sleeve = new CylinderGeometry(0.031, 0.028, 0.035, 8);
      sleeve.translate(0, 0.015, 0);
      const lid = new CylinderGeometry(0.032, 0.032, 0.012, 8);
      lid.translate(0, 0.071, 0);
      return joined([painted(cup, 0xf1ebe0), painted(sleeve, 0xa77b4f), painted(lid, 0x2c2a28)]);
    }
    case 'shopping': {
      const bag = new BoxGeometry(0.2, 0.24, 0.11);
      bag.translate(0, -0.15, 0);
      const handle = new BoxGeometry(0.012, 0.06, 0.08);
      handle.translate(0, -0.01, 0);
      return joined([painted(bag, 0xc49a6c), painted(handle, 0x8a6a48)]);
    }
    case 'sweeping': {
      /* The handle runs from the hands down and forward to the head on the ground. */
      const length = BROOM.length;
      const stick = new CylinderGeometry(0.012, 0.012, length, 5);
      stick.translate(0, -length / 2, 0);
      const head = new BoxGeometry(0.28, 0.06, 0.07);
      head.translate(0, -length, 0);
      const bristles = new BoxGeometry(0.27, 0.05, 0.065);
      bristles.translate(0, -length - 0.05, 0);
      const broom = joined([
        painted(stick, 0x8a6240),
        painted(head, 0x3b3f46),
        painted(bristles, 0xc9a86a),
      ]);
      broom.rotateX(-BROOM.lean);
      return broom;
    }
    case 'grit': {
      /* A grit bin on two wheels, pushed ahead by its handles. */
      const bin = new BoxGeometry(0.42, 0.34, 0.36);
      bin.translate(0, -0.28, 0.42);
      const lid = new BoxGeometry(0.44, 0.03, 0.38);
      lid.translate(0, -0.1, 0.42);
      const handles = new BoxGeometry(0.36, 0.022, 0.3);
      handles.translate(0, -0.02, 0.15);
      const wheels = new BoxGeometry(0.46, 0.12, 0.12);
      wheels.translate(0, -0.42, 0.42);
      return joined([
        painted(bin, 0xd8b43a),
        painted(lid, 0x9c7f24),
        painted(handles, 0x2c2f35),
        painted(wheels, 0x1d2027),
      ]);
    }
    case 'parcel': {
      const box = new BoxGeometry(0.34, 0.24, 0.24);
      box.translate(0, 0.06, 0.14);
      const tape = new BoxGeometry(0.06, 0.244, 0.244);
      tape.translate(0, 0.06, 0.14);
      const label = new BoxGeometry(0.1, 0.07, 0.004);
      label.translate(0.1, 0.1, 0.261);
      return joined([painted(box, 0xb98a55), painted(tape, 0xd9bd8c), painted(label, 0xf4efe4)]);
    }
    case 'onion': {
      const bulb = new SphereGeometry(0.045, 8, 5);
      bulb.scale(1, 0.86, 1);
      bulb.translate(0, 0.045, 0);
      const neck = new CylinderGeometry(0.004, 0.014, 0.035, 5);
      neck.translate(0, 0.096, 0);
      return joined([painted(bulb, 0xc98a3c), painted(neck, 0xe3cf9a)]);
    }
    case 'case': {
      /* A cabin case on its wheels, a step behind, its handle up to the hand. */
      const body = new BoxGeometry(0.24, 0.34, 0.15);
      body.translate(0, -0.29, -0.16);
      const trim = new BoxGeometry(0.245, 0.03, 0.155);
      trim.translate(0, -0.2, -0.16);
      const handle = new BoxGeometry(0.016, 0.16, 0.016);
      handle.rotateX(0.75);
      handle.translate(0, -0.06, -0.07);
      const grip = new BoxGeometry(0.07, 0.016, 0.022);
      return joined([
        painted(body, 0x34506b),
        painted(trim, 0x23364a),
        painted(handle, 0x2c2f35),
        painted(grip, 0x1d2027),
      ]);
    }
  }
}

export function propMaterial(): MeshStandardMaterial {
  return new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0 });
}

const turn = new Euler(0, 0, 0, 'YXZ');
const spin = new Quaternion();
const at = new Vector3();
const size = new Vector3();

/**
 * Where a prop sits: on a body at (`x`, `y`, `z`) facing `facing`, `scale`
 * times a standard figure. `raised` holds a phone up in front of the chest;
 * otherwise it is in the right hand at the side. `seconds` swings a broom.
 */
export function placeProp(
  kind: Pastime,
  body: { readonly x: number; readonly y: number; readonly z: number; readonly facing: number },
  scale: number,
  raised: boolean,
  seconds: number,
  out: Matrix4,
): Matrix4 {
  /* The body's forward and its right, on the ground. */
  const fx = Math.sin(body.facing);
  const fz = Math.cos(body.facing);
  const rx = -fz;
  const rz = fx;
  let forward = 0.04;
  let right = 0.2;
  let up = 0.47;
  let pitch = 0;
  let yaw = body.facing;
  if (kind === 'phone' && raised) {
    forward = 0.17;
    right = 0.05;
    up = 0.68;
    pitch = -1.0;
  } else if (kind === 'phone') {
    pitch = -0.3;
  } else if (kind === 'shopping') {
    right = 0.23;
    up = 0.5;
  } else if (kind === 'grit') {
    /* Both hands on the handles, in front: centred, the bin's wheels on the ground. */
    forward = 0.12;
    right = 0;
    up = 0.48;
  } else if (kind === 'parcel') {
    forward = 0.2;
    right = 0;
    up = 0.52;
  } else if (kind === 'case') {
    /* The hand hangs a little lower pulling a case: its wheels on the floor. */
    right = 0.22;
    up = 0.46;
  } else if (kind === 'sweeping') {
    forward = 0.16;
    right = 0.08;
    up = BROOM.gripY;
    yaw += Math.sin(seconds * PASTIMES.sweepHz * Math.PI * 2) * PASTIMES.sweepSwing;
  }
  at.set(
    body.x + (fx * forward + rx * right) * scale,
    body.y + up * scale,
    body.z + (fz * forward + rz * right) * scale,
  );
  turn.set(pitch, yaw, 0);
  spin.setFromEuler(turn);
  size.setScalar(scale);
  return out.compose(at, spin, size);
}

/** Which way each prop sits in a paw whose place is known: the same turns, about the paw itself. */
const inPaw = new Vector3();
const keep = new Quaternion();
const scaleOf = new Vector3();

/**
 * Moves a prop `placeProp` has placed into the paws of a full model, whose
 * bones say exactly where they are: the right one, or half way between the
 * two for a thing held in both.
 */
export function gripProp(
  kind: Pastime,
  paws: { readonly left: Vector3; readonly right: Vector3 },
  matrix: Matrix4,
): Matrix4 {
  matrix.decompose(at, keep, scaleOf);
  if (kind === 'parcel' || kind === 'sweeping' || kind === 'grit') {
    inPaw.addVectors(paws.left, paws.right).multiplyScalar(0.5);
    /* Its other end is on the ground, whatever the paws are doing. */
    if (kind === 'sweeping') inPaw.y = at.y;
  } else {
    inPaw.copy(paws.right);
  }
  return matrix.compose(inPaw, keep, scaleOf);
}
