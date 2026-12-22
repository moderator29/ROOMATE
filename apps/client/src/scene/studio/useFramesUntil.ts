import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';

/** Often enough that a stage never looks stuck; the frames themselves run at full speed. */
const ASK_EVERY_MS = 50;

/**
 * Keeps a still canvas drawing until something in it is finished.
 *
 * A `demand` canvas draws only when asked, and a raccoon stays hidden for the
 * frames it takes to measure him. Asked from inside the frame alone, one
 * frame that never came left him hidden for good and the tile an empty set
 * (22 December). A clock outside the loop starts it again.
 */
export function useFramesUntil(done: boolean): void {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    if (done) return;
    invalidate();
    const asking = setInterval(invalidate, ASK_EVERY_MS);
    return () => {
      clearInterval(asking);
    };
  }, [done, invalidate]);
}
