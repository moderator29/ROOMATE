/**
 * What stands where a raccoon is while his model is still on its way: nothing.
 *
 * It was a capsule in his fur colour once (FL-01), and then the soft shadow
 * he would stand in, which was a shade on the floor under nobody. His shade
 * comes with his body now. This only counts him as coming, for the no-capsule
 * end-to-end test.
 */

import { useEffect } from 'react';
import { perfStats } from '../perf/stats.ts';

export function StillComing(): null {
  useEffect(() => {
    perfStats.raccoonsArriving += 1;
    return () => {
      perfStats.raccoonsArriving -= 1;
    };
  }, []);
  return null;
}
