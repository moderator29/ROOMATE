/**
 * Feet that stay where they are put.
 *
 * A body eased from one spot to another with its legs still is a slide: the
 * founder's word for it. Here each foot is either planted (held at one point
 * on the floor while the body moves over it) or stepping (carried in an arc
 * from where it was planted to where the body now wants it). `stepFoot` is
 * the rule, pure numbers; `reachFoot` bends one leg so its ankle is at the
 * point the rule gives. The rig uses them for the steps round to the bedside
 * (`bedStage.ts`), and anything else that moves a standing body a short way
 * can do the same.
 */

import { Matrix4, Quaternion, SkinnedMesh, Vector3, type Object3D } from 'three';

export interface FootState {
  /** Where it is planted, or where its step has got to. */
  x: number;
  z: number;
  /** Whether it has been put down at all yet. */
  down: boolean;
  stepping: boolean;
  fromX: number;
  fromZ: number;
}

export function createFoot(): FootState {
  return { x: 0, z: 0, down: false, stepping: false, fromX: 0, fromZ: 0 };
}

export interface FootAim {
  x: number;
  z: number;
  /** 0 on the floor, 1 at the top of its step. */
  lift: number;
}

/** A step: between these two points of whatever drives it, the foot is in the air. */
export type StepWindow = readonly [from: number, to: number];

const ease = (t: number): number => t * t * (3 - 2 * t);

/**
 * Where one foot should be. `at` is how far along the move the body is and
 * `was` where it was last frame (the move may run backwards); `natural` is
 * where the foot would be if it simply hung under the body. Outside its
 * windows the foot does not move, whatever the body does.
 */
export function stepFoot(
  foot: FootState,
  windows: readonly StepWindow[],
  at: number,
  was: number,
  natural: { readonly x: number; readonly z: number },
  aim: FootAim,
): FootAim {
  if (!foot.down) {
    foot.down = true;
    foot.stepping = false;
    foot.x = natural.x;
    foot.z = natural.z;
  }
  const forwards = at >= was;
  const lo = Math.min(at, was);
  const hi = Math.max(at, was);
  let lift = 0;
  let inAir = false;
  for (const [from, to] of windows) {
    if (at > from && at < to) {
      if (!foot.stepping) {
        foot.stepping = true;
        foot.fromX = foot.x;
        foot.fromZ = foot.z;
      }
      const u = forwards ? (at - from) / (to - from) : (to - at) / (to - from);
      const e = ease(u);
      foot.x = foot.fromX + (natural.x - foot.fromX) * e;
      foot.z = foot.fromZ + (natural.z - foot.fromZ) * e;
      lift = Math.sin(u * Math.PI);
      inAir = true;
    } else if (lo <= from && hi >= to) {
      /* A frame so long the whole step went by in it: it lands where it would have. */
      foot.x = natural.x;
      foot.z = natural.z;
    }
  }
  if (!inAir && foot.stepping) {
    /* Down: under the body as it is now, and there it stays. */
    foot.stepping = false;
    foot.x = natural.x;
    foot.z = natural.z;
  }
  aim.x = foot.x;
  aim.z = foot.z;
  aim.lift = lift;
  return aim;
}

const hip = new Vector3();
const knee = new Vector3();
const ankle = new Vector3();
const reach = new Vector3();
const pole = new Vector3();
const bent = new Vector3();
const before = new Vector3();
const after = new Vector3();
const turn = new Quaternion();
const intoParent = new Matrix4();

/**
 * Turns `bone` so that `before` (a direction out of it, in the world) becomes
 * `after`. Worked out in its parent's own space: under a build scaled
 * unevenly the world is sheared there, and a turn read off the world matrix
 * points the bone somewhere else.
 */
function swing(bone: Object3D): void {
  if (before.lengthSq() < 1e-10 || after.lengthSq() < 1e-10) return;
  if (bone.parent !== null) {
    intoParent.copy(bone.parent.matrixWorld).invert();
    before.transformDirection(intoParent);
    after.transformDirection(intoParent);
  }
  bone.quaternion.premultiply(turn.setFromUnitVectors(before.normalize(), after.normalize()));
  bone.updateWorldMatrix(false, true);
}

/**
 * Bends one leg so its ankle is at `target` (the world's metres), the knee
 * towards `ahead`. A target further than the leg is reached for, straight.
 * World matrices must be current; the leg's own are left current.
 */
export function reachFoot(
  thigh: Object3D,
  shin: Object3D,
  foot: Object3D,
  target: Vector3,
  ahead: Vector3,
): void {
  thigh.getWorldPosition(hip);
  shin.getWorldPosition(knee);
  foot.getWorldPosition(ankle);
  const upper = hip.distanceTo(knee);
  const lower = knee.distanceTo(ankle);
  reach.copy(target).sub(hip);
  const far = reach.length();
  if (far < 1e-6 || upper < 1e-6 || lower < 1e-6) return;
  reach.divideScalar(far);
  const d = Math.min(Math.max(far, Math.abs(upper - lower) + 1e-3), upper + lower - 1e-3);
  const along = (upper * upper - lower * lower + d * d) / (2 * d);
  const out = Math.sqrt(Math.max(0, upper * upper - along * along));
  pole.copy(ahead).addScaledVector(reach, -ahead.dot(reach));
  if (pole.lengthSq() < 1e-8) {
    pole.copy(knee).sub(hip);
    pole.addScaledVector(reach, -pole.dot(reach));
  }
  pole.normalize();
  bent.copy(hip).addScaledVector(reach, along).addScaledVector(pole, out);
  before.copy(knee).sub(hip);
  after.copy(bent).sub(hip);
  swing(thigh);
  shin.getWorldPosition(knee);
  foot.getWorldPosition(ankle);
  before.copy(ankle).sub(knee);
  after.copy(hip).addScaledVector(reach, d).sub(knee);
  swing(shin);
}

/** Where a bone is in its body's bind pose, in the skin's own space, or null for one the skin does not have. */
function boundAt(body: Object3D, bone: Object3D): { at: Vector3; inverse: Matrix4 } | null {
  let found: { at: Vector3; inverse: Matrix4 } | null = null;
  body.traverse((node) => {
    if (found !== null || !(node instanceof SkinnedMesh)) return;
    const inverse = node.skeleton.boneInverses[node.skeleton.bones.indexOf(bone as never)];
    if (inverse === undefined) return;
    found = { at: new Vector3().setFromMatrixPosition(intoParent.copy(inverse).invert()), inverse };
  });
  return found;
}

/**
 * The way his toes point along the floor, in the toe bone's own space, off the
 * pose his skin was made in: there his soles are flat.
 */
export function toesAhead(
  body: Object3D,
  thigh: Object3D,
  foot: Object3D,
  toe: Object3D,
): Vector3 | null {
  const [top, heel, ball] = [boundAt(body, thigh), boundAt(body, foot), boundAt(body, toe)];
  if (top === null || heel === null || ball === null) return null;
  const up = top.at.sub(heel.at).normalize();
  const along = ball.at.sub(heel.at);
  return along.addScaledVector(up, -along.dot(up)).transformDirection(ball.inverse);
}

/**
 * Bends his toes up at the ball of the foot until they are out of the floor,
 * as anybody's are at a push-off. `points` is `toesAhead`, `long` how far they
 * reach, `over` how high the ball of the foot is off the ground, and `share`
 * how much of it to do. World matrices must be current.
 */
export function bendToes(
  toe: Object3D,
  points: Vector3,
  long: number,
  over: number,
  share: number,
): void {
  before.copy(points).transformDirection(toe.matrixWorld);
  const lowest = -Math.min(1, Math.max(0, over) / long);
  if (before.y >= lowest || share <= 0) return;
  const flat = Math.hypot(before.x, before.z);
  if (flat < 1e-3) return;
  const y = before.y + (lowest - before.y) * share;
  const out = Math.sqrt(1 - y * y) / flat;
  after.set(before.x * out, y, before.z * out);
  swing(toe);
}
