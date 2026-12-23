/**
 * Fingers that close.
 *
 * The cast's paws are modelled with four fingers (or three) and a thumb,
 * but the rigging tool gave the whole paw one joint, so nothing a raccoon
 * held was ever held: it lay against an open hand. Here each paw is given
 * three joints of its own, worked out from its own mesh: the knuckles, the
 * fingers' middle joint, and the thumb. The skin past each is handed over
 * from the hand joint, blended across the crease.
 *
 * Done to one raccoon's own copy of the model: he gets his own weights
 * (every other attribute is still shared) and his own three bones a paw,
 * at rest exactly where the skin was, so a paw nobody closes looks as it
 * always did. Far levels follow the bones by name (`perf/characterLod.ts`).
 *
 * How far they close is `pawFit.ts`; what they close on is content.
 */

import {
  Bone,
  BufferAttribute,
  Matrix4,
  SkinnedMesh,
  Vector3,
  type BufferGeometry,
  type Object3D,
} from 'three';
import { PAW_JOINTS } from '@roomate/content';
import { bindPlace } from '../tailWeights.ts';

export type PawPart = 'Knuckle' | 'Finger' | 'Thumb';
export const PAW_PARTS: readonly PawPart[] = ['Knuckle', 'Finger', 'Thumb'];

const TAG = 'Grip';
const jointName = (hand: string, part: PawPart): string => `${hand}${TAG}${part}`;

/** The hand a finger joint belongs to, or the name as it is: for anything that reads a rig's joints by name. */
export function handNameOf(joint: string): string {
  return joint.replace(new RegExp(`${TAG}(${PAW_PARTS.join('|')})$`), '');
}

/** One paw's own shape, read off its mesh, in the hand joint's frame. */
export interface PawShape {
  readonly knuckle: Vector3;
  readonly finger: Vector3;
  readonly thumb: Vector3;
  /** Which way the thumb points, unit. */
  readonly thumbAlong: Vector3;
  /** How much of a point in the hand's frame each joint carries: knuckle, finger, thumb. */
  share(point: Vector3): readonly [number, number, number];
}

function smooth(from: number, to: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/** The paw's triangles' vertices in the hand's frame, three points a triangle. */
interface PawSkin {
  readonly points: readonly Vector3[];
  readonly triangles: readonly (readonly [Vector3, Vector3, Vector3])[];
}

function skinOf(mesh: SkinnedMesh, hand: number): PawSkin | null {
  const { geometry, skeleton } = mesh;
  const inverse = skeleton.boneInverses[hand];
  const index = geometry.getIndex();
  if (inverse === undefined || index === null) return null;
  const position = geometry.getAttribute('position');
  const joints = geometry.getAttribute('skinIndex');
  const weights = geometry.getAttribute('skinWeight');
  const found = new Map<number, Vector3>();
  for (let i = 0; i < position.count; i += 1) {
    let own = 0;
    for (let s = 0; s < 4; s += 1)
      if (joints.getComponent(i, s) === hand) own += weights.getComponent(i, s);
    if (own < PAW_JOINTS.ownShare) continue;
    found.set(
      i,
      new Vector3()
        .fromBufferAttribute(position, i)
        .applyMatrix4(mesh.bindMatrix)
        .applyMatrix4(inverse),
    );
  }
  const triangles: (readonly [Vector3, Vector3, Vector3])[] = [];
  for (let t = 0; t < index.count; t += 3) {
    const a = found.get(index.getX(t));
    const b = found.get(index.getX(t + 1));
    const c = found.get(index.getX(t + 2));
    if (a !== undefined && b !== undefined && c !== undefined) triangles.push([a, b, c]);
  }
  return found.size < PAW_JOINTS.leastPoints ? null : { points: [...found.values()], triangles };
}

/** Where a level cut across the paw goes through skin, as spans across the knuckles (z). */
function cutAt(triangles: PawSkin['triangles'], y: number): [number, number][] {
  const spans: [number, number][] = [];
  for (const corners of triangles) {
    const at: number[] = [];
    corners.forEach((a, i) => {
      const b = corners[(i + 1) % 3];
      if (b === undefined || (a.y - y) * (b.y - y) >= 0) return;
      at.push(a.z + ((y - a.y) / (b.y - a.y)) * (b.z - a.z));
    });
    if (at.length === 2) spans.push([Math.min(...at), Math.max(...at)]);
  }
  spans.sort((a, b) => a[0] - b[0]);
  const joined: [number, number][] = [];
  for (const [from, to] of spans) {
    const last = joined[joined.length - 1];
    if (last !== undefined && from <= last[1] + PAW_JOINTS.seamM) last[1] = Math.max(last[1], to);
    else joined.push([from, to]);
  }
  return joined;
}

/** The fork between thumb and first finger: the lowest cut where the thumb stands apart. */
function webOf(triangles: PawSkin['triangles'], long: number): { y: number; z: number } | null {
  for (let share = 0.14; share < 0.8; share += 0.01) {
    const spans = cutAt(triangles, share * long);
    const first = spans[0];
    const thumb = spans[spans.length - 1];
    const beside = spans[spans.length - 2];
    if (first === undefined || thumb === undefined || beside === undefined) continue;
    const wide = thumb[1] - first[0];
    if (beside[1] - first[0] > PAW_JOINTS.thumbPast * wide && thumb[1] - thumb[0] > 0.06 * wide)
      return { y: share * long, z: (beside[1] + thumb[0]) / 2 };
  }
  return null;
}

/** Reads one paw's joints off its own mesh. Null when it has no hand to speak of. */
function shapeOf(skin: PawSkin): PawShape {
  const { points, triangles } = skin;
  const heights = points.map((p) => p.y).sort((a, b) => b - a);
  const long = heights[2] ?? PAW_JOINTS.longM;
  const mid = (of: (p: Vector3) => number, low: number, high: number): number => {
    const near = points.filter((p) => p.y > low * long && p.y < high * long).map(of);
    near.sort((a, b) => a - b);
    return near[Math.floor(near.length / 2)] ?? 0;
  };
  const [k, f] = [PAW_JOINTS.knuckleAt, PAW_JOINTS.fingerAt];
  const knuckle = new Vector3(
    mid((p) => p.x, k - 0.1, k + 0.1),
    k * long,
    0,
  );
  const finger = new Vector3(
    mid((p) => p.x, f - 0.1, f + 0.1),
    f * long,
    0,
  );
  const web = webOf(triangles, long);
  const isThumb = (p: Vector3): boolean => web !== null && p.y >= web.y && p.z > web.z;
  const nails = points.filter(isThumb);
  const tip = new Vector3();
  if (nails.length > 0) {
    /* Its tip: the middle of the third of it furthest from the wrist, to the side. */
    const out = nails.map((p) => ({ p, far: p.y + p.z })).sort((a, b) => b.far - a.far);
    const some = out.slice(0, Math.max(1, Math.ceil(out.length / 3)));
    for (const { p } of some) tip.add(p);
    tip.divideScalar(some.length);
  }
  const side = Math.max(
    ...points.filter((p) => web !== null && Math.abs(p.y - web.y) < 0.02).map((p) => p.z),
    web?.z ?? 0,
  );
  const thumb = new Vector3(
    tip.x,
    web === null ? 0 : web.y - PAW_JOINTS.thumbUnderWeb * long,
    web === null ? 0 : (web.z + side) / 2 - PAW_JOINTS.thumbInM,
  );
  const thumbAlong = tip.clone().sub(thumb).normalize();
  const nearWeb = nails.filter((p) => web !== null && p.y < web.y + 0.3 * long);
  const thumbShare = (p: Vector3): number => {
    if (web === null) return 0;
    if (isThumb(p)) return 1;
    if (p.y >= web.y) return 0;
    const near = Math.min(...nearWeb.map((n) => n.distanceTo(p)), Number.POSITIVE_INFINITY);
    return 1 - smooth(0, PAW_JOINTS.thumbBlend * long, near);
  };
  const blend = PAW_JOINTS.blend * long;
  return {
    knuckle,
    finger,
    thumb,
    thumbAlong,
    share: (p) => {
      const t = thumbShare(p);
      const past = (hinge: Vector3): number => smooth(hinge.y - blend, hinge.y + blend, p.y);
      const second = past(finger);
      return [(past(knuckle) - second) * (1 - t), second * (1 - t), t];
    },
  };
}

const jointed = new WeakMap<BufferGeometry, BufferGeometry>();

/** A paw, by its joint's place in the skeleton. */
interface Paw {
  readonly at: number;
  readonly shape: PawShape;
}

/** Each body's paws, read off its skin once: every raccoon of that model has the same. */
const pawsOf = new WeakMap<BufferGeometry, readonly Paw[]>();

function readPaws(mesh: SkinnedMesh): readonly Paw[] {
  const known = pawsOf.get(mesh.geometry);
  if (known !== undefined) return known;
  const paws = (['Left', 'Right'] as const).flatMap((side) => {
    const at = mesh.skeleton.bones.findIndex(
      (bone) => bone.name.replace(':', '') === `mixamorig${side}Hand`,
    );
    const skin = at < 0 ? null : skinOf(mesh, at);
    return skin === null ? [] : [{ at, shape: shapeOf(skin) }];
  });
  pawsOf.set(mesh.geometry, paws);
  return paws;
}

/** Points handed over in one go: a few milliseconds of a slow phone's time. */
const AT_ONCE = 1500;

/**
 * The slow half of `jointMesh`, a job at a time, on a body nobody wears yet:
 * its paws are read and its skin handed over, and every raccoon of that model
 * finds it done. `mesh` itself is not touched.
 */
export function* readyToJoint(mesh: SkinnedMesh): Generator<undefined, void> {
  const { geometry, skeleton } = mesh;
  if (jointed.has(geometry) || !hasPaws(mesh)) return;
  const paws = readPaws(mesh);
  yield;
  if (paws.length === 0) return;
  const work = handedOver(mesh, paws, skeleton.bones.length);
  for (;;) {
    const { done, value } = work.next();
    if (done === true) {
      if (!jointed.has(geometry)) keepJointed(geometry, value);
      return;
    }
    yield;
  }
}

function keepJointed(from: BufferGeometry, geometry: BufferGeometry): BufferGeometry {
  jointed.set(from, geometry);
  jointed.set(geometry, geometry);
  return geometry;
}

function hasPaws(mesh: SkinnedMesh): boolean {
  return (
    mesh.geometry.hasAttribute('skinWeight') &&
    mesh.geometry.getIndex() !== null &&
    mesh.skeleton.bones.every((bone) => handNameOf(bone.name) === bone.name) &&
    bindPlace(mesh, /Hips$/) !== null
  );
}

/**
 * Gives every paw under `root` its fingers. `root` must be one raccoon's own
 * copy (`SkeletonUtils.clone`), in its bind pose or any other: the joints
 * hang off the hand wherever it is. Safe to call again.
 */
export function jointPaws(root: Object3D): void {
  root.traverse((node) => {
    if (!(node instanceof SkinnedMesh)) return;
    if (hasPaws(node as SkinnedMesh)) jointMesh(node as SkinnedMesh);
  });
}

/** Gives one mesh the finger joints: the hand's own, if another mesh already has them, or new ones. */
export function jointMesh(mesh: SkinnedMesh): void {
  const { skeleton } = mesh;
  const paws = readPaws(mesh);
  if (paws.length === 0) return;
  const first = skeleton.bones.length;
  const bones: Bone[] = [];
  const inverses: Matrix4[] = [];
  for (const { at, shape } of paws) {
    const bone = skeleton.bones[at];
    if (bone === undefined) continue;
    const hand = skeleton.boneInverses[at] ?? new Matrix4();
    const middle = bone.children.find((child) => child.name === jointName(bone.name, 'Knuckle'));
    PAW_PARTS.forEach((part) => {
      const parent = part === 'Finger' ? (bones[bones.length - 1] ?? bone) : bone;
      const name = jointName(bone.name, part);
      const place = { Knuckle: shape.knuckle, Finger: shape.finger, Thumb: shape.thumb }[part];
      const known = (part === 'Finger' ? middle : bone)?.children.find((c) => c.name === name);
      let made: Bone;
      if (known === undefined) {
        made = new Bone();
        made.name = name;
        made.position.copy(place);
        if (part === 'Finger') made.position.sub(shape.knuckle);
        if (part === 'Thumb') made.userData['along'] = shape.thumbAlong.toArray();
        parent.add(made);
      } else {
        /* A far level closes about the near one's joints, or the two would part as he stepped back. */
        made = known as Bone;
        place.copy(made.position);
        if (part === 'Finger') place.add(shape.knuckle);
      }
      bones.push(made);
      inverses.push(new Matrix4().makeTranslation(-place.x, -place.y, -place.z).multiply(hand));
    });
  }
  mesh.geometry =
    jointed.get(mesh.geometry) ??
    keepJointed(mesh.geometry, inOneGo(handedOver(mesh, paws, first)));
  /* New lists, never pushed onto: a cloned skeleton shares its inverses with every other clone. */
  skeleton.bones = [...skeleton.bones, ...bones];
  skeleton.boneInverses = [...skeleton.boneInverses, ...inverses];
  skeleton.dispose();
  skeleton.boneTexture = null;
  skeleton.init();
}

/**
 * Skin of a finger or a thumb that the rigging tool left partly on the
 * forearm: with the wrist bent it lags behind, and a thumb closing on a mug
 * ends inside it. As far as it is a finger's, that weight is the hand's.
 */
function strays(
  mesh: SkinnedMesh,
  paws: readonly Paw[],
  vertex: number,
): { readonly joint: number; readonly hand: number; readonly weight: number }[] {
  const joints = mesh.geometry.getAttribute('skinIndex');
  const weights = mesh.geometry.getAttribute('skinWeight');
  const has = [0, 1, 2, 3].map((s) => ({
    joint: joints.getComponent(vertex, s),
    weight: weights.getComponent(vertex, s),
  }));
  const own = paws.find((p) => has.some((h) => h.joint === p.at && h.weight > 0));
  const inverse = own === undefined ? undefined : mesh.skeleton.boneInverses[own.at];
  if (own === undefined || inverse === undefined) return [];
  const [k, f, t] = own.shape.share(
    new Vector3()
      .fromBufferAttribute(mesh.geometry.getAttribute('position'), vertex)
      .applyMatrix4(mesh.bindMatrix)
      .applyMatrix4(inverse),
  );
  const arm = mesh.skeleton.bones[own.at]?.parent;
  return has
    .filter((h) => h.weight > 0 && mesh.skeleton.bones[h.joint] === arm)
    .map((h) => ({ joint: h.joint, hand: own.at, weight: h.weight * (k + f + t) }));
}

function inOneGo<T>(work: Generator<undefined, T>): T {
  for (;;) {
    const step = work.next();
    if (step.done === true) return step.value;
  }
}

/** The same geometry, sharing everything but its weights, with the hand's share split among its fingers. */
function* handedOver(
  mesh: SkinnedMesh,
  paws: readonly Paw[],
  first: number,
): Generator<undefined, BufferGeometry> {
  const from = mesh.geometry;
  const geometry = new (from.constructor as new () => BufferGeometry)();
  geometry.setIndex(from.getIndex());
  for (const [name, attribute] of Object.entries(from.attributes))
    geometry.setAttribute(name, attribute);
  geometry.morphAttributes = from.morphAttributes;
  geometry.morphTargetsRelative = from.morphTargetsRelative;
  for (const part of from.groups) geometry.addGroup(part.start, part.count, part.materialIndex);
  geometry.boundingBox = from.boundingBox?.clone() ?? null;
  geometry.boundingSphere = from.boundingSphere?.clone() ?? null;
  geometry.userData = { ...from.userData };
  const position = from.getAttribute('position');
  const oldJoints = from.getAttribute('skinIndex');
  const oldWeights = from.getAttribute('skinWeight');
  const joints = new BufferAttribute(new Uint16Array(position.count * 4), 4);
  const weights = new BufferAttribute(new Float32Array(position.count * 4), 4);
  const point = new Vector3();
  for (let i = 0; i < position.count; i += 1) {
    if (i % AT_ONCE === AT_ONCE - 1) yield;
    const slots: { joint: number; weight: number }[] = [];
    const give = (joint: number, weight: number): void => {
      if (weight <= 1e-4) return;
      const same = slots.find((slot) => slot.joint === joint);
      if (same === undefined) slots.push({ joint, weight });
      else same.weight += weight;
    };
    const drags = strays(mesh, paws, i);
    for (let s = 0; s < 4; s += 1) {
      const joint = oldJoints.getComponent(i, s);
      const stray = drags.find((one) => one.joint === joint);
      const taken = drags.reduce((sum, one) => (one.hand === joint ? sum + one.weight : sum), 0);
      const weight = oldWeights.getComponent(i, s) - (stray?.weight ?? 0) + taken;
      const paw = paws.findIndex((p) => p.at === joint);
      const own = paws[paw];
      const inverse = mesh.skeleton.boneInverses[joint];
      if (own === undefined || inverse === undefined || weight <= 0) {
        give(joint, weight);
        continue;
      }
      point.fromBufferAttribute(position, i).applyMatrix4(mesh.bindMatrix).applyMatrix4(inverse);
      const share = own.shape.share(point);
      give(joint, weight * (1 - share[0] - share[1] - share[2]));
      share.forEach((part, j) => {
        give(first + paw * PAW_PARTS.length + j, weight * part);
      });
    }
    /*
     * Four at most. A fifth goes to the hand it came from, lightest finger
     * first, so that a paw at rest is not moved by a hair; anything else
     * would be a joint the skin was on being dropped.
     */
    slots.sort((x, y) => y.weight - x.weight);
    while (slots.length > 4) {
      const lightest = slots.filter((slot) => slot.joint >= first).pop() ?? slots[slots.length - 1];
      const [gone] = slots.splice(lightest === undefined ? 0 : slots.indexOf(lightest), 1);
      const hand = paws[Math.floor(((gone?.joint ?? first) - first) / PAW_PARTS.length)]?.at;
      const to = slots.find((slot) => slot.joint === hand) ?? slots.find((s) => s.joint >= first);
      if (gone !== undefined && to !== undefined) to.weight += gone.weight;
    }
    slots.forEach(({ joint, weight }, s) => {
      joints.setComponent(i, s, joint);
      weights.setComponent(i, s, weight);
    });
  }
  geometry.setAttribute('skinIndex', joints);
  geometry.setAttribute('skinWeight', weights);
  return geometry;
}
