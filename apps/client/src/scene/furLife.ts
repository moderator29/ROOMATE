/**
 * A raccoon's tail and ears, alive (the founder, 16 December: "idle
 * fidgets, tail flicks, ears twitching"). The rigs have no tail or ear
 * bones, so the motion is drawn in the vertex shader, before skinning: the
 * tail's vertices swing about a pivot at its root, and each ear's tip
 * tilts out and back. Everything else the skeleton does carries them along.
 *
 * Which vertices are tail and which are ear is read once per model from its
 * own bind pose (`markFur`), the same convention as the face
 * (`face/faceMesh.ts`): +y up and +z forward in the mesh's own space. The
 * tail is what sticks out behind the hips; the ears are the two tops of the
 * head either side of its middle line. A model with neither is left alone.
 *
 * The timing is `FUR_LIFE` in content and runs on a small driver per body
 * (`FurDriver`), seeded, never `Math.random`: a slow sway, and now and then
 * a flick; an ear that twitches on its own beat. Moving damps the sway (the
 * tail streams behind a walker) and a talker's tail is livelier.
 */

import {
  BufferAttribute,
  Matrix4,
  MeshLambertMaterial,
  MeshStandardMaterial,
  SkinnedMesh,
  Vector3,
  type BufferGeometry,
  type Object3D,
} from 'three';
import { FUR_LIFE } from '@roomate/content';

const ATTRIBUTE = 'roomateFur';

export interface FurUniforms {
  readonly roomateFurTail: { value: number };
  readonly roomateFurLift: { value: number };
  readonly roomateFurEarL: { value: number };
  readonly roomateFurEarR: { value: number };
  readonly roomateFurPivot: { value: Vector3 };
  readonly roomateFurEarY: { value: number };
  readonly roomateFurEarX: { value: number };
}

const VERTEX_HEAD = /* glsl */ `
attribute vec2 ${ATTRIBUTE};
uniform float roomateFurTail;
uniform float roomateFurLift;
uniform float roomateFurEarL;
uniform float roomateFurEarR;
uniform vec3 roomateFurPivot;
uniform float roomateFurEarY;
uniform float roomateFurEarX;
`;

const VERTEX_BODY = /* glsl */ `
{
  float tailW = ${ATTRIBUTE}.x;
  if (tailW > 0.001) {
    vec3 fromRoot = transformed - roomateFurPivot;
    float a = roomateFurTail * tailW;
    float c = cos(a);
    float s = sin(a);
    fromRoot = vec3(c * fromRoot.x + s * fromRoot.z, fromRoot.y, -s * fromRoot.x + c * fromRoot.z);
    /* A lift curls the tail up as it swings. */
    fromRoot.y += roomateFurLift * tailW * length(fromRoot.xz);
    transformed = roomateFurPivot + fromRoot;
  }
  float earW = ${ATTRIBUTE}.y;
  if (abs(earW) > 0.001) {
    float side = sign(earW);
    float tilt = side > 0.0 ? roomateFurEarR : roomateFurEarL;
    float up = max(0.0, transformed.y - roomateFurEarY);
    /* The tip tips out to its own side and back a touch: a twitch. */
    transformed.x += side * tilt * up * abs(earW);
    transformed.z -= abs(tilt) * up * 0.6 * abs(earW);
  }
}
`;

function smooth(from: number, to: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/** Where a bone stood at bind time, in the mesh's own space. */
function bindPlace(mesh: SkinnedMesh, name: RegExp): Vector3 | null {
  const index = mesh.skeleton.bones.findIndex((bone) => name.test(bone.name.replace(/:/g, '')));
  const inverse = mesh.skeleton.boneInverses[index];
  if (index < 0 || inverse === undefined) return null;
  const world = new Matrix4().copy(inverse).invert();
  return new Vector3().setFromMatrixPosition(world).applyMatrix4(mesh.bindMatrixInverse);
}

export interface FurShape {
  /** The tail's root, in the mesh's own space; null when the model has no tail sticking out. */
  readonly pivot: Vector3 | null;
  /** The height the ears hinge at, and the head's middle line across. */
  readonly earY: number;
  readonly earX: number;
  readonly hasEars: boolean;
}

/**
 * Marks each vertex with how much it is tail and how much (and which side)
 * it is ear, from the bind pose. Returns where the hinges are.
 */
export function markFur(geometry: BufferGeometry, hips: Vector3, head: Vector3 | null): FurShape {
  const position = geometry.getAttribute('position');
  const count = position.count;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < count; i += 1) {
    minY = Math.min(minY, position.getY(i));
    maxY = Math.max(maxY, position.getY(i));
  }
  const height = maxY - minY;
  /* The tail: the band round the hips, and the furthest point behind them in it. */
  const low = hips.y - height * FUR_LIFE.tailBand[0];
  const high = hips.y + height * FUR_LIFE.tailBand[1];
  /* The small of the back, above the tail: what the tail has to reach past to be one. */
  const waist = [hips.y + height * 0.12, hips.y + height * 0.25] as const;
  let tip = Infinity;
  let back = Infinity;
  for (let i = 0; i < count; i += 1) {
    const y = position.getY(i);
    if (Math.abs(position.getX(i) - hips.x) > height * 0.12) continue;
    if (y >= low && y <= high) tip = Math.min(tip, position.getZ(i));
    if (y >= waist[0] && y <= waist[1]) back = Math.min(back, position.getZ(i));
  }
  const reach = back - tip;
  const tailed =
    Number.isFinite(tip) && Number.isFinite(back) && reach > height * FUR_LIFE.tailMinReach;
  /* The hinge sits a little inside the back, so the tail swings from its root. */
  const rootZ = back + reach * FUR_LIFE.tailRootShare;
  const headX = head?.x ?? hips.x;
  const earY = maxY - height * FUR_LIFE.earDepth;
  const values = new Float32Array(count * 2);
  let ears = 0;
  for (let i = 0; i < count; i += 1) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    if (tailed) {
      const band =
        smooth(low - height * 0.04, low, y) * (1 - smooth(high, high + height * 0.04, y));
      values[i * 2] = band * smooth(rootZ, tip + reach * 0.3, z);
    }
    const off = x - headX;
    const ear =
      smooth(earY, earY + height * FUR_LIFE.earDepth * 0.5, y) *
      smooth(height * 0.03, height * 0.07, Math.abs(off));
    if (ear > 0.01) ears += 1;
    values[i * 2 + 1] = ear * Math.sign(off);
  }
  geometry.setAttribute(ATTRIBUTE, new BufferAttribute(values, 2));
  return {
    pivot: tailed ? new Vector3(hips.x, hips.y, rootZ) : null,
    earY,
    earX: headX,
    hasEars: ears > 0,
  };
}

const PATCHED = new WeakMap<MeshStandardMaterial | MeshLambertMaterial, FurUniforms>();

/**
 * The material's fur uniforms, patching its shader the first time only:
 * patched twice, the shader declares the fur twice and fails to compile.
 */
function sharedFur(material: MeshStandardMaterial | MeshLambertMaterial, key: string): FurUniforms {
  const known = PATCHED.get(material);
  if (known !== undefined) return known;
  const shared: FurUniforms = {
    roomateFurTail: { value: 0 },
    roomateFurLift: { value: 0 },
    roomateFurEarL: { value: 0 },
    roomateFurEarR: { value: 0 },
    roomateFurPivot: { value: new Vector3() },
    roomateFurEarY: { value: 0 },
    roomateFurEarX: { value: 0 },
  };
  const before = material.onBeforeCompile.bind(material);
  const beforeKey = material.customProgramCacheKey.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    Object.assign(shader.uniforms, shared);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTEX_HEAD}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERTEX_BODY}`);
  };
  material.customProgramCacheKey = () => `${beforeKey()}-fur-${key}`;
  material.needsUpdate = true;
  PATCHED.set(material, shared);
  return shared;
}

/**
 * Installs the tail and ears on every skinned mesh under `root`, chaining
 * whatever the material already does (the face, the near fade). Returns
 * the uniforms a `FurDriver` writes, or null when there is nothing to move.
 */
export function installFur(root: Object3D, key: string): FurUniforms | null {
  let uniforms: FurUniforms | null = null;
  root.traverse((node) => {
    if (uniforms !== null || !(node instanceof SkinnedMesh)) return;
    /* `instanceof` narrows to SkinnedMesh<any>; name the plain type. */
    const child: SkinnedMesh = node as SkinnedMesh;
    const material: unknown = child.material;
    if (!(material instanceof MeshStandardMaterial || material instanceof MeshLambertMaterial)) {
      return;
    }
    const hips = bindPlace(child, /Hips$/);
    if (hips === null) return;
    const shape = markFur(child.geometry, hips, bindPlace(child, /Head$/));
    if (shape.pivot === null && !shape.hasEars) return;
    /*
     * Each body wears its own material (`ownMaterials`, a crowd slot's own),
     * so the material's uniforms are this body's. Installed again on the
     * same material (an effect run twice), it keeps the first patch.
     */
    const made = sharedFur(material, key);
    made.roomateFurPivot.value.copy(shape.pivot ?? new Vector3());
    made.roomateFurEarY.value = shape.earY;
    made.roomateFurEarX.value = shape.earX;
    uniforms = made;
  });
  return uniforms;
}

/** Times the tail's sway and flicks and the ears' twitches for one body. */
export class FurDriver {
  private seed: number;
  private elapsed = 0;
  private flick = 0;
  private flickSign = 1;
  private nextFlick: number;
  private readonly twitch = [0, 0];
  private readonly nextTwitch: [number, number];

  constructor(seed: number) {
    this.seed = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
    this.elapsed = this.roll() * 20;
    this.nextFlick = this.wait(FUR_LIFE.flickEvery);
    this.nextTwitch = [this.wait(FUR_LIFE.twitchEvery), this.wait(FUR_LIFE.twitchEvery)];
  }

  private roll(): number {
    this.seed = (this.seed * 48271) % 2147483647;
    return (this.seed - 1) / 2147483646;
  }

  private wait(range: readonly [number, number]): number {
    return range[0] + (range[1] - range[0]) * this.roll();
  }

  /**
   * One frame. `moving` is 0 standing to 1 walking; `lively` is a talker
   * or somebody excited, whose tail goes more.
   */
  step(uniforms: FurUniforms, delta: number, moving: number, lively = false): void {
    const f = FUR_LIFE;
    this.elapsed += delta;
    const t = this.elapsed;
    this.nextFlick -= delta * (lively ? 2 : 1);
    if (this.nextFlick <= 0) {
      this.nextFlick = this.wait(f.flickEvery);
      this.flick = 1;
      this.flickSign = this.roll() < 0.5 ? -1 : 1;
    }
    this.flick = Math.max(0, this.flick - delta / f.flickSeconds);
    const flickShape = Math.sin(this.flick * Math.PI);
    const still = 1 - Math.min(1, Math.max(0, moving));
    const sway =
      Math.sin((t / f.swaySeconds) * Math.PI * 2) * f.sway * (0.35 + 0.65 * still) +
      flickShape * f.flick * this.flickSign;
    uniforms.roomateFurTail.value = sway;
    uniforms.roomateFurLift.value = f.lift * (0.4 + 0.6 * flickShape) + f.walkLift * (1 - still);
    for (const side of [0, 1] as const) {
      const left = (this.nextTwitch[side] ?? 0) - delta;
      this.nextTwitch[side] = left;
      if (left <= 0) {
        this.nextTwitch[side] = this.wait(f.twitchEvery);
        this.twitch[side] = 1;
      }
      this.twitch[side] = Math.max(0, (this.twitch[side] ?? 0) - delta / f.twitchSeconds);
    }
    uniforms.roomateFurEarL.value = Math.sin((this.twitch[0] ?? 0) * Math.PI) * f.twitch;
    uniforms.roomateFurEarR.value = Math.sin((this.twitch[1] ?? 0) * Math.PI) * f.twitch;
  }
}
