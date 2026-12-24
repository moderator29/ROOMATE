/**
 * How everybody in a busy place throws a shadow: one part, for every place.
 *
 * - The sun takes each shadow from the lightest copy of a body, a quarter of
 *   the triangles, on the same bones (`castLight` in `perf/characterLod.ts`).
 * - Only a shadow that could be seen is drawn (`shadowSeen`).
 * - Under every foot lies a soft dark spot, one draw for all of them, so that
 *   nobody floats where the sun's shade does not reach, or far off, or at night.
 *
 * To switch it on:
 * - a room or a hall: `crowded: true` in its `INTERIOR_SETTINGS`;
 * - a place that brings its own light: `<PeopleShadows light={sun} />` beside
 *   that light, whose shadow is the one people are to throw. One light a scene:
 *   a second one would not see the light bodies;
 * - a street with the foundation's sun (`SunShadow.tsx`) throws them already.
 *   There, `<FootSpots />` alone adds the spots.
 */

import { useEffect, type RefObject } from 'react';
import { useThree } from '@react-three/fiber';
import type { DirectionalLight } from 'three';
import { PEOPLE_SHADOWS } from '@roomate/content';
import { FootSpots } from './FootSpots.tsx';
import { takeShadowOnly } from './shadowOnly.ts';

export function PeopleShadows({
  light,
}: {
  readonly light: RefObject<DirectionalLight | null>;
}): React.JSX.Element {
  const scene = useThree((state) => state.scene);
  useEffect(
    () =>
      light.current === null
        ? undefined
        : takeShadowOnly(scene, light.current, PEOPLE_SHADOWS.thrownWithinM),
    [light, scene],
  );
  return <FootSpots />;
}
