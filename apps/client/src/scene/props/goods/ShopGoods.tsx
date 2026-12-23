/**
 * The shop's goods standing in a room: every bay and every loose thing the
 * place holds, joined into one mesh a surface.
 */

import { useEffect, useMemo } from 'react';
import {
  type GoodsBayKind,
  goodsBayNameOf,
  type GoodsObjectKind,
  isGoodsBay,
  type InteriorObjectDef,
  type MaterialSwap,
  swapColour,
} from '@roomate/content';
import { stillCaster } from '../../../render/stillCasters.ts';
import { paintedMaterialFor, pieceDepthMaterial } from '../materials.ts';
import type { PropBuilder } from '../registry.ts';
import { composeMatrix, paintParts, placeParts } from '../shapes.tsx';
import { FULL_BAYS, GOODS_BAY_BUILDERS, LIGHT_BAY_BUILDERS } from './bays.ts';
import { GOODS_BUILDERS } from './index.ts';
import { ShelfLife } from './ShelfLife.tsx';

type Builders = Record<GoodsObjectKind, PropBuilder>;
const FULL: Builders = { ...GOODS_BUILDERS, ...GOODS_BAY_BUILDERS };
const LIGHT: Builders = { ...GOODS_BUILDERS, ...LIGHT_BAY_BUILDERS };

interface GoodsBay extends GoodsObject {
  readonly kind: GoodsBayKind;
}
const isBay = (object: GoodsObject): object is GoodsBay => isGoodsBay(object.kind);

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
  const meshes = useMemo(() => {
    const builders = objects.filter(isBay).length > FULL_BAYS ? LIGHT : FULL;
    return paintParts(
      objects.flatMap((object) =>
        placeParts(
          builders[object.kind](object).map((part) => ({
            ...part,
            colour: swapColour(swap, part.colour),
          })),
          composeMatrix(
            [object.x, object.elevation ?? 0, object.z],
            [0, (object.rotation * Math.PI) / 180, 0],
          ),
        ),
      ),
    );
  }, [objects, swap]);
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
          customDepthMaterial={pieceDepthMaterial(false)}
          receiveShadow={surface !== 'glass'}
          renderOrder={surface === 'glass' ? 1 : 0}
        />
      ))}
      {objects.filter(isBay).map(({ id, kind, x, z, elevation = 0, rotation }) => (
        <ShelfLife
          key={id}
          name={goodsBayNameOf(kind)}
          at={[x, elevation, z]}
          turn={(rotation * Math.PI) / 180}
        />
      ))}
    </group>
  );
}
