/** Where a cast file's joints stand at bind, in the mesh's own space: what the fit reads. */

import type { FitSkeleton } from '../../../apps/client/src/scene/liftedFit.ts';
import { invertAffine, slice16 } from './mat4.ts';
import type { Body } from './skin.ts';

export function skeletonOf(body: Body): FitSkeleton {
  const jointPosition = new Float32Array(body.joints.length * 3);
  body.joints.forEach((_, joint) => {
    const bind = invertAffine(slice16(body.inverseBind, joint));
    jointPosition.set([bind[12] ?? 0, bind[13] ?? 0, bind[14] ?? 0], joint * 3);
  });
  return { joints: body.joints, jointPosition };
}
