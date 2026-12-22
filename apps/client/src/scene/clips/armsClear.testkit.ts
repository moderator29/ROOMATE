/**
 * How far a raccoon's arms are inside the rest of him, in any clip.
 *
 * His head and trunk are filled in once, as he was built, in centimetre cells
 * that know how deep they are and which bone carries them. A clip is then
 * played on the real skin with the mood that goes over it in the game, and
 * each sampled point of a forearm, a paw or an elbow is carried back through
 * the bones of his head and trunk to ask which cell it has landed in.
 */

import { AnimationMixer, Group, Matrix4, SkinnedMesh, Vector3, type BufferAttribute } from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  AUTHORED_CLIPS,
  EXPRESSION_POSTURE,
  LOOK_SCALE,
  clipFace,
  isStandClip,
  standClipFor,
  type AuthoredClip,
  type CharacterId,
} from '@roomate/content';
import { ClipPose } from '../clipPose.ts';
import { applyLife, createLifeState, resolveLifeRig } from '../motionLife.ts';
import { applyNormalisation, measureNormalisation } from '../normaliseCharacter.ts';
import { mendWeights } from '../tailWeights.ts';
import { authoredClips } from './authorClips.ts';
import { loadFile } from './posedBody.testkit.ts';

/** One limb inside him in one clip, at its worst. */
export interface Buried {
  readonly clip: string;
  /** The mood asked for over it, or null for the clip's own. */
  readonly mood: string | null;
  readonly who: CharacterId;
  /** "left hand in torso", "right forearm in head", "pointing paw over the chin". */
  readonly what: string;
  /** The deepest of it, metres. */
  readonly depth: number;
  /** How much of that limb is in there, 0 to 1. */
  readonly share: number;
  /** Seconds into the clip. */
  readonly at: number;
}

const CELL_M = 0.01;
/** Fur against fur: a point less far in than this is only touching. */
const TOUCHING_M = 0.012;
/** Points of skin asked about on the two forearms and paws together. */
const POINTS = 220;
const MOST_STEPS = 24;

const IN_HEAD = /Head/;
const IN_TRUNK = /Hips|Spine|Neck|Shoulder/;

/** The sum a loop needs from an index known to be inside the array. */
const at = <T>(list: ArrayLike<T>, i: number): T => {
  const value = list[i];
  if (value === undefined) throw new Error(`nothing at ${String(i)}`);
  return value;
};

interface Skin {
  readonly mesh: SkinnedMesh;
  /** Every vertex as built, in the mesh's own units, and the bone that has most of it. */
  readonly points: readonly Vector3[];
  readonly boneOf: Int32Array;
  readonly names: readonly string[];
  /** Metres to one of the mesh's units. */
  readonly unit: number;
}

interface Filled {
  readonly low: Vector3;
  readonly size: readonly [number, number, number];
  /** Cells to the outside, 0 outside him; and the bone each cell goes with. */
  readonly deep: Float32Array;
  readonly bone: Int16Array;
}

/** Fills him in: a cell is inside where the rays along most of the axes that can say so agree. */
function fill(skin: Skin): Filled {
  const { points, mesh, unit, boneOf } = skin;
  const cell = CELL_M / unit;
  const low = new Vector3(Infinity, Infinity, Infinity);
  const high = low.clone().negate();
  for (const p of points) {
    low.min(p);
    high.max(p);
  }
  low.subScalar(cell * 2);
  high.addScalar(cell * 2);
  const size: [number, number, number] = [
    Math.ceil((high.x - low.x) / cell),
    Math.ceil((high.y - low.y) / cell),
    Math.ceil((high.z - low.z) / cell),
  ];
  const [nx, ny, nz] = size;
  const index = (x: number, y: number, z: number): number => (z * ny + y) * nx + x;
  const { index: faces } = mesh.geometry;
  if (faces === null) throw new Error('a skin with no faces');
  const inside = new Int8Array(nx * ny * nz);
  const asked = new Int8Array(nx * ny * nz);
  for (const axis of [0, 1, 2] as const) {
    const u = (axis + 1) % 3;
    const v = (axis + 2) % 3;
    const nu = at(size, u);
    const nv = at(size, v);
    const depth = at(size, axis);
    const lowU = low.getComponent(u);
    const lowV = low.getComponent(v);
    const hits: { z: number; way: number }[][] = Array.from({ length: nu * nv }, () => []);
    for (let t = 0; t < faces.count; t += 3) {
      const a = at(points, faces.getX(t));
      const b = at(points, faces.getX(t + 1));
      const c = at(points, faces.getX(t + 2));
      const [au, bu, cu] = [a.getComponent(u), b.getComponent(u), c.getComponent(u)];
      const [av, bv, cv] = [a.getComponent(v), b.getComponent(v), c.getComponent(v)];
      const area = (bu - au) * (cv - av) - (cu - au) * (bv - av);
      if (Math.abs(area) < 1e-14) continue;
      const u0 = Math.max(0, Math.floor((Math.min(au, bu, cu) - lowU) / cell - 0.5));
      const u1 = Math.min(nu - 1, Math.ceil((Math.max(au, bu, cu) - lowU) / cell));
      const v0 = Math.max(0, Math.floor((Math.min(av, bv, cv) - lowV) / cell - 0.5));
      const v1 = Math.min(nv - 1, Math.ceil((Math.max(av, bv, cv) - lowV) / cell));
      for (let j = v0; j <= v1; j += 1)
        for (let i = u0; i <= u1; i += 1) {
          const pu = lowU + (i + 0.5) * cell;
          const pv = lowV + (j + 0.5) * cell;
          const wa = ((bu - pu) * (cv - pv) - (cu - pu) * (bv - pv)) / area;
          const wb = ((cu - pu) * (av - pv) - (au - pu) * (cv - pv)) / area;
          const wc = 1 - wa - wb;
          if (wa < 0 || wb < 0 || wc < 0) continue;
          at(hits, j * nu + i).push({
            z: wa * a.getComponent(axis) + wb * b.getComponent(axis) + wc * c.getComponent(axis),
            way: area > 0 ? 1 : -1,
          });
        }
    }
    const where: [number, number, number] = [0, 0, 0];
    for (let j = 0; j < nv; j += 1)
      for (let i = 0; i < nu; i += 1) {
        const ray = at(hits, j * nu + i);
        /* A ray that goes in and never comes out has met a hole, and says nothing. */
        if (ray.reduce((sum, hit) => sum + hit.way, 0) !== 0) continue;
        ray.sort((p, q) => p.z - q.z);
        let turns = 0;
        let next = 0;
        for (let k = 0; k < depth; k += 1) {
          const z = low.getComponent(axis) + (k + 0.5) * cell;
          for (let hit = ray[next]; hit !== undefined && hit.z < z; hit = ray[next]) {
            turns += hit.way;
            next += 1;
          }
          where[axis] = k;
          where[u] = i;
          where[v] = j;
          const here = index(...where);
          asked[here] = at(asked, here) + 1;
          if (turns !== 0) inside[here] = at(inside, here) + 1;
        }
      }
  }
  const deep = new Float32Array(inside.length);
  for (let i = 0; i < deep.length; i += 1) deep[i] = at(inside, i) * 2 > at(asked, i) ? 1e3 : 0;
  measureDepth(deep, size);
  return { low, size, deep, bone: nearestBone(points, boneOf, low, cell, size) };
}

/** Turns "inside" into cells to the outside: one pass each way over the box. */
function measureDepth(deep: Float32Array, [nx, ny, nz]: Filled['size']): void {
  const index = (x: number, y: number, z: number): number => (z * ny + y) * nx + x;
  const before = [-1, 0, 1].flatMap((dx) =>
    [-1, 0, 1].flatMap((dy) =>
      [-1, 0]
        .filter((dz) => dz < 0 || dy < 0 || (dy === 0 && dx < 0))
        .map((dz) => ({ dx, dy, dz, far: Math.hypot(dx, dy, dz) })),
    ),
  );
  for (const way of [1, -1])
    for (let c = 0; c < nz; c += 1)
      for (let b = 0; b < ny; b += 1)
        for (let a = 0; a < nx; a += 1) {
          const x = way > 0 ? a : nx - 1 - a;
          const y = way > 0 ? b : ny - 1 - b;
          const z = way > 0 ? c : nz - 1 - c;
          let least = at(deep, index(x, y, z));
          if (least === 0) continue;
          for (const { dx, dy, dz, far } of before) {
            const [i, j, k] = [x + dx * way, y + dy * way, z + dz * way];
            const out = i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz;
            least = Math.min(least, out ? 1 : at(deep, index(i, j, k)) + far);
          }
          deep[index(x, y, z)] = least;
        }
}

/** Which bone each cell goes with: that of the skin nearest it, spread inwards. */
function nearestBone(
  points: readonly Vector3[],
  boneOf: Int32Array,
  low: Vector3,
  cell: number,
  [nx, ny, nz]: Filled['size'],
): Int16Array {
  const bone = new Int16Array(nx * ny * nz).fill(-1);
  let edge: number[] = [];
  points.forEach((p, i) => {
    const x = Math.floor((p.x - low.x) / cell);
    const y = Math.floor((p.y - low.y) / cell);
    const z = Math.floor((p.z - low.z) / cell);
    const here = (z * ny + y) * nx + x;
    if (bone[here] !== -1) return;
    bone[here] = at(boneOf, i);
    edge.push(here);
  });
  while (edge.length > 0) {
    const next: number[] = [];
    for (const here of edge)
      for (const step of [1, -1, nx, -nx, nx * ny, -nx * ny]) {
        const there = here + step;
        if (bone[there] !== -1) continue;
        bone[there] = at(bone, here);
        next.push(there);
      }
    edge = next;
  }
  return bone;
}

/** The point of the skin asked about, and the limb it is on. */
interface Asked {
  readonly vertex: number;
  readonly limb: string;
  readonly elbow: boolean;
}

export interface ArmsCheck {
  readonly who: CharacterId;
  /**
   * Every limb that goes into him in a clip, at its worst: in the clip's own
   * mood, or in `mood`.
   */
  sweep(clip: AuthoredClip, mood?: string): Buried[];
}

/** The clips a body plays: all of them, and of the ways to stand only his own. */
export function clipsOf(who: CharacterId): readonly AuthoredClip[] {
  return AUTHORED_CLIPS.filter((name) => !name.startsWith('stand') || standClipFor(who) === name);
}

/** Fills one body in, ready to be asked about clip after clip. */
export async function armsCheck(who: CharacterId, model: string): Promise<ArmsCheck> {
  const gltf = await loadFile(model);
  mendWeights(gltf.scene);
  const clips = authoredClips(gltf.scene, gltf.animations);
  const scene = cloneSkeleton(gltf.scene);
  const wrapper = new Group();
  wrapper.add(scene);
  const root = new Group();
  root.add(wrapper);
  const mixer = new AnimationMixer(scene);
  const idle = gltf.animations.find(({ name }) => name === 'idle');
  if (idle === undefined) throw new Error(`${who} has no idle`);
  const stood = mixer.clipAction(idle).play();
  mixer.setTime(0);
  root.updateMatrixWorld(true);
  applyNormalisation(wrapper, measureNormalisation(wrapper));
  root.updateMatrixWorld(true);
  const life = resolveLifeRig(scene, scene, LOOK_SCALE[who] ?? 1);
  const clipPose = new ClipPose(scene);

  const skin = readSkin(scene);
  stood.stop();
  const { mesh, points, boneOf, names, unit } = skin;
  const { bones, boneInverses } = mesh.skeleton;
  const filled = fill(skin);
  const [nx, ny, nz] = filled.size;
  const cell = CELL_M / unit;
  const joint = (name: string): Vector3 => {
    const i = names.indexOf(`mixamorig${name}`);
    return new Vector3()
      .setFromMatrixPosition(at(boneInverses, i).clone().invert())
      .applyMatrix4(mesh.bindMatrix.clone().invert());
  };
  const nameOf = (vertex: number): string => at(names, at(boneOf, vertex));
  const onBone = (pattern: RegExp): number[] =>
    points.flatMap((_, i) => (pattern.test(nameOf(i)) ? [i] : []));

  const lower = onBone(/ForeArm|Hand/);
  const every = Math.max(1, Math.floor(lower.length / POINTS));
  const asked: Asked[] = lower
    .filter((_, i) => i % every === 0)
    .map((vertex) => {
      const name = nameOf(vertex);
      const side = name.includes('Left') ? 'left' : 'right';
      return {
        vertex,
        limb: `${side} ${name.includes('ForeArm') ? 'forearm' : 'hand'}`,
        elbow: false,
      };
    });
  /* The elbow end of the upper arm, which only the head can be in the way of. */
  for (const side of ['Left', 'Right']) {
    const elbow = joint(`${side}ForeArm`);
    const near = joint(`${side}Arm`).distanceTo(elbow) * 0.5;
    onBone(new RegExp(`${side}Arm`))
      .filter((i) => at(points, i).distanceTo(elbow) < near)
      .filter((_, i) => i % 3 === 0)
      .forEach((vertex) =>
        asked.push({ vertex, limb: `${side.toLowerCase()} elbow`, elbow: true }),
      );
  }
  const onLimb = new Map<string, number>();
  for (const { limb } of asked) onLimb.set(limb, (onLimb.get(limb) ?? 0) + 1);

  const solid = names.flatMap((name, i) => (IN_HEAD.test(name) || IN_TRUNK.test(name) ? [i] : []));
  const head = names.indexOf('mixamorigHead');
  const chestBone = names.indexOf('mixamorigSpine2');
  const { chin, chest } = faceMarks(skin, head, chestBone, joint('Head'), joint('Spine2'));
  const pointer = onBone(/RightHand$/);

  const weights = mesh.geometry.getAttribute('skinWeight') as BufferAttribute;
  const joints = mesh.geometry.getAttribute('skinIndex') as BufferAttribute;
  const carry = bones.map(() => new Matrix4());
  const back = bones.map(() => new Matrix4());
  const part = new Vector3();
  const local = new Vector3();
  const drawn = (vertex: number, into: Vector3): Vector3 => {
    into.set(0, 0, 0);
    for (let k = 0; k < 4; k += 1) {
      const weight = weights.getComponent(vertex, k);
      if (weight === 0) continue;
      part.copy(at(points, vertex)).applyMatrix4(at(carry, joints.getComponent(vertex, k)));
      into.addScaledVector(part, weight);
    }
    return into;
  };
  /** How deep a point in the world is in the part of him this bone carries. */
  const depthIn = (bone: number, point: Vector3): number => {
    local.copy(point).applyMatrix4(at(back, bone)).sub(filled.low).divideScalar(cell).floor();
    const { x, y, z } = local;
    if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) return 0;
    const here = (z * ny + y) * nx + x;
    return filled.bone[here] === bone ? at(filled.deep, here) * CELL_M : 0;
  };

  const sweep = (clip: AuthoredClip, mood?: string): Buried[] => {
    const track = clips.find(({ name }) => name === clip);
    if (track === undefined) throw new Error(`${who} has no clip ${clip}`);
    const lifeState = createLifeState(who.length * 7919);
    const action = mixer.clipAction(track).reset().play();
    action.paused = true;
    const worst = new Map<string, Buried>();
    const note = (
      what: string,
      depth: number,
      share: number,
      seconds: number,
      by: number,
    ): void => {
      const was = worst.get(what);
      if (was === undefined || by > (what.startsWith('pointing') ? was.depth : was.share))
        worst.set(what, { clip, mood: mood ?? null, who, what, depth, share, at: seconds });
    };
    const steps = Math.min(MOST_STEPS, Math.max(8, Math.ceil(track.duration / 0.15)));
    const point = new Vector3();
    for (let step = 0; step <= steps; step += 1) {
      const seconds = Math.min(track.duration - 1e-3, (track.duration * step) / steps);
      action.time = seconds;
      mixer.update(0);
      clipPose.take();
      /* The mood goes over a clip in the game, and is most of what goes wrong. */
      const posture = EXPRESSION_POSTURE[mood ?? clipFace(clip, seconds) ?? 'neutral'] ?? null;
      const lookAt = { yaw: 0, pitch: 0 };
      const atRest = isStandClip(track.name);
      applyLife(life, lifeState, { delta: 0, speed: 0, moving: 0, posture, lookAt, atRest });
      root.updateMatrixWorld(true);
      clipPose.keep();
      bones.forEach((bone, i) => {
        at(carry, i)
          .multiplyMatrices(bone.matrixWorld, at(boneInverses, i))
          .multiply(mesh.bindMatrix);
      });
      for (const bone of solid) at(back, bone).copy(at(carry, bone)).invert();
      const now = new Map<string, { count: number; deep: number }>();
      for (const { vertex, limb, elbow } of asked) {
        drawn(vertex, point);
        const into = new Map<string, number>();
        for (const bone of solid) {
          const inHead = IN_HEAD.test(at(names, bone));
          if (elbow && !inHead) continue;
          const depth = depthIn(bone, point);
          const what = `${limb} in ${inHead ? 'head' : 'torso'}`;
          if (depth > TOUCHING_M) into.set(what, Math.max(depth, into.get(what) ?? 0));
        }
        for (const [what, depth] of into) {
          const so = now.get(what) ?? { count: 0, deep: 0 };
          now.set(what, { count: so.count + 1, deep: Math.max(so.deep, depth) });
        }
      }
      for (const [what, { count, deep }] of now) {
        const share = count / (onLimb.get(what.split(' in ')[0] ?? '') ?? 1);
        note(what, deep, share, seconds, share);
      }
      if (clip.includes('point')) {
        const paw = new Vector3();
        for (const vertex of pointer) paw.add(drawn(vertex, point));
        paw.divideScalar(Math.max(1, pointer.length));
        const over = paw.y - part.copy(chin).applyMatrix4(at(carry, head)).y;
        const behind = part.copy(chest).applyMatrix4(at(carry, chestBone)).z - paw.z;
        if (over > 0) note('pointing paw over the chin', over, 1, seconds, over);
        if (behind > 0) note('pointing paw behind the chest', behind, 1, seconds, behind);
      }
    }
    action.stop();
    return [...worst.values()];
  };
  return { who, sweep };
}

/** The bigger of his skins as built, once he stands at his own size. */
function readSkin(scene: Group['children'][number]): Skin {
  let found: SkinnedMesh | null = null;
  scene.traverse((child) => {
    if (!(child instanceof SkinnedMesh)) return;
    const mesh = child as SkinnedMesh;
    const { count } = mesh.geometry.getAttribute('position');
    if (found === null || count > found.geometry.getAttribute('position').count) found = mesh;
  });
  const mesh = found as SkinnedMesh | null;
  if (mesh === null) throw new Error('no skin');
  const place = mesh.geometry.getAttribute('position');
  const weights = mesh.geometry.getAttribute('skinWeight');
  const joints = mesh.geometry.getAttribute('skinIndex');
  const names = mesh.skeleton.bones.map(({ name }) => name.replace(/:/g, ''));
  const boneOf = new Int32Array(place.count);
  const points: Vector3[] = [];
  for (let i = 0; i < place.count; i += 1) {
    let most = 0;
    for (let k = 1; k < 4; k += 1)
      if (weights.getComponent(i, k) > weights.getComponent(i, most)) most = k;
    boneOf[i] = joints.getComponent(i, most);
    points.push(new Vector3().fromBufferAttribute(place, i));
  }
  const head = names.indexOf('mixamorigHead');
  const unit = new Matrix4()
    .multiplyMatrices(
      at(mesh.skeleton.bones, head).matrixWorld,
      at(mesh.skeleton.boneInverses, head),
    )
    .multiply(mesh.bindMatrix)
    .getMaxScaleOnAxis();
  return { mesh, points, boneOf, names, unit };
}

/** His chin, the lowest of the front of his face; and the front of him at his breastbone. */
function faceMarks(
  { points, boneOf, names, unit }: Skin,
  head: number,
  chestBone: number,
  headAt: Vector3,
  chestAt: Vector3,
): { chin: Vector3; chest: Vector3 } {
  const face = points.filter(
    (p, i) => boneOf[i] === head && Math.abs(p.x - headAt.x) * unit < 0.04,
  );
  const front = Math.max(...face.map(({ z }) => z));
  const chin = new Vector3(headAt.x, Infinity, 0);
  for (const p of face) if (p.z > headAt.z + (front - headAt.z) * 0.6 && p.y < chin.y) chin.copy(p);
  const chest = chestAt.clone();
  points.forEach((p, i) => {
    if (!IN_TRUNK.test(at(names, at(boneOf, i))) || chestBone < 0) return;
    if (Math.abs(p.x - chestAt.x) * unit < 0.06 && Math.abs(p.y - chestAt.y) * unit < 0.04)
      chest.z = Math.max(chest.z, p.z);
  });
  return { chin, chest };
}
