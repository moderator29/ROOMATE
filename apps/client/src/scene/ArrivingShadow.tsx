/**
 * What stands where a raccoon is while his model is still on its way.
 *
 * It used to be a capsule in his fur colour, and on a slow phone that capsule
 * was the first raccoon an investor saw (FL-01). Now it is only the soft
 * shadow he will stand in: the floor knows someone is there, and the body
 * fades up onto it when the file arrives. Never a stand-in shape.
 */

import { useEffect, useMemo } from 'react';
import { CHARACTER_ARRIVING } from '@roomate/content';
import { perfStats } from '../perf/stats.ts';
import { softDisc } from './softDisc.ts';

export function ArrivingShadow({
  drawn = true,
}: {
  /** False for somebody nobody is to see coming: he still counts as on his way. */
  readonly drawn?: boolean;
}): React.JSX.Element {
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
      visible={drawn}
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
