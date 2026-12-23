/**
 * Every front on the plaza (`shopFronts.ts`), its goods and its sign. By
 * night the rooms behind the glass glow warm, so the podium reads as glass
 * lit from inside, the way `PLAZA-COMPLEX.md` §3 asks.
 */

import { useEffect, useMemo } from 'react';
import type { Brand } from '@roomate/content';
import { Pane } from './Pane.tsx';
import { yaw } from './finish.ts';
import { ShopGoods } from './ShopGoods.tsx';
import { goodsOf } from './shopGoods.ts';
import { frontGeometry, frontMeasure, type Front } from './shopFronts.ts';
import { SignFace } from './SignFace.tsx';

export function ShopFronts({
  fronts,
  brands,
  night,
}: {
  readonly fronts: readonly Front[];
  readonly brands: readonly Brand[];
  readonly night: boolean;
}): React.JSX.Element {
  const built = useMemo(() => frontGeometry(fronts), [fronts]);
  const goods = useMemo(
    () => fronts.flatMap(({ slot, brand, floor }) => goodsOf(slot, brand, floor)),
    [fronts],
  );
  useEffect(
    () => () => {
      const { outside, rooms, lamps, glass } = built;
      for (const geometry of [outside, rooms, lamps, glass]) geometry.dispose();
    },
    [built],
  );
  return (
    <>
      <mesh geometry={built.outside} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.5} metalness={0.12} />
      </mesh>
      <mesh geometry={built.rooms} userData-roomateNoSnow>
        {night ? (
          <meshBasicMaterial vertexColors color="#ffcf94" />
        ) : (
          <meshStandardMaterial vertexColors roughness={0.75} />
        )}
      </mesh>
      <mesh geometry={built.lamps} userData-roomateNoSnow>
        <meshBasicMaterial vertexColors toneMapped={false} />
      </mesh>
      <mesh geometry={built.glass}>
        <Pane />
      </mesh>
      <ShopGoods goods={goods} night={night} />
      {fronts.map(({ slot, brand, floor }) => {
        const { fasciaY, signWidth } = frontMeasure({ slot, floor });
        return (
          <group
            key={slot.id}
            position={[slot.x, floor, slot.z]}
            rotation={[0, yaw(slot.facing), 0]}
          >
            <SignFace
              brand={brand}
              brands={brands}
              night={night}
              width={signWidth}
              position={[0, fasciaY, slot.depth / 2 + 0.015]}
            />
          </group>
        );
      })}
    </>
  );
}
