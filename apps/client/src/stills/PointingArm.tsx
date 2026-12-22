/**
 * Straightens a raccoon's right arm at something, on top of the clip he is
 * playing: `argue-point` folds the elbow up to the face on the shorter arms,
 * so a still that needs a real point poses it, the way a photographer would.
 */

import { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { type Object3D, Quaternion, Vector3 } from 'three';
import type { Vec3 } from './stillStage.ts';

/** Shoulder to elbow, then elbow to wrist, then the paw carries the line on. */
const LIMBS = [
  ['RightArm', 'RightForeArm'],
  ['RightForeArm', 'RightHand'],
] as const;

function boneNamed(root: Object3D, name: string): Object3D | null {
  let found: Object3D | null = null;
  root.traverse((node) => {
    if (found === null && node.name.replace(/[^A-Za-z0-9]/g, '') === `mixamorig${name}`)
      found = node;
  });
  return found;
}

export function PointingArm({ who, at }: { readonly who: string; readonly at: Vec3 }): null {
  const scene = useThree((state) => state.scene);
  const kit = useMemo(
    () => ({
      from: new Vector3(),
      along: new Vector3(),
      want: new Vector3(),
      swing: new Quaternion(),
      own: new Quaternion(),
      parent: new Quaternion(),
    }),
    [],
  );
  /* After the clip has posed him, before what he holds is placed and the frame is drawn. */
  useFrame(() => {
    const root = scene.getObjectByName(`still-${who}`);
    if (root === undefined) return;
    for (const [limb, next] of LIMBS) {
      const bone = boneNamed(root, limb);
      const end = boneNamed(root, next);
      if (bone === null || end === null || bone.parent === null) return;
      root.updateWorldMatrix(true, true);
      bone.getWorldPosition(kit.from);
      end.getWorldPosition(kit.along).sub(kit.from).normalize();
      kit.want
        .set(...at)
        .sub(kit.from)
        .normalize();
      kit.swing.setFromUnitVectors(kit.along, kit.want);
      bone.getWorldQuaternion(kit.own).premultiply(kit.swing);
      bone.parent.getWorldQuaternion(kit.parent).invert();
      bone.quaternion.copy(kit.parent.multiply(kit.own));
    }
    const hand = boneNamed(root, 'RightHand');
    if (hand !== null) hand.quaternion.identity();
    root.updateWorldMatrix(false, true);
  }, 0.55);
  return null;
}
