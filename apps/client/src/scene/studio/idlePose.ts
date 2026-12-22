/**
 * The stance that makes a raccoon a character.
 *
 * Three raccoons from one rig, playing one idle clip, stood identically on
 * the picker. These bend a few bones off the clip every frame — after the
 * mixer has posed the skeleton, so the clip still swings and breathes
 * underneath and only the silhouette changes.
 *
 * The bones are looked up once per model and the offsets are fixed, so a
 * posed raccoon costs a handful of quaternion multiplies a frame and not one
 * byte of animation data.
 */

import { Euler, Quaternion, Vector3, type Object3D } from 'three';
import { STAGE_IDLE, STAGE_POSES, STEADY_NECK, type PoseBone } from '@roomate/content';

interface PosedBone {
  readonly bone: Object3D;
  readonly offset: Quaternion;
}

/** A bone, and the rotation it has in the file before any clip runs. */
interface RestBone {
  readonly bone: Object3D;
  readonly rest: Quaternion;
}

/** What a posed raccoon needs each frame: his stance, and his spine. */
export interface Stance {
  readonly bones: readonly PosedBone[];
  /** Hips up to the chest: where the clip's turn away from camera comes from. */
  readonly spine: readonly RestBone[];
  /** The hips and the feet under them, so the stabiliser never lifts him off the floor. */
  readonly ground?: Grounding | null;
}

/**
 * What keeps the feet where the clip put them while the spine is pulled.
 * The hips' position as the clip left it and as this last drew it, the way
 * `ClipPose` keeps rotations, so a frame the mixer skips never stacks one
 * correction on another.
 */
interface Grounding {
  readonly hips: Object3D;
  readonly feet: readonly Object3D[];
  readonly clip: Vector3;
  readonly drawn: Vector3;
}

/** The joints that carry his weight: each ankle and the ball of each foot. */
const FEET = [
  'mixamorig:LeftFoot',
  'mixamorig:LeftToeBase',
  'mixamorig:RightFoot',
  'mixamorig:RightToeBase',
] as const;

const SPINE = [
  'mixamorig:Hips',
  'mixamorig:Spine',
  'mixamorig:Spine1',
  'mixamorig:Spine2',
] as const;

/** Held as well, for a raccoon whose body is skinned to his neck. See `STEADY_NECK`. */
const NECK = ['mixamorig:Neck', 'mixamorig:Head'] as const;

const euler = new Euler();

/**
 * Finds a bone by the name the rig was authored with.
 *
 * The generated rigs name their bones `mixamorig:Hips`, and glTF forbids a
 * colon in a node name, so the exporter writes `mixamorigHips` and three
 * loads it under that. Every lookup here used the authored name, matched
 * nothing, and the stance and its stabiliser quietly did nothing at all —
 * which is why the three raccoons stood identically and why the idle clip
 * was free to walk the body round until it had its back to the camera.
 * Both spellings are tried, so the rigs work however they are exported.
 */
export function findBone(root: Object3D, name: string): Object3D | undefined {
  return root.getObjectByName(name) ?? root.getObjectByName(name.replace(/:/g, ''));
}

function build(root: Object3D, pose: readonly PoseBone[]): PosedBone[] {
  const out: PosedBone[] = [];
  for (const entry of pose) {
    const bone = findBone(root, entry.bone);
    if (!bone) continue;
    euler.set(entry.x ?? 0, entry.y ?? 0, entry.z ?? 0);
    out.push({ bone, offset: new Quaternion().setFromEuler(euler) });
  }
  return out;
}

/**
 * The bones one raccoon bends, resolved against its own skeleton. Returns an
 * empty list for a character with no pose of its own, which costs nothing to
 * apply.
 */
export function resolvePose(root: Object3D, characterId: string, steadyHead = false): Stance {
  const pose = STAGE_POSES[characterId];
  // Resolved before the mixer has ever run, so what each bone holds now is
  // the rotation the file was authored with: the anchor to pull back to.
  const spine: RestBone[] = [];
  // On a stage he faces whoever is looking: the head is held with the body,
  // so the idle cannot lift his chin or turn him away.
  const held = steadyHead || STEADY_NECK[characterId] === true ? [...SPINE, ...NECK] : SPINE;
  for (const name of held) {
    const bone = findBone(root, name);
    if (bone) spine.push({ bone, rest: bone.quaternion.clone() });
  }
  const hips = findBone(root, 'mixamorig:Hips');
  const feet = FEET.map((name) => findBone(root, name)).filter(
    (bone): bone is Object3D => bone !== undefined,
  );
  const ground =
    hips === undefined || feet.length === 0
      ? null
      : {
          hips,
          feet,
          clip: hips.position.clone(),
          drawn: new Vector3(Number.NaN, Number.NaN, Number.NaN),
        };
  return { bones: pose ? build(root, pose) : [], spine, ground };
}

/** The lowest of the feet in the world, matrices brought up to date first. */
function lowestFoot(feet: readonly Object3D[]): number {
  let low = Infinity;
  for (const foot of feet) {
    foot.updateWorldMatrix(true, false);
    low = Math.min(low, foot.matrixWorld.elements[13] ?? Infinity);
  }
  return low;
}

const hipsAt = new Vector3();
const hipsTo = new Vector3();

/**
 * Pulls the spine back towards rest and carries the hips up or down by
 * whatever that moved the feet. The pull is there to stop a baked turn, not
 * to change his height: a clip that pitches the hips (the generated `reach`
 * crouches into the fridge) had its legs swung up with them, and the
 * raccoon stood a third of a metre in the air (16 December).
 */
function pullSpine(stance: Stance, pull: number): void {
  const ground = stance.ground ?? null;
  if (ground !== null) {
    if (ground.hips.position.equals(ground.drawn)) ground.hips.position.copy(ground.clip);
    else ground.clip.copy(ground.hips.position);
  }
  const before = ground === null ? 0 : lowestFoot(ground.feet);
  for (const { bone, rest } of stance.spine) bone.quaternion.slerp(rest, pull);
  if (ground === null) return;
  const parent = ground.hips.parent;
  const after = lowestFoot(ground.feet);
  if (parent !== null && Number.isFinite(before) && Number.isFinite(after)) {
    ground.hips.getWorldPosition(hipsAt);
    hipsTo.copy(hipsAt).setY(hipsAt.y + before - after);
    parent.worldToLocal(hipsAt);
    parent.worldToLocal(hipsTo);
    ground.hips.position.add(hipsTo.sub(hipsAt));
  }
  ground.drawn.copy(ground.hips.position);
}

/**
 * Lays the stance over whatever the clip has just done, and takes most of
 * the clip's turn away from the camera out of the spine on the way past. Call it after the
 * mixer has run: it reads what the mixer wrote and writes over it.
 *
 * **Two jobs, two strengths, and they are not the same job.**
 *
 * `strength` is the standing stance: bone offsets authored for a raccoon
 * standing still, which must fade out of the way of a clip that poses the
 * whole body itself.
 *
 * `spineStrength` is the stabiliser, and it corrects a fault in the rigs
 * rather than expressing a pose: every generated clip carries a baked turn
 * in the hips that walks the body round, which is why a raccoon left alone
 * ends up showing you his back. That fault is in the `sit` clip too.
 *
 * They used to share one number, so sitting down switched the stabiliser
 * off along with the stance and the seated raccoon rotated on his chair,
 * for ever, which is what the founder photographed on 8 December. A clip
 * posing the body is a reason to drop the stance. It is not a reason to let
 * the body spin.
 */
export function applyPose(stance: Stance, strength = 1, spineStrength = strength): void {
  if (strength <= 0.001 && spineStrength <= 0.001) return;
  // Pull the hips and the chest back towards the pose the file was authored
  // in, keeping a fraction of whatever the clip did. A slerp rather than an
  // angle: the hips carry a large baked rotation, and taking Euler angles
  // out of it goes singular at exactly the moments the clip swings hardest,
  // which was throwing him round to face the back wall once a cycle.
  const pull = (1 - STAGE_IDLE.bodyTurn) * spineStrength;
  if (pull > 0.001) pullSpine(stance, pull);
  if (strength <= 0.001) return;
  for (const { bone, offset } of stance.bones) {
    // `strength` fades the whole stance in and out: the flat uses it to let
    // go of a standing raccoon's stance the moment he starts walking, so a
    // walk clip is never fighting a pose authored for standing still.
    posed.copy(bone.quaternion).multiply(offset);
    bone.quaternion.slerp(posed, strength);
  }
}

const posed = new Quaternion();

/** How far the chest has risen, in metres, at this point in the breath. */
export function breathAt(seconds: number): number {
  return Math.sin((seconds / STAGE_IDLE.breathSeconds) * Math.PI * 2) * STAGE_IDLE.breathHeight;
}

/** The weight shift: a roll in radians and a drift in metres, out of step with it. */
export function weightShiftAt(seconds: number): { readonly roll: number; readonly x: number } {
  const phase = Math.sin((seconds / STAGE_IDLE.shiftSeconds) * Math.PI * 2);
  return { roll: phase * STAGE_IDLE.shiftRoll, x: phase * STAGE_IDLE.shiftX };
}

/** Eases the settle on entry: 0 as the raccoon appears, 1 once he has landed. */
export function settleAt(elapsedMs: number, durationMs: number): number {
  const linear = Math.min(1, Math.max(0, elapsedMs / durationMs));
  return 1 - Math.pow(1 - linear, 3);
}
