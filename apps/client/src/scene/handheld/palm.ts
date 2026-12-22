/** One body's own palm, measured: what every grip is worked out from. */

import { MathUtils, SkinnedMesh, Vector3, type Bone, type Object3D } from 'three';
import { PAW } from '@roomate/content';
import { handNameOf } from './pawJoints.ts';

const bound = new Vector3();

/**
 * How far this body's palm skin is from its wrist joint, through the paw,
 * in metres: read off the mesh once. `metres` is what one unit of the hand
 * joint's own frame comes to. The cast's
 * paws run from thin (0.03) to fat (0.05), and one figure for all of them
 * left the thin ones holding air and sank the fat ones through a mug's
 * wall. Skin a little inside the fattest part, so a thing sits into the
 * fur. `PAW.palmM` when there is no mesh to read.
 */
export function palmOf(base: Object3D, hand: Object3D, metres: number): number {
  const through: number[] = [];
  base.traverse((child) => {
    if (!(child instanceof SkinnedMesh)) return;
    const mesh = child as SkinnedMesh;
    const joint = mesh.skeleton.bones.indexOf(hand as Bone);
    /* His fingers are the hand's too (`pawJoints.ts`). */
    const own = new Set(
      mesh.skeleton.bones.flatMap((bone, i) => (handNameOf(bone.name) === hand.name ? [i] : [])),
    );
    const inverse = mesh.skeleton.boneInverses[joint];
    const place = mesh.geometry.getAttribute('position');
    const index = mesh.geometry.getAttribute('skinIndex');
    const weight = mesh.geometry.getAttribute('skinWeight');
    if (joint < 0 || inverse === undefined) return;
    for (let i = 0; i < place.count; i += 1) {
      let share = 0;
      for (let c = 0; c < 4; c += 1) {
        if (own.has(index.getComponent(i, c))) share += weight.getComponent(i, c);
      }
      if (share < 0.5) continue;
      bound.fromBufferAttribute(place, i).applyMatrix4(mesh.bindMatrix).applyMatrix4(inverse);
      const along = bound.y * metres;
      const across = bound.z * metres;
      /*
       * The palm where a held thing lies (`PAW.alongM`, `PAW.acrossM`), and right across it: a
       * bottle lies on the fat pad under the little finger too, which a narrower look missed.
       */
      if (Math.abs(along - PAW.alongM) < 0.03 && Math.abs(across - PAW.acrossM) < 0.05) {
        through.push(-bound.x * metres);
      }
    }
  });
  if (through.length < 12) return PAW.palmM;
  through.sort((a, b) => a - b);
  const skin = through[Math.floor(through.length * 0.9)] ?? PAW.palmM;
  return MathUtils.clamp(skin, PAW.palmM * 0.5, PAW.palmM * 1.8);
}
