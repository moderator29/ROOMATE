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
  MeshLambertMaterial,
  MeshStandardMaterial,
  SkinnedMesh,
  Vector3,
  type BufferGeometry,
  type Material,
  type Object3D,
} from 'three';
import { FUR_LIFE } from '@roomate/content';
import { joinFamily } from '../render/foundation/shaderFamily.ts';
import { tailRoom, withinRoom, type TailRoom } from './tailRoom.ts';
import { bindPlace, hangsWithTail, mendWeights } from './tailWeights.ts';

const ATTRIBUTE = 'roomateFur';

export interface FurUniforms {
  readonly roomateFurTail: { value: number };
  readonly roomateFurLift: { value: number };
  /** Read by the driver alone: how far this body's tail can go. */
  readonly roomateFurRoom: { value: TailRoom };
  /** The tip's own turn over the root's, radians: it lags, then whips past. */
  readonly roomateFurTip: { value: number };
  /** 0 hanging behind him, 1 pressed up his back: he is on a seat. */
  readonly roomateFurTuck: { value: number };
  /** Where the folded tail's root goes, off its own hinge, in the mesh's units. */
  readonly roomateFurTuckTo: { value: Vector3 };
  readonly roomateFurEarL: { value: number };
  /** Where his belly is, how far round it reaches, and where it has swung to: the mesh's units. */
  readonly roomateBellyAt: { value: Vector3 };
  readonly roomateBellyReach: { value: Vector3 };
  readonly roomateBellyBy: { value: Vector3 };
  readonly roomateFurEarR: { value: number };
  readonly roomateFurPivot: { value: Vector3 };
  readonly roomateFurEarY: { value: number };
  readonly roomateFurEarX: { value: number };
}

const VERTEX_HEAD = /* glsl */ `
attribute vec2 ${ATTRIBUTE};
uniform float roomateFurTail;
uniform float roomateFurTip;
uniform float roomateFurLift;
uniform float roomateFurTuck;
uniform vec3 roomateFurTuckTo;
uniform float roomateFurEarL;
uniform float roomateFurEarR;
uniform vec3 roomateFurPivot;
uniform float roomateFurEarY;
uniform float roomateFurEarX;
uniform vec3 roomateBellyAt;
uniform vec3 roomateBellyReach;
uniform vec3 roomateBellyBy;
varying vec3 vFurWas;
varying vec3 vFurIs;
varying float vFurFolds;
`;

const FRAGMENT_HEAD = /* glsl */ `
varying vec3 vFurWas;
varying vec3 vFurIs;
varying float vFurFolds;
`;

/** Leaves out the skin a folded tail has pulled into a web: the same triangle, now against as he was built. */
const FRAGMENT_TEAR = /* glsl */ `
  if (vFurFolds > 0.0001) {
    vec3 furIsX = dFdx(vFurIs);
    vec3 furIsY = dFdy(vFurIs);
    vec3 furWasX = dFdx(vFurWas);
    vec3 furWasY = dFdy(vFurWas);
    const float furTears = ${(FUR_LIFE.tuckTears * FUR_LIFE.tuckTears).toFixed(2)};
    if (dot(furIsX, furIsX) > furTears * dot(furWasX, furWasX) ||
        dot(furIsY, furIsY) > furTears * dot(furWasY, furWasY)) discard;
  }
`;

const VERTEX_BODY = /* glsl */ `
{
  /* The belly: most at its middle, none at its edge, so nothing creases. */
  vec3 fromBelly = (position - roomateBellyAt) / roomateBellyReach;
  float belly = max(0.0, 1.0 - dot(fromBelly, fromBelly));
  transformed += roomateBellyBy * belly * belly;
  float tailW = ${ATTRIBUTE}.x;
  vFurWas = transformed;
  vFurFolds = tailW * roomateFurTuck;
  if (tailW > 0.001) {
    vec3 fromRoot = transformed - roomateFurPivot;
    float a = (roomateFurTail + roomateFurTip * tailW) * tailW;
    float c = cos(a);
    float s = sin(a);
    fromRoot = vec3(c * fromRoot.x + s * fromRoot.z, fromRoot.y, -s * fromRoot.x + c * fromRoot.z);
    /* A lift curls the tail up as it swings. */
    fromRoot.y += roomateFurLift * tailW * length(fromRoot.xz);
    /* Sat down, it stands up beside his hip, clear of the backrest. */
    vec3 tucked = vec3(fromRoot.x * ${FUR_LIFE.tuckIn.toFixed(3)}, max(0.0, -fromRoot.z) * ${FUR_LIFE.tuckUp.toFixed(3)}, fromRoot.y * ${FUR_LIFE.tuckFlat.toFixed(3)});
    tucked = tailW < 0.5
      ? fromRoot * clamp((0.5 - tailW) / ${FUR_LIFE.tuckPinch.toFixed(3)}, 0.0, 1.0)
      : tucked * min(1.0, (tailW - 0.5) / ${FUR_LIFE.tuckPinch.toFixed(3)}) + roomateFurTuckTo;
    fromRoot = mix(fromRoot, tucked, roomateFurTuck);
    transformed = roomateFurPivot + fromRoot;
  }
  vFurIs = transformed;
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

export interface FurShape {
  /** The tail's root, in the mesh's own space; null when the model has no tail sticking out. */
  readonly pivot: Vector3 | null;
  /** Where its root goes when he sits, off the pivot. */
  readonly tuckTo: Vector3;
  /** The height the ears hinge at, and the head's middle line across. */
  readonly earY: number;
  readonly earX: number;
  readonly hasEars: boolean;
  /** How far its tail can swing before it caves in. */
  readonly room: TailRoom;
  /** Metres of the mesh's own, sole to crown. */
  readonly height: number;
}

const marked = new WeakMap<BufferGeometry, FurShape>();

/**
 * Marks each vertex with how much it is tail and how much (and which side)
 * it is ear, from the bind pose. Returns where the hinges are.
 */
export function markFur(geometry: BufferGeometry, hips: Vector3, head: Vector3 | null): FurShape {
  /* One shape however many raccoons wear it. */
  const known = marked.get(geometry);
  if (known !== undefined) return known;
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
    /* A tail may curl round to one side; his arms are out well above the band. */
    const off = Math.abs(position.getX(i) - hips.x);
    if (off > height * 0.45) continue;
    if (y >= low && y <= high) tip = Math.min(tip, position.getZ(i));
    if (off > height * 0.12) continue;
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
  /* Where the tail is across him: some already lie to one side. */
  let across = 0;
  let fur = 0;
  for (let i = 0; i < count; i += 1) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    if (tailed) {
      const band =
        smooth(low - height * 0.04, low, y) * (1 - smooth(high, high + height * 0.04, y));
      /* Past the root behind him, or round to one side of it: a curled tail is all tail. */
      const past = Math.max(rootZ - z, Math.abs(x - hips.x) - height * 0.2);
      const behind = smooth(hips.z - height * 0.06, hips.z - height * 0.12, z);
      /* Or it hangs with the tail, however near his legs it lies. */
      const tail = Math.max(
        band * behind * smooth(0, reach * 0.35, past),
        hangsWithTail(geometry, i),
      );
      values[i * 2] = tail;
      across += tail * (x - hips.x);
      fur += tail;
    }
    const off = x - headX;
    const ear =
      smooth(earY, earY + height * FUR_LIFE.earDepth * 0.5, y) *
      smooth(height * 0.03, height * 0.07, Math.abs(off));
    if (ear > 0.01) ears += 1;
    values[i * 2 + 1] = ear * Math.sign(off);
  }
  geometry.setAttribute(ATTRIBUTE, new BufferAttribute(values, 2));
  const tuckTo = new Vector3(...FUR_LIFE.tuckTo).multiplyScalar(height);
  if (fur > 0) tuckTo.x -= (across / fur) * FUR_LIFE.tuckIn;
  const pivot = tailed ? new Vector3(hips.x, hips.y, rootZ) : null;
  const { most } = FUR_LIFE.room;
  const shape: FurShape = {
    pivot,
    room:
      pivot === null
        ? { minus: most, plus: most }
        : tailRoom(geometry, (i) => values[i * 2] ?? 0, pivot),
    tuckTo,
    earY,
    earX: headX,
    hasEars: ears > 0,
    height,
  };
  marked.set(geometry, shape);
  return shape;
}

/**
 * Puts the tail and ears into a shader once. A material the rig sets up
 * again (a new sunburn, a new light) chains a second install over the
 * first: the newest uniforms win, and the code goes in only once, or the
 * shader fails to compile on a redefinition and the raccoon is not drawn.
 */
export function injectFur(
  shader: { uniforms: Record<string, unknown>; vertexShader: string },
  made: FurUniforms,
): void {
  Object.assign(shader.uniforms, made);
  if (shader.vertexShader.includes(`attribute vec2 ${ATTRIBUTE};`)) return;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${VERTEX_HEAD}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERTEX_BODY}`);
}

/**
 * The inside of him is in shade. His skin is drawn on both sides, so up a
 * sleeve the back of the cloth was as bright as its front, and a gaping hem
 * read as a torn flap.
 */
export function shadeInside(shader: { fragmentShader: string }): void {
  const shade = `if (!gl_FrontFacing) diffuseColor.rgb *= ${FUR_LIFE.insideShade.toFixed(2)};`;
  if (shader.fragmentShader.includes(shade)) return;
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <map_fragment>',
    `#include <map_fragment>\n  ${shade}`,
  );
}

/** Puts `FRAGMENT_TEAR` into a skin's shader, once. */
function cutTornFur(shader: { fragmentShader: string }): void {
  if (shader.fragmentShader.includes(FRAGMENT_HEAD)) return;
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${FRAGMENT_HEAD}`)
    .replace(
      '#include <clipping_planes_fragment>',
      `${FRAGMENT_TEAR}\n#include <clipping_planes_fragment>`,
    );
}

/**
 * Installs the tail and ears on every skinned mesh under `root`, chaining
 * whatever the material already does (the face, the near fade). Returns
 * the uniforms a `FurDriver` writes, or null when there is nothing to move.
 */
export function installFur(root: Object3D): FurUniforms | null {
  let uniforms: FurUniforms | null = null;
  mendWeights(root);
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
    const [up, out] = FUR_LIFE.belly.at;
    const made: FurUniforms = {
      roomateBellyAt: {
        value: new Vector3(hips.x, hips.y + up * shape.height, hips.z + out * shape.height),
      },
      roomateBellyReach: {
        value: new Vector3(...FUR_LIFE.belly.reach).multiplyScalar(shape.height),
      },
      roomateBellyBy: { value: new Vector3() },
      roomateFurTail: { value: 0 },
      roomateFurTip: { value: 0 },
      roomateFurLift: { value: 0 },
      roomateFurRoom: { value: shape.room },
      roomateFurTuck: { value: 0 },
      roomateFurTuckTo: { value: shape.tuckTo },
      roomateFurEarL: { value: 0 },
      roomateFurEarR: { value: 0 },
      roomateFurPivot: { value: shape.pivot ?? new Vector3() },
      roomateFurEarY: { value: shape.earY },
      roomateFurEarX: { value: shape.earX },
    };
    chainFur(material, made);
    installed.set(material, made);
    uniforms = made;
  });
  return uniforms;
}

/** What each material's tail and ears are driven by, for his far levels to follow. */
const installed = new WeakMap<Material, FurUniforms>();

function chainFur(material: Material, made: FurUniforms): void {
  joinFamily(material, 'fur', (shader) => {
    injectFur(shader, made);
    shadeInside(shader);
    cutTornFur(shader);
  });
  material.needsUpdate = true;
}

/**
 * Gives a far level the tail and ears of the full mesh it stands in for:
 * marked on its own vertices, moved by the same values. A copied material
 * carries no shader of ours, so past nine metres every sitter's tail stood
 * straight out again, through the back of the chair.
 */
export function followFur(far: SkinnedMesh, full: Material | Material[]): void {
  const worn = Array.isArray(full) ? full[0] : full;
  const lead = worn === undefined ? undefined : installed.get(worn);
  const material = Array.isArray(far.material) ? far.material[0] : far.material;
  const hips = bindPlace(far, /Hips$/);
  if (lead === undefined || hips === null || material === undefined) return;
  const shape = markFur(far.geometry, hips, bindPlace(far, /Head$/));
  const made: FurUniforms = {
    ...lead,
    roomateFurPivot: { value: shape.pivot ?? lead.roomateFurPivot.value },
    roomateFurTuckTo: { value: shape.tuckTo },
    roomateFurEarY: { value: shape.earY },
    roomateFurEarX: { value: shape.earX },
  };
  chainFur(material, made);
}

/**
 * The mesh's own vertices with the tail stood up beside the hip, as the shader
 * folds it for a sitter, or null when it has no tail: for a body posed on
 * the processor (the far crowd, a test). Hangs the tail off the hips first.
 */
export function tuckedPositions(mesh: SkinnedMesh): BufferAttribute | null {
  mendWeights(mesh);
  const hips = bindPlace(mesh, /Hips$/);
  if (hips === null) return null;
  const { geometry } = mesh;
  const { pivot, tuckTo } = markFur(geometry, hips, bindPlace(mesh, /Head$/));
  if (pivot === null) return null;
  const position = geometry.getAttribute('position');
  const marks = geometry.getAttribute(ATTRIBUTE);
  const out = new BufferAttribute(new Float32Array(position.count * 3), 3);
  for (let i = 0; i < position.count; i += 1) {
    const mark = marks.getX(i);
    const x = position.getX(i) - pivot.x;
    const y = position.getY(i) - pivot.y;
    const z = position.getZ(i) - pivot.z;
    const { tuckPinch, tuckIn, tuckUp, tuckFlat } = FUR_LIFE;
    if (mark < 0.5) {
      const kept = Math.min(1, (0.5 - mark) / tuckPinch);
      out.setXYZ(i, pivot.x + x * kept, pivot.y + y * kept, pivot.z + z * kept);
      continue;
    }
    const full = Math.min(1, (mark - 0.5) / tuckPinch);
    out.setXYZ(
      i,
      pivot.x + tuckTo.x + x * tuckIn * full,
      pivot.y + tuckTo.y + Math.max(0, -z) * tuckUp * full,
      pivot.z + tuckTo.z + y * tuckFlat * full,
    );
  }
  return out;
}

/** What his body is doing, for the tail to follow. */
export interface FurBody {
  /** Radians a second he is turning, to his left. */
  readonly turn: number;
  /** Metres a second. */
  readonly speed: number;
  /** How far through a stride he is, 0 to 1, the left foot landing at 0. */
  readonly phase: number;
  /** Counts things noticed: each rise twitches both ears at once. */
  readonly pricks: number;
  /** How big his belly is (`GaitManner.belly`). */
  readonly belly: number;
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
  private pricks = 0;
  /** The tail on its spring, and the tip on its own behind it: where, and how fast. */
  private readonly root = { at: 0, speed: 0 };
  private readonly tip = { at: 0, speed: 0 };
  private readonly rise = { at: 0, speed: 0 };
  private readonly belly = [
    { at: 0, speed: 0 },
    { at: 0, speed: 0 },
    { at: 0, speed: 0 },
  ] as const;
  private lastSpeed = 0;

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
  step(
    uniforms: FurUniforms,
    delta: number,
    moving: number,
    lively = false,
    body: FurBody | null = null,
  ): void {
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
    this.follow(delta, body);
    const room = uniforms.roomateFurRoom.value;
    const root = withinRoom(sway + this.root.at, room);
    uniforms.roomateFurTail.value = root;
    uniforms.roomateFurTip.value = withinRoom(sway + this.tip.at, room) - root;
    uniforms.roomateFurLift.value =
      f.lift * (0.4 + 0.6 * flickShape) + f.walkLift * (1 - still) + this.rise.at;
    const tall = uniforms.roomateBellyReach.value.y / f.belly.reach[1];
    const [across, up, out] = this.belly;
    uniforms.roomateBellyBy.value
      .set(across.at, up.at, out.at)
      .multiplyScalar(tall * (body?.belly ?? 0));
    if (body !== null && body.pricks > this.pricks) this.twitch.fill(1);
    this.pricks = body?.pricks ?? this.pricks;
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

  /**
   * The tail is hung on him, not part of him: it stays behind when he turns,
   * swings with each step, drops back when he sets off and comes up when he
   * stops, and the tip does all of it a beat after the root and further.
   */
  private follow(frame: number, body: FurBody | null): void {
    const f = FUR_LIFE.trail;
    /* A tab come back to is one very long frame: it is not a push, and not a thousand steps. */
    const delta = Math.min(frame, f.longestFrame);
    const speed = body?.speed ?? this.lastSpeed;
    const push = delta > 0 ? (speed - this.lastSpeed) / delta : 0;
    this.lastSpeed = speed;
    const moving = Math.min(1, speed / f.fullFrom);
    const step = (body?.phase ?? 0) * Math.PI * 2;
    const swing = body === null ? 0 : Math.sin(step) * f.stepSway * moving;
    const turn = Math.min(f.most, Math.max(-f.most, -(body?.turn ?? 0) * f.perTurn));
    const lift =
      (body === null ? 0 : Math.sin(step * 2) * f.stepLift * moving) -
      Math.min(f.most, Math.max(-f.most, push * f.perPush));
    const steps = Math.max(1, Math.ceil(delta * 120));
    const dt = delta / steps;
    for (let i = 0; i < steps; i += 1) {
      spring(this.root, turn + swing, f.rate, f.damping, dt);
      spring(this.tip, this.root.at * f.tipReach, f.tipRate, f.tipDamping, dt);
      spring(this.rise, lift, f.rate, f.damping, dt);
    }
    if ((body?.belly ?? 0) <= 0) return;
    /* The belly goes where his hips went, a beat after them; stopped, it arrives after he has. */
    const b = FUR_LIFE.belly;
    const [across, up, out] = this.belly;
    const side = -Math.sin(step - b.late * Math.PI * 2) * b.across * moving;
    const fall = -Math.cos(step * 2) * b.drop * moving;
    const on = b.ahead * moving + Math.min(b.most, Math.max(-b.most, -push * b.perPush));
    for (let i = 0; i < steps; i += 1) {
      spring(across, side, b.rate, b.damping, dt);
      spring(up, fall, b.rate, b.damping, dt);
      spring(out, on, b.rate, b.damping, dt);
    }
  }
}

function spring(
  one: { at: number; speed: number },
  to: number,
  rate: number,
  damping: number,
  dt: number,
): void {
  one.speed += ((to - one.at) * rate - 2 * damping * one.speed) * rate * dt;
  one.at += one.speed * dt;
}
