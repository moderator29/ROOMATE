/**
 * The shade under a raccoon standing outdoors, soft and dark, drawn close to
 * the ground. The street's own disc is sized for a camera above; this one is
 * for a lens at chest height, where a shadow is a thin dark line at the feet.
 */

import { useEffect, useMemo } from 'react';
import { CanvasTexture } from 'three';

const SIZE = 128;

function shade(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const g = canvas.getContext('2d');
  if (g !== null) {
    const middle = SIZE / 2;
    const fall = g.createRadialGradient(middle, middle, 0, middle, middle, middle);
    fall.addColorStop(0, 'rgba(8, 10, 18, 0.85)');
    fall.addColorStop(0.35, 'rgba(8, 10, 18, 0.55)');
    fall.addColorStop(0.7, 'rgba(8, 10, 18, 0.16)');
    fall.addColorStop(1, 'rgba(8, 10, 18, 0)');
    g.fillStyle = fall;
    g.fillRect(0, 0, SIZE, SIZE);
  }
  return new CanvasTexture(canvas);
}

export function FootShadow({
  x,
  z,
  size,
}: {
  readonly x: number;
  readonly z: number;
  readonly size: number;
}): React.JSX.Element {
  const map = useMemo(shade, []);
  useEffect(
    () => () => {
      map.dispose();
    },
    [map],
  );
  return (
    <mesh position={[x, 0.004, z]} rotation-x={-Math.PI / 2} renderOrder={1}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}
