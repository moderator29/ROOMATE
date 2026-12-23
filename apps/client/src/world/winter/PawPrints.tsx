/** Paw prints in the snow (`pawPrints.ts`), one draw call: those outside Number 14, or another place's. */

import { useEffect, useMemo } from 'react';
import { MeshStandardMaterial } from 'three';
import { FRONTAGE, WINTER } from '@roomate/content';
import { pawPrintGeometry, rowTrails, type Print } from './pawPrints.ts';

const ROW = rowTrails();

export function PawPrints({
  prints = ROW,
  y = FRONTAGE.surfaceY + 0.012,
}: {
  /** The Row's own, unless another place has been walked on. */
  readonly prints?: readonly Print[];
  readonly y?: number;
}): React.JSX.Element {
  const geometry = useMemo(() => pawPrintGeometry(prints, y), [prints, y]);
  const material = useMemo(() => {
    /* The shade in a hollow of snow: the sky's blue, never a hole. */
    const shade = new MeshStandardMaterial({
      color: WINTER.printColour,
      roughness: 1,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    return shade;
  }, []);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  return (
    <mesh
      geometry={geometry}
      material={material}
      receiveShadow
      userData={{ roomateNoSnow: true }}
    />
  );
}
