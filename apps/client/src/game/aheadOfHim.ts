/**
 * Starts on the next place before he sets off for it.
 *
 * The moment he picks somewhere on the map or on the Go sheet, and the moment
 * a door is in reach, its code and the pictures nearest its way in are asked
 * for. Choosing how to go, or the tap on the door, is then most of the wait.
 * It only fetches: nothing is built, so nothing he is doing now slows down.
 */

import { useEffect } from 'react';
import { filesOnArrival } from '@roomate/content';
import { useTravel } from '../map/travelStore.ts';
import { targetFor } from '../map/travelWorld.ts';
import { fetchPlaceCode } from './places.tsx';

const asked = new Set<string>();

/** Asks for what the door of this place will wait for, once a visit. */
export function fetchPlace(place: string): void {
  if (asked.has(place)) return;
  asked.add(place);
  /* A failure is met at the door, where there is another try. */
  fetchPlaceCode(place).catch(() => asked.delete(place));
  /*
   * Read to the end and dropped: it is the browser's cache that is being
   * filled. Behind whatever the place he is in still wants.
   */
  for (const url of filesOnArrival(place))
    void fetch(url, { priority: 'low' })
      .then((file) => file.arrayBuffer())
      .catch(() => undefined);
}

/** Watches for where he is heading: `inReach` are the places behind the doors beside him. */
export function useAheadOfHim(inReach: readonly string[]): void {
  const heading = useTravel((s) => s.destination);
  useEffect(() => {
    const target = heading === null ? null : targetFor(heading);
    if (target !== null) fetchPlace(target.place);
  }, [heading]);
  const doors = inReach.join(' ');
  useEffect(() => {
    if (doors !== '') doors.split(' ').forEach(fetchPlace);
  }, [doors]);
}
