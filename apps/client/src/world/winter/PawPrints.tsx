/** The paw prints in the snow outside Number 14 (`pawPrints.ts`), one draw call. */

import { useEffect, useMemo } from 'react';
import { DoubleSide, MeshStandardMaterial } from 'three';
import { FRONTAGE, WINTER } from '@roomate/content';
import { pawPrintGeometry, rowTrails } from './pawPrints.ts';

export function PawPrints(): React.JSX.Element {
  const geometry = useMemo(() => pawPrintGeometry(rowTrails(), FRONTAGE.surfaceY + 0.012), []);
  const material = useMemo(() => {
    /* The shade in a hollow of snow: the sky's blue, never a hole. */
    const shade = new MeshStandardMaterial({
      color: WINTER.printColour,
      roughness: 1,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      side: DoubleSide,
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
