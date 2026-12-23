/**
 * A pane a place draws itself, that he can stand behind. It goes like a wall
 * while it is between the lens and him (`wallFade.ts`): seen through milky
 * glass he looked like a ghost.
 */

import { useEffect, useMemo } from 'react';
import { DoubleSide, FrontSide, MeshStandardMaterial } from 'three';
import { fadeNearCamera } from './wallFade.ts';

export function ClearGlass({
  color,
  opacity,
  roughness = 0.1,
  bothSides = false,
}: {
  readonly color: string;
  readonly opacity: number;
  readonly roughness?: number;
  readonly bothSides?: boolean;
}): React.JSX.Element {
  const material = useMemo(() => {
    const glass = new MeshStandardMaterial({
      color,
      opacity,
      roughness,
      transparent: true,
      depthWrite: false,
      side: bothSides ? DoubleSide : FrontSide,
    });
    fadeNearCamera(glass);
    return glass;
  }, [color, opacity, roughness, bothSides]);
  useEffect(
    () => () => {
      material.dispose();
    },
    [material],
  );
  return <primitive object={material} attach="material" />;
}
