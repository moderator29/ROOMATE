/**
 * The far crowd, baked: every model on the street posed once on load and
 * played back as a flipbook, so the whole street is one draw call.
 *
 * A skinned figure costs a draw call and a skeleton of its own, and a
 * street holds two hundred of them. So beyond the nearest few, each person
 * is the far copy of their model (`tools/roster/make-crowd-lod.ts`: about
 * eleven hundred triangles and a 256 px texture) posed here into a handful
 * of frames — standing, sitting, and the walk cut into `walkFrames` — with
 * the life layer's arm swing and bounce baked into the walk.
 *
 * The frames go into float textures and one `InstancedMesh` reads them in
 * its vertex shader: each instance says which model it is and which two
 * frames to blend, and the shader fetches its own triangle's corners. A
 * figure with fewer triangles than the largest is padded with corners that
 * collapse to a point, which the rasteriser discards for nothing.
 *
 * Adding a species costs this tier no draw call at all: a townsperson is
 * one more model in the same atlas and the same flipbook, drawn in the
 * same single instanced call as the raccoons. That is what made the mixed
 * street affordable.
 *
 * What the art matches: the cast's and the townsfolk's own models and
 * textures, unchanged, lit by the same matte Lambert the street's props
 * use.
 */

import {
  AnimationMixer,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DataTexture,
  DynamicDrawUsage,
  FloatType,
  InstancedBufferAttribute,
  MathUtils,
  MeshLambertMaterial,
  NearestFilter,
  type Quaternion,
  RGBAFormat,
  RedFormat,
  SRGBColorSpace,
  SkinnedMesh,
  Vector3,
  type AnimationClip,
  type Material,
  type Object3D,
  type Texture,
} from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { CROWD_LOD, CYCLING, MOVEMENT, REST, SIT_POSE, type CrowdModelId } from '@roomate/content';
import { joinFamily } from '../../render/foundation/shaderFamily.ts';
import { applyLife, applySit, createLifeState, resolveLifeRig } from '../../scene/motionLife.ts';
import { tuckedPositions } from '../../scene/furLife.ts';
import { bendLegs, findLegs, readSoles, type Leg, type Sole } from '../../scene/seatedLegs.ts';
import { findBone } from '../../scene/studio/idlePose.ts';
import { applyRide, hipOf, legLengthOf } from '../../scene/ridePose.ts';
import { NO_LEGS, solesAt, type LegMeasure } from './perch.ts';

/** Texels a row in every data texture. 1024 is safe on every WebGL 2 device. */
const ROW = 1024;

/**
 * Where each pose lives in a model's run of frames. The riders (`RIDERS`)
 * carry the pedal stroke cut into `CYCLING.rideFrames` after the walk, and
 * one more frame stopped with a foot on the road.
 */
export const FRAME = {
  idle: 0,
  sit: 1,
  walk: 2,
  ride: 2 + CROWD_LOD.walkFrames,
  footDown: 2 + CROWD_LOD.walkFrames + CYCLING.rideFrames,
} as const;

/**
 * The models that ride bikes. A few, not all: each rider's pedal stroke is
 * more flipbook to hold, and six faces on bikes is a street of cyclists.
 */
export const RIDERS: readonly CrowdModelId[] = [
  'student',
  'musician',
  'techbro',
  'influencer',
  'caretaker',
  'banker',
];

/**
 * A rider measured on the bike, in the far figure's units (standing
 * height 1, feet at 0): where the hips are, and the leg the bike is built
 * to. Lowered by `drop` with a foot down.
 */
export interface RideFit {
  readonly hipUp: number;
  readonly hipForward: number;
  readonly leg: number;
  readonly drop: number;
}

/** A model measured standing: what makes it one unit tall with its feet at 0. */
export interface ModelMeasure {
  readonly centre: Vector3;
  readonly height: number;
  /** Where the seat meets a sitter, as a fraction of standing height. */
  readonly seat: number;
  /** How far ahead of the spot he is given his hips come when he sits, the same share. */
  readonly ahead: number;
  /** And how far to his left: a tail out to one side puts the model's middle beside his body. */
  readonly aside: number;
  /** His ankles over his soles as he stands, the same share. */
  readonly ankle: number;
  /** What he has to reach the floor with from a seat. */
  readonly leg: LegMeasure;
}

/**
 * The far figure again, thinned (`tools/roster/make-crowd-lod.ts`): the same
 * points, frames, atlas and flipbook, two hundred triangles instead of
 * eleven hundred. For the people furthest off, thirty pixels tall and less.
 */
export interface FarLite {
  readonly geometry: BufferGeometry;
  readonly material: MeshLambertMaterial;
  readonly bakeAttribute: InstancedBufferAttribute;
  readonly trianglesPerFigure: number;
}

export interface FarBake {
  /** What it is drawn from, for sending ahead of the frame that needs it. */
  readonly textures: readonly Texture[];
  /** Which of the models are in it yet. */
  readonly here: readonly boolean[];
  /** Present when asked for: see `FarLite`. */
  readonly lite: FarLite | null;
  readonly geometry: BufferGeometry;
  readonly material: MeshLambertMaterial;
  /** Per instance: model, frame A, frame B, `packed` blend. Written every frame. */
  readonly bakeAttribute: InstancedBufferAttribute;
  readonly seat: readonly number[];
  /** See `ModelMeasure.ahead`. */
  readonly ahead: readonly number[];
  /** See `ModelMeasure.aside`. */
  readonly aside: readonly number[];
  /** See `ModelMeasure.leg`. */
  readonly leg: readonly LegMeasure[];
  /** Seconds in each model's walk clip, so the flipbook plays at its pace. */
  readonly walkSeconds: readonly number[];
  /** By model, for the riders; null for a model with no pedal stroke. */
  readonly ride: readonly (RideFit | null)[];
  readonly trianglesPerFigure: number;
  /** GPU bytes held by the flipbook's data textures and the atlas. */
  readonly textureBytes: number;
  dispose(): void;
}

function skinnedIn(root: Object3D): SkinnedMesh | undefined {
  let found: SkinnedMesh | undefined;
  root.traverse((child) => {
    if (found === undefined && child instanceof SkinnedMesh) found = child;
  });
  return found;
}

const numbers = (list: unknown): readonly number[] =>
  Array.isArray(list) ? list.filter((v): v is number => typeof v === 'number') : [];

/**
 * The figure for the people furthest off, as the file carries it
 * (`tools/roster/thinFigure.ts`): each corner's point, and the point it takes
 * its colour from.
 */
export function thinOf(mesh: Object3D): {
  readonly at: readonly number[];
  readonly skin: readonly number[];
} {
  const { lite } = mesh.userData as { readonly lite?: { at?: unknown; skin?: unknown } };
  return { at: numbers(lite?.at), skin: numbers(lite?.skin) };
}

/**
 * The thinned figure as corners into the model's points, and the points it
 * needs besides them: none where the two of a corner are one place that a
 * seam of the texture has split.
 */
export function skinned(
  { at, skin }: ReturnType<typeof thinOf>,
  places: ArrayLike<number>,
): {
  readonly corners: readonly number[];
  readonly extra: readonly { readonly at: number; readonly skin: number }[];
} {
  const extra: { at: number; skin: number }[] = [];
  const known = new Map<string, number>();
  const corners = at.map((v, c) => {
    const from = skin[c] ?? v;
    if (places[from] === places[v]) return from;
    const key = `${v},${from}`;
    const have = known.get(key);
    if (have !== undefined) return have;
    const made = places.length + extra.length;
    known.set(key, made);
    extra.push({ at: v, skin: from });
    return made;
  });
  return { corners, extra };
}

function clipNamed(gltf: GLTF, name: string): AnimationClip | undefined {
  return gltf.animations.find((clip) => clip.name === name);
}

const at = new Vector3();

/**
 * Poses a model's own skeleton. `after` runs once the clip is applied, to bend
 * whatever the clip did; it returns a rise in the model's units.
 */
function pose(
  root: Object3D,
  mixer: AnimationMixer,
  clip: AnimationClip | undefined,
  time: number,
  after?: () => number,
): number {
  mixer.stopAllAction();
  if (clip !== undefined) {
    const action = mixer.clipAction(clip);
    action.reset().play();
    action.time = time;
    mixer.update(0);
  }
  root.updateMatrixWorld(true);
  const rise = after?.() ?? 0;
  root.updateMatrixWorld(true);
  return rise;
}

/** Poses it, and reads its skinned vertices back in the model's space, `after`'s rise on each. */
function posed(
  root: Object3D,
  mesh: SkinnedMesh,
  mixer: AnimationMixer,
  clip: AnimationClip | undefined,
  time: number,
  after?: () => number,
): Float32Array {
  const rise = pose(root, mixer, clip, time, after);
  const count = mesh.geometry.getAttribute('position').count;
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    mesh.getVertexPosition(i, at).applyMatrix4(mesh.matrixWorld);
    out[i * 3] = at.x;
    out[i * 3 + 1] = at.y + rise;
    out[i * 3 + 2] = at.z;
  }
  return out;
}

function measureOf(standing: Float32Array): { centre: Vector3; height: number } {
  let minY = Infinity;
  let maxY = -Infinity;
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < standing.length; i += 3) {
    const x = standing[i] ?? 0;
    const y = standing[i + 1] ?? 0;
    const z = standing[i + 2] ?? 0;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
    minZ = Math.min(minZ, z);
    maxZ = Math.max(maxZ, z);
  }
  return {
    centre: new Vector3((minX + maxX) / 2, minY, (minZ + maxZ) / 2),
    height: Math.max(1e-4, maxY - minY),
  };
}

/**
 * The soles with their toes read off the foot itself, stood flat on `floorY`.
 * A bone says roughly where the toes end, and a rounded toe comes down less
 * than a corner there would: that left him 2 cm over the paving.
 */
function toesRead(
  mesh: SkinnedMesh,
  legs: readonly Leg[],
  soles: readonly Sole[],
  floorY: number,
): readonly Sole[] {
  const joints = mesh.geometry.getAttribute('skinIndex');
  const weights = mesh.geometry.getAttribute('skinWeight');
  const down = REST.seat.feet.reach.tipToes * MathUtils.DEG2RAD;
  return soles.map((sole, which) => {
    const foot = legs[which]?.foot;
    if (foot === undefined) return sole;
    const own = new Set<Object3D>();
    foot.traverse((bone) => own.add(bone));
    const held = mesh.skeleton.bones.map((bone) => own.has(bone));
    const ankle = foot.getWorldPosition(new Vector3());
    let lowest = -Infinity;
    for (let i = 0; i < joints.count; i += 1) {
      let share = 0;
      for (let k = 0; k < 4; k += 1)
        if (held[joints.getComponent(i, k)] === true) share += weights.getComponent(i, k);
      if (share < 0.5) continue;
      mesh.getVertexPosition(i, at).applyMatrix4(mesh.matrixWorld);
      lowest = Math.max(
        lowest,
        (at.z - ankle.z) * Math.sin(down) + (ankle.y - at.y) * Math.cos(down),
      );
    }
    if (lowest === -Infinity) return sole;
    return { ...sole, reach: Math.max(0, (lowest - (ankle.y - floorY)) / Math.sin(down)) };
  });
}

/** Where a sitter's hips are, and a stander's ankles, as shares of his height. */
function seatOf(
  root: Object3D,
  mesh: SkinnedMesh,
  mixer: AnimationMixer,
  { centre, height }: Pick<ModelMeasure, 'centre' | 'height'>,
  idle?: AnimationClip,
): Pick<ModelMeasure, 'seat' | 'ahead' | 'aside' | 'ankle' | 'leg'> {
  const rig = resolveLifeRig(root);
  const out = { seat: 0.3, ahead: 0, aside: 0, ankle: 0, leg: NO_LEGS };
  const legs = findLegs((name) => findBone(root, name));
  pose(root, mixer, idle, 0, () => {
    const foot = rig.foot[0];
    if (foot !== undefined) out.ankle = (foot.getWorldPosition(at).y - centre.y) / height;
    const [near] = legs;
    if (near !== undefined) {
      const knee = near.shin.getWorldPosition(new Vector3());
      out.leg = {
        thigh: near.thigh.getWorldPosition(at).distanceTo(knee) / height,
        shin: near.foot.getWorldPosition(at).distanceTo(knee) / height + out.ankle,
        rear: 0,
        soles: solesAt(toesRead(mesh, legs, readSoles(legs, root), centre.y), 1 / height),
      };
    }
    applySit(rig, 1);
    const [left, right] = rig.thigh;
    if (left === undefined || right === undefined) return 0;
    left.getWorldPosition(at);
    out.seat = (at.y - centre.y) / height - SIT_POSE.seatBelowHip;
    const [x, z] = [at.x, at.z];
    right.getWorldPosition(at);
    out.ahead = ((z + at.z) / 2 - centre.z) / height;
    out.leg = { ...out.leg, rear: Math.abs(z - at.z) / 2 / height };
    out.aside = ((x + at.x) / 2 - centre.x) / height;
    return 0;
  });
  return out;
}

const measured = new WeakMap<GLTF, ModelMeasure>();

/**
 * A model measured standing and sitting, once per file. The near crowd
 * uses it to stand a full model on the paving at the right height; the
 * bake below uses its own copy for the far one.
 */
export function measureModel(gltf: GLTF): ModelMeasure {
  const known = measured.get(gltf);
  if (known !== undefined) return known;
  /* Posed on a copy: the file's own scene is what every rig clones its rest
     pose from, the player's included, and must not be left sitting down. */
  const root = cloneSkeleton(gltf.scene);
  const mesh = skinnedIn(root);
  if (mesh === undefined) {
    const fallback = {
      centre: new Vector3(),
      height: 1,
      seat: 0.4,
      ahead: 0,
      aside: 0,
      ankle: 0,
      leg: NO_LEGS,
    };
    measured.set(gltf, fallback);
    return fallback;
  }
  const mixer = new AnimationMixer(root);
  const idle = clipNamed(gltf, 'idle');
  const { centre, height } = measureOf(posed(root, mesh, mixer, idle, 0));
  const sat = seatOf(root, mesh, mixer, { centre, height }, idle);
  mixer.stopAllAction();
  const result = { centre, height, ...sat };
  measured.set(gltf, result);
  return result;
}

function imageOf(texture: Texture | null | undefined): CanvasImageSource | null {
  const image: unknown = texture?.image;
  if (image instanceof ImageBitmap) return image;
  if (typeof HTMLImageElement !== 'undefined' && image instanceof HTMLImageElement) return image;
  if (typeof HTMLCanvasElement !== 'undefined' && image instanceof HTMLCanvasElement) return image;
  return null;
}

function mapOf(mesh: SkinnedMesh): Texture | null {
  const material: Material | Material[] = mesh.material;
  const first = Array.isArray(material) ? material[0] : material;
  if (first === undefined || !('map' in first)) return null;
  const map: unknown = first.map;
  return map !== null && typeof map === 'object' && 'isTexture' in map ? (map as Texture) : null;
}

const nearMaps = new WeakMap<GLTF, Texture>();

/**
 * A model's texture cut down for the near crowd, once per file. The files
 * carry 1024 px; a passer-by is never more than a few hundred pixels tall,
 * so the street uploads a quarter of the texels and the original is never
 * sent to the GPU from here.
 */
export function nearMap(gltf: GLTF): Texture | null {
  const known = nearMaps.get(gltf);
  if (known !== undefined) return known;
  const mesh = skinnedIn(gltf.scene);
  const image = mesh === undefined ? null : imageOf(mapOf(mesh));
  if (image === null) return null;
  const size = CROWD_LOD.nearTexturePx;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  canvas.getContext('2d')?.drawImage(image, 0, 0, size, size);
  const texture = new CanvasTexture(canvas);
  texture.flipY = false;
  texture.colorSpace = SRGBColorSpace;
  nearMaps.set(gltf, texture);
  return texture;
}

function dataTexture(data: Float32Array, format: typeof RGBAFormat | typeof RedFormat) {
  const channels = format === RGBAFormat ? 4 : 1;
  const rows = Math.max(1, Math.ceil(data.length / channels / ROW));
  const padded = new Float32Array(rows * ROW * channels);
  padded.set(data);
  const texture = new DataTexture(padded, ROW, rows, format, FloatType);
  texture.minFilter = NearestFilter;
  texture.magFilter = NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return { texture, bytes: padded.byteLength };
}

interface ModelFrames {
  readonly frames: Float32Array[];
  readonly normals: Float32Array[];
  readonly uv: Float32Array;
  readonly index: ArrayLike<number>;
  /** The thinned figure's corners, into the same points. */
  readonly thin: readonly number[];
  readonly seat: number;
  readonly ahead: number;
  readonly aside: number;
  readonly leg: LegMeasure;
  readonly walkSeconds: number;
  readonly ride: RideFit | null;
}

/**
 * For each point, the first one standing in the same place. The files split
 * a point wherever the texture has a seam, so one corner of a cheek is up to
 * five points, and each lit by its own triangles alone it is five facets.
 */
export function placesOf(positions: ArrayLike<number>): Int32Array {
  const first = new Map<string, number>();
  const out = new Int32Array(positions.length / 3);
  for (let v = 0; v < out.length; v += 1) {
    const x = Math.round((positions[v * 3] ?? 0) * 1e5);
    const y = Math.round((positions[v * 3 + 1] ?? 0) * 1e5);
    const z = Math.round((positions[v * 3 + 2] ?? 0) * 1e5);
    const at = `${x},${y},${z}`;
    const known = first.get(at);
    out[v] = known ?? v;
    if (known === undefined) first.set(at, v);
  }
  return out;
}

/** The way each point faces: every triangle that meets at its place, by its size, seams or no seams. */
export function sharedNormals(
  positions: Float32Array,
  corners: ArrayLike<number>,
  places: Int32Array,
): Float32Array {
  /* Plain numbers throughout: this runs for every pose of every model as a place loads. */
  const sum = new Float32Array(positions.length);
  for (let c = 0; c + 2 < corners.length; c += 3) {
    const a = corners[c] ?? 0;
    const b = corners[c + 1] ?? 0;
    const d = corners[c + 2] ?? 0;
    const ax = positions[a * 3] ?? 0;
    const ay = positions[a * 3 + 1] ?? 0;
    const az = positions[a * 3 + 2] ?? 0;
    const ux = (positions[b * 3] ?? 0) - ax;
    const uy = (positions[b * 3 + 1] ?? 0) - ay;
    const uz = (positions[b * 3 + 2] ?? 0) - az;
    const vx = (positions[d * 3] ?? 0) - ax;
    const vy = (positions[d * 3 + 1] ?? 0) - ay;
    const vz = (positions[d * 3 + 2] ?? 0) - az;
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    for (let k = 0; k < 3; k += 1) {
      const to = (places[k === 0 ? a : k === 1 ? b : d] ?? 0) * 3;
      sum[to] = (sum[to] ?? 0) + nx;
      sum[to + 1] = (sum[to + 1] ?? 0) + ny;
      sum[to + 2] = (sum[to + 2] ?? 0) + nz;
    }
  }
  const out = new Float32Array(positions.length);
  for (let v = 0; v < places.length; v += 1) {
    const from = (places[v] ?? v) * 3;
    const x = sum[from] ?? 0;
    const y = sum[from + 1] ?? 0;
    const z = sum[from + 2] ?? 0;
    const long = Math.sqrt(x * x + y * y + z * z) || 1;
    out[v * 3] = x / long;
    out[v * 3 + 1] = y / long;
    out[v * 3 + 2] = z / long;
  }
  return out;
}

/** A model's poses, one to a step. */
function* framesOf(gltf: GLTF, rides: boolean): Generator<undefined, ModelFrames | null> {
  const root = cloneSkeleton(gltf.scene);
  const mesh = skinnedIn(root);
  if (mesh === undefined) return null;
  const mixer = new AnimationMixer(root);
  const idle = clipNamed(gltf, 'idle');
  const walk = clipNamed(gltf, 'walk');
  /* The file's own arrays in a shell of its own: between two steps nobody else may find him with his tail tucked. */
  const geometry = new BufferGeometry();
  for (const [name, values] of Object.entries(mesh.geometry.attributes))
    geometry.setAttribute(name, values);
  geometry.setIndex(mesh.geometry.index);
  mesh.geometry = geometry;
  const index = geometry.getIndex();
  const uvAttribute = geometry.getAttribute('uv');
  const count = geometry.getAttribute('position').count;

  const standing = posed(root, mesh, mixer, idle, 0);
  /* The skeleton as it stands, so every pose below starts from the same place
     whichever bones the clip happens to key. */
  const rest = new Map<Object3D, Quaternion>();
  root.traverse((bone) => rest.set(bone, bone.quaternion.clone()));
  const { centre, height } = measureOf(standing);
  const rig = resolveLifeRig(root);
  /* Sat as the near crowd sits: knees over the edge, and the tail up his back. */
  const legs = findLegs((name) => findBone(root, name));
  const upright = geometry.getAttribute('position');
  const tucked = tuckedPositions(mesh);
  if (tucked !== null) geometry.setAttribute('position', tucked);
  const sitting = posed(root, mesh, mixer, idle, 0, () => {
    applySit(rig, 1);
    root.updateMatrixWorld(true);
    bendLegs(legs, new Vector3(0, 0, 1), 1);
    return 0;
  });
  geometry.setAttribute('position', upright);
  yield undefined;
  const { seat, ahead, aside, leg } = seatOf(root, mesh, mixer, { centre, height }, idle);

  /* The walk, with the life layer's arms and rise baked in. Played through
     once first so the stride's width is known before a frame is kept. */
  const walkSeconds = walk?.duration ?? 1;
  const life = createLifeState(1);
  life.nextLook = Number.POSITIVE_INFINITY;
  const step = 1 / 30;
  const walkInput = { delta: step, speed: MOVEMENT.walkClipSpeed, moving: 1 };
  const walking: Float32Array[] = [];
  for (let pass = 0; pass < 2; pass += 1) {
    for (let f = 0; f < CROWD_LOD.walkFrames; f += 1) {
      const time = (f / CROWD_LOD.walkFrames) * walkSeconds;
      const alive = (): number => applyLife(rig, life, walkInput);
      if (pass === 0) pose(root, mixer, walk, time, alive);
      else {
        walking.push(posed(root, mesh, mixer, walk, time, alive));
        yield undefined;
      }
    }
  }

  /* On a bike: the pedal stroke, then stopped with a foot down. */
  const riding: Float32Array[] = [];
  let ride: RideFit | null = null;
  if (rides) {
    /* Sat on a saddle his tail goes up his back as on any seat: hung down, it swept the road. */
    if (tucked !== null) geometry.setAttribute('position', tucked);
    const hip = new Vector3();
    let leg = 0;
    for (let f = 0; f <= CYCLING.rideFrames; f += 1) {
      const footDown = f === CYCLING.rideFrames;
      const crank = footDown ? Math.PI * 0.2 : (f / CYCLING.rideFrames) * Math.PI * 2;
      let drop = 0;
      riding.push(
        posed(root, mesh, mixer, idle, 0, () => {
          for (const [bone, turn] of rest) bone.quaternion.copy(turn);
          root.updateMatrixWorld(true);
          drop = applyRide(rig, crank, footDown);
          if (f === 0) {
            leg = legLengthOf(rig);
            hipOf(rig, hip);
          }
          return -drop * legLengthOf(rig);
        }),
      );
      yield undefined;
      if (footDown) {
        ride = {
          hipUp: (hip.y - centre.y) / height,
          hipForward: (hip.z - centre.z) / height,
          leg: leg / height,
          drop: (drop * leg) / height,
        };
      }
    }
    geometry.setAttribute('position', upright);
  }
  mixer.stopAllAction();

  const frames = [standing, sitting, ...walking, ...riding].map((frame) => {
    for (let i = 0; i < frame.length; i += 3) {
      frame[i] = ((frame[i] ?? 0) - centre.x) / height;
      frame[i + 1] = ((frame[i + 1] ?? 0) - centre.y) / height;
      frame[i + 2] = ((frame[i + 2] ?? 0) - centre.z) / height;
    }
    return frame;
  });
  const uv = new Float32Array(count * 2);
  for (let i = 0; i < count; i += 1) {
    uv[i * 2] = uvAttribute === undefined ? 0 : uvAttribute.getX(i);
    uv[i * 2 + 1] = uvAttribute === undefined ? 0 : uvAttribute.getY(i);
  }
  const corners = index === null ? Array.from({ length: count }, (_, i) => i) : index.array;
  const bind = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1)
    bind.set([upright.getX(i), upright.getY(i), upright.getZ(i)], i * 3);
  const places = placesOf(bind);
  const { extra, corners: thin } = skinned(thinOf(mesh), places);
  /* A point more for each that stands at one and is coloured from another. */
  const longer = (of: Float32Array, each: number, from: 'at' | 'skin'): Float32Array => {
    const out = new Float32Array(of.length + extra.length * each);
    out.set(of);
    extra.forEach((one, i) => {
      const v = one[from] * each;
      out.set(of.subarray(v, v + each), of.length + i * each);
    });
    return out;
  };
  yield undefined;
  const normals: Float32Array[] = [];
  for (const frame of frames) {
    normals.push(longer(sharedNormals(frame, corners, places), 3, 'at'));
    yield undefined;
  }
  return {
    frames: frames.map((frame) => longer(frame, 3, 'at')),
    normals,
    uv: longer(uv, 2, 'skin'),
    index: corners,
    thin,
    seat,
    ahead,
    aside,
    leg,
    walkSeconds,
    ride,
  };
}

/** Each model's poses, once a session: working them out is most of what a crowd costs to start. */
const kept = new Map<CrowdModelId, ModelFrames | null>();

function* framesKept(gltf: GLTF, id: CrowdModelId): Generator<undefined, ModelFrames | null> {
  const known = kept.get(id);
  if (known !== undefined) return known;
  const made = yield* framesOf(gltf, RIDERS.includes(id));
  kept.set(id, made);
  return made;
}

/** All of it now, behind a door that is shut. */
function atOnce<T>(job: Generator<undefined, T>): T {
  for (;;) {
    const { done, value } = job.next();
    if (done === true) return value;
  }
}

/** The same work a pose at a time, for a crowd that comes in while he plays (`perf/inTurn.ts`). */
export function* poseInTurn(
  gltfs: readonly GLTF[],
  ids: readonly CrowdModelId[],
): Generator<undefined, void> {
  for (const [m, id] of ids.entries()) {
    const gltf = gltfs[m];
    if (gltf !== undefined) yield* framesKept(gltf, id);
    yield undefined;
  }
}

function atlasOf(gltfs: readonly (GLTF | undefined)[], cells: number): CanvasTexture {
  const cell = CROWD_LOD.farTexturePx;
  const canvas = document.createElement('canvas');
  canvas.width = cell * cells;
  canvas.height = cell * cells;
  const context = canvas.getContext('2d');
  gltfs.forEach((gltf, m) => {
    const mesh = gltf === undefined ? undefined : skinnedIn(gltf.scene);
    const image = mesh === undefined ? null : imageOf(mapOf(mesh));
    if (image === null || context === null) return;
    context.drawImage(image, (m % cells) * cell, Math.floor(m / cells) * cell, cell, cell);
  });
  const texture = new CanvasTexture(canvas);
  texture.flipY = false;
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Steps between a figure drawn whole and one not drawn. */
const SOLID_STEPS = 16;

/**
 * The blend between two frames, 0 to 1, with how solid the figure is, 0 to 1,
 * in the one number the attribute had left.
 */
export function packed(blend: number, solid: number): number {
  return blend + 2 * Math.round((1 - solid) * SOLID_STEPS);
}

const VERTEX_HEAD = /* glsl */ `
varying float vCrowdGone;
uniform highp sampler2D uCrowdPos;
uniform highp sampler2D uCrowdNormal;
uniform highp sampler2D uCrowdIndex;
uniform highp sampler2D uCrowdUv;
uniform float uCrowdBase[CROWD_MODELS];
uniform float uCrowdVerts[CROWD_MODELS];
uniform float uCrowdUvBase[CROWD_MODELS];
uniform float uCrowdCorners;
uniform float uCrowdCells;
attribute vec4 aBake;
ivec2 crowdAt( float i ) {
  int k = int( i + 0.5 );
  return ivec2( k % ${ROW}, k / ${ROW} );
}
`;

const VERTEX_FETCH = /* glsl */ `
float crowdSteps = floor( aBake.w * 0.5 );
float crowdBlend = aBake.w - crowdSteps * 2.0;
vCrowdGone = crowdSteps / ${SOLID_STEPS}.0;
int crowdModel = int( aBake.x + 0.5 );
float crowdVertex = texelFetch( uCrowdIndex, crowdAt( aBake.x * uCrowdCorners + position.x ), 0 ).r;
float crowdKeep = step( 0.0, crowdVertex );
crowdVertex = max( crowdVertex, 0.0 );
float crowdBase = uCrowdBase[ crowdModel ];
float crowdCount = uCrowdVerts[ crowdModel ];
float crowdA = crowdBase + aBake.y * crowdCount + crowdVertex;
float crowdB = crowdBase + aBake.z * crowdCount + crowdVertex;
vec3 crowdPosition = mix(
  texelFetch( uCrowdPos, crowdAt( crowdA ), 0 ).xyz,
  texelFetch( uCrowdPos, crowdAt( crowdB ), 0 ).xyz,
  crowdBlend
) * crowdKeep;
vec3 crowdNormal = normalize( mix(
  texelFetch( uCrowdNormal, crowdAt( crowdA ), 0 ).xyz,
  texelFetch( uCrowdNormal, crowdAt( crowdB ), 0 ).xyz,
  crowdBlend
) + vec3( 0.0, 1e-4, 0.0 ) );
vec2 crowdUv = texelFetch( uCrowdUv, crowdAt( uCrowdUvBase[ crowdModel ] + crowdVertex ), 0 ).xy;
#ifdef USE_MAP
  vec2 crowdCell = vec2( mod( aBake.x, uCrowdCells ), floor( aBake.x / uCrowdCells ) );
  vMapUv = ( crowdCell + clamp( crowdUv, 0.002, 0.998 ) ) / uCrowdCells;
#endif
`;

/** Going and coming, over a quarter of a second: the draw is opaque, so pixels are left out. */
const FRAGMENT_GONE = /* glsl */ `
if ( vCrowdGone > 0.0 && fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) < vCrowdGone ) discard;
`;

/** One figure's corners as a geometry: the corner number rides in position.x. */
function cornerGeometry(
  corners: number,
  capacity: number,
): {
  geometry: BufferGeometry;
  bakeAttribute: InstancedBufferAttribute;
} {
  const geometry = new BufferGeometry();
  const corner = new Float32Array(corners * 3);
  for (let c = 0; c < corners; c += 1) corner[c * 3] = c;
  geometry.setAttribute('position', new BufferAttribute(corner, 3));
  const bakeAttribute = new InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
  bakeAttribute.setUsage(DynamicDrawUsage);
  geometry.setAttribute('aBake', bakeAttribute);
  geometry.boundingSphere = null;
  return { geometry, bakeAttribute };
}

/**
 * Bakes the far copies of `ids`, in that order, into one instanced
 * figure. `gltfs[i]` is the far file of `ids[i]`; one not here yet keeps its place. With `thinned`,
 * also the figure for the people furthest off (`FarLite`), on the same frames.
 */
export function bakeFar(
  gltfs: readonly (GLTF | undefined)[],
  ids: readonly CrowdModelId[],
  capacity: number,
  thinned = false,
): FarBake {
  const models = ids.map((id, m) => {
    const gltf = gltfs[m];
    return gltf === undefined ? null : atOnce(framesKept(gltf, id));
  });
  const corners = Math.max(3, ...models.map((model) => model?.index.length ?? 0));
  const cells = Math.ceil(Math.sqrt(Math.max(1, ids.length)));

  const index = new Float32Array(ids.length * corners).fill(-1);
  const base: number[] = [];
  const verts: number[] = [];
  const uvBase: number[] = [];
  let positionTexels = 0;
  let uvTexels = 0;
  models.forEach((model) => {
    const count = model === null ? 0 : model.uv.length / 2;
    base.push(positionTexels);
    verts.push(count);
    uvBase.push(uvTexels);
    positionTexels += count * (model?.frames.length ?? 0);
    uvTexels += count;
  });
  const positions = new Float32Array(positionTexels * 4);
  const normals = new Float32Array(positionTexels * 4);
  const uvs = new Float32Array(uvTexels * 4);
  models.forEach((model, m) => {
    if (model === null) return;
    const count = verts[m] ?? 0;
    const start = base[m] ?? 0;
    for (let c = 0; c < model.index.length; c += 1) index[m * corners + c] = model.index[c] ?? 0;
    for (let f = 0; f < model.frames.length; f += 1) {
      const frame = model.frames[f];
      const normal = model.normals[f];
      if (frame === undefined || normal === undefined) continue;
      for (let v = 0; v < count; v += 1) {
        const texel = (start + f * count + v) * 4;
        positions[texel] = frame[v * 3] ?? 0;
        positions[texel + 1] = frame[v * 3 + 1] ?? 0;
        positions[texel + 2] = frame[v * 3 + 2] ?? 0;
        normals[texel] = normal[v * 3] ?? 0;
        normals[texel + 1] = normal[v * 3 + 1] ?? 1;
        normals[texel + 2] = normal[v * 3 + 2] ?? 0;
      }
    }
    const uvStart = uvBase[m] ?? 0;
    for (let v = 0; v < count; v += 1) {
      uvs[(uvStart + v) * 4] = model.uv[v * 2] ?? 0;
      uvs[(uvStart + v) * 4 + 1] = model.uv[v * 2 + 1] ?? 0;
    }
  });

  const pos = dataTexture(positions, RGBAFormat);
  const nrm = dataTexture(normals, RGBAFormat);
  const idx = dataTexture(index, RedFormat);
  const uv = dataTexture(uvs, RGBAFormat);
  const atlas = atlasOf(gltfs, cells);
  const atlasBytes = Math.round(atlas.image.width * atlas.image.height * 4 * (4 / 3));

  const { geometry, bakeAttribute } = cornerGeometry(corners, capacity);

  const materialFor = (indexTexture: Texture, cornerCount: number): MeshLambertMaterial => {
    const material = new MeshLambertMaterial({ map: atlas, color: new Color('#ffffff') });
    joinFamily(material, 'crowd-far', (shader) => {
      shader.defines = { ...shader.defines, CROWD_MODELS: Math.max(1, ids.length) };
      Object.assign(shader.uniforms, {
        uCrowdPos: { value: pos.texture },
        uCrowdNormal: { value: nrm.texture },
        uCrowdIndex: { value: indexTexture },
        uCrowdUv: { value: uv.texture },
        uCrowdBase: { value: base },
        uCrowdVerts: { value: verts },
        uCrowdUvBase: { value: uvBase },
        uCrowdCorners: { value: cornerCount },
        uCrowdCells: { value: cells },
      });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${VERTEX_HEAD}`)
        .replace('#include <uv_vertex>', `#include <uv_vertex>\n${VERTEX_FETCH}`)
        .replace(
          '#include <beginnormal_vertex>',
          'vec3 objectNormal = crowdNormal;\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3( tangent.xyz );\n#endif',
        )
        .replace('#include <begin_vertex>', 'vec3 transformed = crowdPosition;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vCrowdGone;')
        .replace('#include <map_fragment>', `${FRAGMENT_GONE}\n#include <map_fragment>`);
    });
    return material;
  };
  const material = materialFor(idx.texture, corners);

  let lite: FarLite | null = null;
  let liteIndex: { texture: Texture; bytes: number } | null = null;
  if (thinned) {
    const thin = models.map((model) => model?.thin ?? []);
    const liteCorners = Math.max(3, ...thin.map((corners) => corners.length));
    const index2 = new Float32Array(ids.length * liteCorners).fill(-1);
    thin.forEach((corners, m) => {
      corners.forEach((v, c) => {
        index2[m * liteCorners + c] = v;
      });
    });
    liteIndex = dataTexture(index2, RedFormat);
    const made = cornerGeometry(liteCorners, capacity);
    lite = {
      geometry: made.geometry,
      bakeAttribute: made.bakeAttribute,
      material: materialFor(liteIndex.texture, liteCorners),
      trianglesPerFigure: liteCorners / 3,
    };
  }

  const textures = [pos.texture, nrm.texture, idx.texture, uv.texture, atlas];
  return {
    lite,
    geometry,
    material,
    bakeAttribute,
    seat: models.map((model) => model?.seat ?? 0.4),
    ahead: models.map((model) => model?.ahead ?? 0),
    aside: models.map((model) => model?.aside ?? 0),
    leg: models.map((model) => model?.leg ?? NO_LEGS),
    walkSeconds: models.map((model) => model?.walkSeconds ?? 1),
    ride: models.map((model) => model?.ride ?? null),
    trianglesPerFigure: corners / 3,
    textureBytes:
      pos.bytes + nrm.bytes + idx.bytes + uv.bytes + atlasBytes + (liteIndex?.bytes ?? 0),
    textures,
    here: models.map((model) => model !== null),
    dispose() {
      geometry.dispose();
      material.dispose();
      lite?.geometry.dispose();
      lite?.material.dispose();
      liteIndex?.texture.dispose();
      for (const texture of textures) {
        texture.dispose();
      }
    },
  };
}
