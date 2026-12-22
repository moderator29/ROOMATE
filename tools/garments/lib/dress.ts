/** A garment on a wearer with the game's own arithmetic, for the tools that draw and measure it. */

import {
  capsOf,
  carry,
  fitted,
  openEdges,
  withoutCaps,
} from '../../../apps/client/src/scene/liftedFit.ts';
import { hemLegs, type ClothMesh } from '../../../apps/client/src/scene/liftedHem.ts';
import { standsOut, tuck, type Tucked } from '../../../apps/client/src/scene/liftedTuck.ts';
import { meshPart } from '../../../packages/content/src/meshParts.ts';
import { skeletonOf } from './skeleton.ts';
import type { Body } from './skin.ts';

export interface Dressed {
  /** The cloth where it sits on him, its trouser legs finished. */
  readonly cloth: ClothMesh;
  /** What of him is under it. */
  readonly under: Tucked;
  /** How much of him stands out through it (`standsOut`). */
  readonly out: number;
}

export function dress(cloth: Body, wearer: Body, name: string): Dressed {
  const { position, normal } = fitted(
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
  const clothes = meshPart(name, 'clothes');
  const [cap] = capsOf(cloth.index, cloth.uv);
  const made = hemLegs(
    {
      position,
      normal,
      uv: cloth.uv,
      skinIndex: cloth.joint,
      skinWeight: cloth.weight,
      index: cloth.index,
    },
    cloth.joints,
    body,
    clothes,
    cap === undefined ? null : [cloth.uv[cap * 2] ?? 0, cloth.uv[cap * 2 + 1] ?? 0],
  );
  const index = withoutCaps(made.index, made.uv);
  const surface = { ...made, index, joints: cloth.joints };
  const rim = openEdges(made.position, index);
  const chest = cloth.joints.indexOf('Spine2');
  const closed = Array.from(capsOf(made.index, made.uv)).some(
    (v) => made.skinIndex[v * 4] === chest,
  );
  const under = tuck(body, surface, rim, { closed, clothes });
  return { cloth: made, under, out: standsOut(body, surface, rim, under) };
}
