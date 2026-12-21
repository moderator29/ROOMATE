/**
 * Redraws a light's shadow map every few frames instead of every one.
 *
 * Three redraws every caster into every shadow map each frame. Walls,
 * furniture and buildings do not move, and a walking raccoon's shadow one
 * frame late is centimetres; so the map is drawn on the tier's beat
 * (`TierSettings.shadowEvery`) and kept in between.
 */

import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { DirectionalLight } from 'three';

/** Whether the frame `count` frames on is one to draw the shadows in. */
export function shadowDue(count: number, every: number): boolean {
  return every <= 1 || count % every === 0;
}

/** True on the frames this light's map is redrawn: move its camera only then. */
export function useShadowCadence(
  light: { readonly current: DirectionalLight | null },
  every: number,
): { readonly current: boolean } {
  const count = useRef(0);
  const due = useRef(true);
  useEffect(() => {
    const shadow = light.current?.shadow;
    if (shadow === undefined) return undefined;
    shadow.autoUpdate = every <= 1;
    shadow.needsUpdate = true;
    return () => {
      shadow.autoUpdate = true;
    };
  }, [light, every]);
  useFrame(() => {
    due.current = shadowDue(count.current, every);
    count.current += 1;
    if (due.current && light.current !== null) light.current.shadow.needsUpdate = true;
  });
  return due;
}
