/**
 * What stands where a raccoon is while his model is still on its way.
 *
 * It used to be a capsule in his fur colour, and on a slow phone that capsule
 * was the first raccoon an investor saw (FL-01). Now it is only the soft
 * shadow he will stand in: the floor knows someone is there, and the body
 * fades up onto it when the file arrives. Never a stand-in shape.
 */

import { useEffect, useMemo } from 'react';
import { CanvasTexture, type Texture } from 'three';
import { CHARACTER_ARRIVING } from '@roomate/content';
import { perfStats } from '../perf/stats.ts';

let disc: Texture | null = null;

/** One soft disc for every waiting raccoon, made on first use. */
export function softDisc(): Texture {
  if (disc !== null) return disc;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');
  if (g === null) throw new Error('2D canvas unavailable');
  const fall = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  fall.addColorStop(0, 'rgba(0,0,0,1)');
  fall.addColorStop(0.55, 'rgba(0,0,0,0.5)');
  fall.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = fall;
  g.fillRect(0, 0, size, size);
  disc = new CanvasTexture(canvas);
  return disc;
}

export function ArrivingShadow(): React.JSX.Element {
  const map = useMemo(softDisc, []);
  useEffect(() => {
    perfStats.raccoonsArriving += 1;
    return () => {
      perfStats.raccoonsArriving -= 1;
    };
  }, []);
  const { radius, opacity } = CHARACTER_ARRIVING;
  return (
    <mesh
      name="arriving-shadow"
      rotation-x={-Math.PI / 2}
      position-y={0.012}
      scale={[radius * 2, radius * 2, 1]}
      renderOrder={2}
    >
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={map} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
}
