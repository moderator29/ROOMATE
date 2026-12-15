/**
 * Puts a face on one raccoon: marks which vertices are face, and teaches his
 * own material to draw it (`faceShader.ts`).
 *
 * Call once his materials are his own (`ownMaterials`), so the uniforms
 * written for his expression are his alone. The far levels copy this
 * material and so this shader, but their meshes carry no face attribute and
 * draw none.
 */

import {
  BufferAttribute,
  BufferGeometry,
  Skeleton,
  Color,
  MeshStandardMaterial,
  SkinnedMesh,
  Vector4,
  type Object3D,
} from 'three';
import { FACE_DRAW, type FaceRig } from '@roomate/content';
import {
  FACE_EMISSIVE,
  FACE_FRAGMENT_BODY,
  FACE_FRAGMENT_HEAD,
  FACE_VERTEX_BODY,
  FACE_VERTEX_HEAD,
  type FaceUniformName,
} from './faceShader.ts';

export type FaceUniforms = Readonly<Record<FaceUniformName, { value: Vector4 | Color }>>;

/** What the driver writes to: the uniform values, typed by job. */
export interface FaceSlots {
  readonly a: Vector4;
  readonly b: Vector4;
  readonly c: Vector4;
  readonly d: Vector4;
  readonly e: Vector4;
  /** Peer over the shades, 0 to 1; how much further a shaded brow moves; brow edge softness; mouth widening. */
  readonly f: Vector4;
  readonly style: Vector4;
}

const ATTRIBUTE = 'roomateFace';
const STYLE_CODE = { open: 0, tinted: 1, hidden: 2 } as const;

/**
 * The head's joints in a skinned mesh's skeleton: the head itself, and the
 * `headfront` and head-top joints the generator added, which carry most of
 * the muzzle.
 */
function headJoints(skeleton: Skeleton): readonly number[] {
  const out: number[] = [];
  skeleton.bones.forEach((bone, i) => {
    if (/(Head|headfront|HeadTop_End)$/.test(bone.name.replace(/:/g, ''))) out.push(i);
  });
  return out;
}

/**
 * Per vertex, how much it is face: on the head, at the front of it, and
 * facing forward. The shader projects the features straight along the
 * model's forward axis, so without this the back of the head and the backs
 * of the ears would wear a second face.
 */
export function markFace(geometry: BufferGeometry, head: readonly number[]): void {
  if (geometry.getAttribute(ATTRIBUTE) !== undefined) return;
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const index = geometry.getAttribute('skinIndex');
  const weight = geometry.getAttribute('skinWeight');
  const count = position.count;
  const onHead = new Float32Array(count);
  let front = -Infinity;
  for (let i = 0; i < count; i += 1) {
    let w = 0;
    for (let k = 0; k < 4; k += 1) {
      if (head.includes(Math.round(index.getComponent(i, k)))) w += weight.getComponent(i, k);
    }
    onHead[i] = w;
    if (w > 0.5) front = Math.max(front, position.getZ(i));
  }
  const values = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    const w = Math.min(1, Math.max(0, ((onHead[i] ?? 0) - 0.2) / 0.5));
    const z = position.getZ(i);
    const forward = smooth(front - 0.42, front - 0.26, z);
    const facing = normal === undefined ? 1 : smooth(-0.15, 0.25, normal.getZ(i));
    values[i] = w * forward * facing;
  }
  geometry.setAttribute(ATTRIBUTE, new BufferAttribute(values, 1));
}

/** Narrows to a geometry with its default attribute types. */
function isGeometry(value: unknown): value is BufferGeometry {
  return value instanceof BufferGeometry;
}

function smooth(from: number, to: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/**
 * Where the brows go: x, y, length, thickness. Behind glasses they are
 * lifted clear of the frame and spread to the lens, or they are painted on
 * the frame and vanish.
 */
function browFor(rig: FaceRig): Vector4 {
  const { eye, lens, brow } = rig;
  const shaded = isShaded(rig);
  const thickness =
    eye.ry * FACE_DRAW.browThickness * (shaded ? FACE_DRAW.shaded.browThickness : 1);
  if (lens === null) {
    return new Vector4(brow.x, brow.y, eye.rx * FACE_DRAW.browLength, thickness);
  }
  const length = Math.max(eye.rx * FACE_DRAW.browLength, lens.rx * FACE_DRAW.browLensSpan);
  return new Vector4(
    lens.x,
    /* A thicker brow sits its own extra half-thickness higher, so it stays clear of the frame. */
    Math.max(brow.y, lens.y + lens.ry + FACE_DRAW.browAboveFrame) +
      (shaded ? thickness * (1 - 1 / FACE_DRAW.shaded.browThickness) * 0.5 : 0),
    length * (shaded ? FACE_DRAW.shaded.browLength : 1),
    thickness,
  );
}

/** Eyes behind dark lenses: the brows and mouth carry the face. */
export function isShaded(rig: FaceRig): boolean {
  return rig.eye.style !== 'open';
}

function uniformsFor(rig: FaceRig): { uniforms: FaceUniforms; slots: FaceSlots } {
  const { eye, lens, brow, nose, mouth } = rig;
  const slots: FaceSlots = {
    a: new Vector4(1, 1, 0, 0),
    b: new Vector4(1, 0, 0, 0),
    c: new Vector4(0, 0, 0, 1),
    d: new Vector4(),
    e: new Vector4(),
    f: new Vector4(
      0,
      isShaded(rig) ? FACE_DRAW.shaded.browMove : 1,
      isShaded(rig) ? FACE_DRAW.shaded.browSoft : 0,
      isShaded(rig) ? FACE_DRAW.shaded.mouth : 1,
    ),
    style: new Vector4(
      STYLE_CODE[eye.style],
      FACE_DRAW.lensShow,
      rig.lashes === true ? 2 : 1,
      nose.rx,
    ),
  };
  const uniforms: FaceUniforms = {
    roomateFaceEye: { value: new Vector4(eye.x, eye.y, eye.rx, eye.ry) },
    roomateFaceLens: {
      value: lens === null ? new Vector4() : new Vector4(lens.x, lens.y, lens.rx, lens.ry),
    },
    roomateFaceBrow: { value: browFor(rig) },
    roomateFaceMouth: {
      value: new Vector4(
        mouth.y,
        mouth.halfWidth * (isShaded(rig) ? FACE_DRAW.shaded.mouth : 1),
        nose.y,
        nose.ry,
      ),
    },
    roomateFaceStyle: { value: slots.style },
    roomateFaceIris: { value: new Color(eye.iris) },
    roomateFaceLid: { value: new Color(eye.lid) },
    roomateFaceLensColour: { value: new Color(lens?.colour ?? eye.lid) },
    roomateFaceBrowColour: { value: new Color(brow.colour) },
    roomateFaceMuzzle: { value: new Color(mouth.muzzle) },
    roomateFaceA: { value: slots.a },
    roomateFaceB: { value: slots.b },
    roomateFaceC: { value: slots.c },
    roomateFaceD: { value: slots.d },
    roomateFaceE: { value: slots.e },
    roomateFaceF: { value: slots.f },
  };
  return { uniforms, slots };
}

/**
 * Installs the face on the full-detail mesh under `root`. Returns the slots
 * the driver writes each frame, or null for a model with no skinned mesh or
 * no head bone (the capsule stand-in, a prop).
 */
export function installFace(root: Object3D, rig: FaceRig, key: string): FaceSlots | null {
  let slots: FaceSlots | null = null;
  root.traverse((child) => {
    if (slots !== null || !(child instanceof SkinnedMesh)) return;
    const material: unknown = child.material;
    if (!(material instanceof MeshStandardMaterial)) return;
    const skeleton: unknown = child.skeleton;
    const geometry: unknown = child.geometry;
    if (!(skeleton instanceof Skeleton) || !isGeometry(geometry)) return;
    const head = headJoints(skeleton);
    if (head.length === 0) return;
    markFace(geometry, head);
    const made = uniformsFor(rig);
    const uniforms = made.uniforms;
    const before = material.onBeforeCompile.bind(material);
    const beforeKey = material.customProgramCacheKey.bind(material);
    material.onBeforeCompile = (shader, renderer) => {
      before(shader, renderer);
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${FACE_VERTEX_HEAD}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n${FACE_VERTEX_BODY}`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${FACE_FRAGMENT_HEAD}`)
        .replace(
          '#include <normal_fragment_begin>',
          `${FACE_FRAGMENT_BODY}\n#include <normal_fragment_begin>`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>\n${FACE_EMISSIVE}`,
        );
    };
    material.customProgramCacheKey = () => `${beforeKey()}-face-${key}`;
    material.needsUpdate = true;
    slots = made.slots;
  });
  return slots;
}
