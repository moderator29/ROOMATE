/**
 * What the renderer is actually doing, sampled once a second.
 *
 * This machine has no GPU — the end-to-end runs are software-rendered — so a
 * frame rate measured here would be a lie. Draw calls, triangles, geometries
 * and textures are not: they are what the scene asks of a device, and they
 * are the numbers the district's budget is written in.
 */

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';

export interface RenderCost {
  readonly calls: number;
  readonly triangles: number;
  readonly geometries: number;
  readonly textures: number;
  readonly programs: number;
}

interface MeasureProps {
  readonly onSample: (cost: RenderCost) => void;
}

export function Measure({ onSample }: MeasureProps): null {
  const gl = useThree((state) => state.gl);
  const last = useRef(0);

  /*
   * Count the whole frame, not its last pass.
   *
   * Left to itself the renderer zeroes its counters at the start of every
   * `render()`, so anything that renders more than once a frame (a sky, a
   * reflection, a probe) leaves only its own tiny pass behind: the rail
   * harness read 2 calls and 4 triangles for a station of thousands. So the
   * counters run across the frame and are read and zeroed here, once, before
   * the frame's own render.
   */
  useEffect(() => {
    const before = gl.info.autoReset;
    gl.info.autoReset = false;
    return () => {
      gl.info.autoReset = before;
    };
  }, [gl]);

  useFrame(({ clock }) => {
    const calls = gl.info.render.calls;
    const triangles = gl.info.render.triangles;
    gl.info.reset();
    const now = clock.getElapsedTime();
    if (now - last.current < 1) return;
    last.current = now;
    onSample({
      calls,
      triangles,
      geometries: gl.info.memory.geometries,
      textures: gl.info.memory.textures,
      programs: gl.info.programs?.length ?? 0,
    });
  });

  return null;
}
