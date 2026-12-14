/**
 * The ear counts the people near it, so the street sounds as full as it is.
 *
 * The founder, 14 December: neat streets, not crowded. Lane 17 draws fewer
 * people; this makes the walla, the other feet and the stall calls follow
 * the people actually within earshot instead of a fixed busy bed. Twice a
 * second, one loop over the crowd's own array, no allocation.
 */

import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CROWD_HEARING } from '@roomate/content';
import { setNearbyPeople } from './engine/engine.ts';

interface Placed {
  readonly x: number;
  readonly z: number;
}

export function CrowdEar({
  peopleRef,
  viewerRef,
}: {
  readonly peopleRef: { readonly current: readonly Placed[] };
  readonly viewerRef: { readonly current: Placed };
}): null {
  const since = useRef(0);

  useEffect(
    () => () => {
      setNearbyPeople(null);
    },
    [],
  );

  useFrame((_, delta) => {
    since.current += delta;
    if (since.current < 1 / CROWD_HEARING.countHz) return;
    since.current = 0;
    const { x, z } = viewerRef.current;
    const reach = CROWD_HEARING.radius * CROWD_HEARING.radius;
    let count = 0;
    for (const person of peopleRef.current) {
      const dx = person.x - x;
      const dz = person.z - z;
      if (dx * dx + dz * dz <= reach) count += 1;
    }
    setNearbyPeople(count);
  });

  return null;
}
