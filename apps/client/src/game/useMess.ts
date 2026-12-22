/**
 * What neglect has left lying about the flat, as objects for the scene.
 *
 * Cleanliness falls a little on every step of the sim, and the flat's props
 * are merged into shared geometry, so a list made afresh from the number
 * rebuilt every piece of furniture in the flat eight times a second. The
 * list only really changes when the number crosses one of the lines in
 * `MESS_STATES`, so that is what this follows.
 */

import { useMemo } from 'react';
import { messObjects, type ObjectDef } from '@roomate/content';
import { useGameStore } from './store.ts';

/** Which mess is out, as one string: the same string, the same flat. */
export function messKey(cleanliness: number): string {
  return messObjects({ cleanliness })
    .map((object) => object.id)
    .join(' ');
}

export function useMess(): readonly ObjectDef[] {
  const key = useGameStore((s) => messKey(s.household.cleanliness));
  return useMemo(() => {
    const out = new Set(key.split(' '));
    return messObjects({ cleanliness: 0 }).filter((object) => out.has(object.id));
  }, [key]);
}
