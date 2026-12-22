/** A garment on a wearer with the game's own arithmetic, for the tools that draw and measure it. */

import {
  capsOf,
  carry,
  fitted,
  openEdges,
  withoutCaps,
} from '../../../apps/client/src/scene/liftedFit.ts';
import { drapeHems } from '../../../apps/client/src/scene/liftedHem.ts';
import { standsOut, tuck, type Tucked } from '../../../apps/client/src/scene/liftedTuck.ts';
import { meshPart } from '../../../packages/content/src/meshParts.ts';
import { skeletonOf } from './skeleton.ts';
import type { Body } from './skin.ts';

export interface Dressed {
  /** The cloth's vertices where they sit on him. */
  readonly position: Float32Array;
  /** What of him is under it. */
  readonly under: Tucked;
  /** How much of him stands out through it (`standsOut`). */
  readonly out: number;
}

export function dress(cloth: Body, wearer: Body, name: string): Dressed {
  const { position } = fitted(
    {
      position: cloth.position,
      normal: cloth.normal,
      skinIndex: cloth.joint,
      skinWeight: cloth.weight,
    },
    carry(skeletonOf(cloth), skeletonOf(wearer)),
  );
  const body = {
    ...wearer,
    ...skeletonOf(wearer),
    skinIndex: wearer.joint,
    skinWeight: wearer.weight,
  };
  const index = withoutCaps(cloth.index, cloth.uv);
  const surface = {
    position,
    index,
    skinIndex: cloth.joint,
    skinWeight: cloth.weight,
    joints: cloth.joints,
  };
  const clothes = meshPart(name, 'clothes');
  drapeHems(position, surface, body, clothes);
  const rim = openEdges(position, index);
  const chest = cloth.joints.indexOf('Spine2');
  const closed = Array.from(capsOf(cloth.index, cloth.uv)).some(
    (v) => cloth.joint[v * 4] === chest,
  );
  const under = tuck(body, surface, rim, { closed, clothes });
  return { position, under, out: standsOut(body, surface, rim, under) };
}
