/**
 * The shop's goods standing in a room: every bay and every loose thing the
 * place holds, joined into one mesh a surface.
 */

import { useEffect, useMemo } from 'react';
import {
  type GoodsObjectKind,
  type InteriorObjectDef,
  type MaterialSwap,
  swapColour,
} from '@roomate/content';
import { stillCaster } from '../../../render/stillCasters.ts';
import { cutDepthMaterial, paintedMaterialFor } from '../materials.ts';
import type { PropBuilder } from '../registry.ts';
import { composeMatrix, paintParts, placeParts } from '../shapes.tsx';
import { GOODS_BAY_BUILDERS } from './bays.ts';
import { GOODS_BUILDERS } from './index.ts';

const GOODS: Record<GoodsObjectKind, PropBuilder> = { ...GOODS_BUILDERS, ...GOODS_BAY_BUILDERS };

export interface GoodsObject extends InteriorObjectDef {
  readonly kind: GoodsObjectKind;
}

interface ShopGoodsProps {
  readonly objects: readonly GoodsObject[];
  /** The interior's recolouring, as every other prop takes it. */
  readonly swap: MaterialSwap;
  readonly still: boolean;
}

export function ShopGoods({ objects, swap, still }: ShopGoodsProps): React.JSX.Element {
  const meshes = useMemo(
    () =>
      paintParts(
        objects.flatMap((object) =>
          placeParts(
            GOODS[object.kind](object).map((part) => ({
              ...part,
              colour: swapColour(swap, part.colour),
            })),
            composeMatrix(
              [object.x, object.elevation ?? 0, object.z],
              [0, (object.rotation * Math.PI) / 180, 0],
            ),
          ),
        ),
      ),
    [objects, swap],
  );
  useEffect(
    () => () => {
      for (const { geometry } of meshes) geometry.dispose();
    },
    [meshes],
  );
  return (
    <group name="shop-goods">
      {meshes.map(({ key, geometry, surface, opacity }) => (
        <mesh
          key={key}
          ref={still ? stillCaster : null}
          geometry={geometry}
          material={paintedMaterialFor(surface, opacity)}
          castShadow={surface !== 'glass' && surface !== 'glow'}
          customDepthMaterial={cutDepthMaterial(false)}
          receiveShadow={surface !== 'glass'}
          renderOrder={surface === 'glass' ? 1 : 0}
        />
      ))}
    </group>
  );
}
