/**
 * What the renderer is actually doing, sampled once a second.
 *
 * This machine has no GPU — the end-to-end runs are software-rendered — so a
 * frame rate measured here would be a lie. Draw calls, triangles, geometries
 * and textures are not: they are what the scene asks of a device, and they
 * are the numbers the district's budget is written in.
 */

import { useRef } from 'react';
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

  useFrame(({ clock }) => {
    const now = clock.getElapsedTime();
    if (now - last.current < 1) return;
    last.current = now;
    onSample({
      calls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      geometries: gl.info.memory.geometries,
      textures: gl.info.memory.textures,
      programs: gl.info.programs?.length ?? 0,
    });
  });

  return null;
}
