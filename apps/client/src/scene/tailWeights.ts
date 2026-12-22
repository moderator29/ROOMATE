/**
 * The tail hangs off the hips, not off a leg.
 *
 * The models were rigged by a tool that knows people, and a person has no
 * tail: it gave the tail's fur to whichever thigh was nearest. Standing it
 * does not show. Sat down, the thigh swings forward through a right angle
 * and takes the tail with it, so every seated raccoon had half a metre of
 * tail hanging down through the cushion and out under the floor, which from
 * the front reads as legs going through the sofa (found 21 December). On a
 * walk the tail kicked with one leg.
 *
 * So once per geometry the limbs' share of everything well behind the
 * legs is handed to the hips, blended in over a band so the seat of him
 * still creases. The mesh's own space faces +z with +y up, as `furLife.ts`
 * reads it. Shared geometry is changed once however many raccoons wear it.
 */

import { Matrix4, SkinnedMesh, Vector3, type BufferGeometry, type Object3D } from 'three';

/** Behind the leg bones by these shares of his height the fur is leg, and tail. */
const TAIL_FROM = 0.085;
const TAIL_FULL = 0.125;
/** Over the ankle by this share of his height before any of it is tail: a heel never is. */
const HEEL_CLEAR = 0.05;
/** Further behind than this no heel reaches: a tail that lies on the floor. */
const PAST_HEEL = 0.17;

const LEG_BONE = /(UpLeg|Leg|Foot|ToeBase|Toe_End)$/;
/** Some tails were given to the arm that hung nearest, too. */
const ARM_BONE = /(Shoulder|Arm|Hand\w*)$/;
/** Over the hips by this share of his height it is his back, not a tail. */
const BACK_FROM = 0.1;

const done = new WeakSet<BufferGeometry>();

function smooth(from: number, to: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/**
 * Where a bone stood at bind time, in the mesh's own space. Through the bind
 * matrix itself: `bindMatrixInverse` follows the mesh about the world, and
 * the files lie on their backs until their node turns them, so read through
 * that the hips came out in the chest and no tail was ever found.
 */
export function bindPlace(mesh: SkinnedMesh, name: RegExp): Vector3 | null {
  const index = mesh.skeleton.bones.findIndex((bone) => name.test(bone.name.replace(/:/g, '')));
  const inverse = mesh.skeleton.boneInverses[index];
  if (index < 0 || inverse === undefined) return null;
  const world = new Matrix4().copy(inverse).invert();
  return new Vector3()
    .setFromMatrixPosition(world)
    .applyMatrix4(new Matrix4().copy(mesh.bindMatrix).invert());
}

function rehang(mesh: SkinnedMesh): void {
  const { geometry, skeleton } = mesh;
  if (done.has(geometry)) return;
  done.add(geometry);
  const names = skeleton.bones.map((bone) => bone.name.replace(/:/g, ''));
  const hipsIndex = names.findIndex((name) => /Hips$/.test(name));
  const hips = bindPlace(mesh, /Hips$/);
  const knee = bindPlace(mesh, /LeftLeg$/);
  const ankle = bindPlace(mesh, /LeftFoot$/);
  const weights = geometry.getAttribute('skinWeight');
  const joints = geometry.getAttribute('skinIndex');
  if (hipsIndex < 0 || hips === null || knee === null || ankle === null) return;
  const position = geometry.getAttribute('position');
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  const height = box === null ? 0 : box.max.y - box.min.y;
  if (!(height > 0)) return;
  const limbs = new Set(
    names.flatMap((name, i) => (LEG_BONE.test(name) || ARM_BONE.test(name) ? [i] : [])),
  );
  const back = Math.min(hips.z, knee.z);
  for (let i = 0; i < position.count; i += 1) {
    const behind = back - position.getZ(i);
    const share =
      smooth(TAIL_FROM * height, TAIL_FULL * height, behind) *
      Math.max(
        smooth(ankle.y, ankle.y + HEEL_CLEAR * height, position.getY(i)),
        smooth(PAST_HEEL * height, (PAST_HEEL + HEEL_CLEAR) * height, behind),
      ) *
      (1 - smooth(hips.y + BACK_FROM * height, hips.y + 2 * BACK_FROM * height, position.getY(i)));
    if (share <= 0) continue;
    let given = 0;
    let slot = 0;
    let least = Infinity;
    let own = -1;
    for (let s = 0; s < 4; s += 1) {
      const joint = joints.getComponent(i, s);
      const weight = weights.getComponent(i, s);
      if (joint === hipsIndex && weight > 0) own = s;
      if (limbs.has(joint) && weight > 0) {
        given += weight * share;
        weights.setComponent(i, s, weight * (1 - share));
      }
      const left = weights.getComponent(i, s);
      if (left < least) {
        least = left;
        slot = s;
      }
    }
    if (given <= 0) continue;
    if (own >= 0) weights.setComponent(i, own, weights.getComponent(i, own) + given);
    else {
      /* The hips take the emptiest of the four slots, and the little that was in it. */
      joints.setComponent(i, slot, hipsIndex);
      weights.setComponent(i, slot, given + least);
    }
  }
  weights.needsUpdate = true;
  joints.needsUpdate = true;
}

/** Hangs the tail of every skinned mesh under `root` off the hips. Safe to call again. */
export function tailOnHips(root: Object3D): void {
  root.traverse((node) => {
    if (node instanceof SkinnedMesh) rehang(node as SkinnedMesh);
  });
}
