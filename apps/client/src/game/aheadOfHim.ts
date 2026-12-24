/**
 * Starts on the next place before he sets off for it.
 *
 * The moment he picks somewhere on the map or on the Go sheet, and the moment
 * a door is in reach, its code and the pictures nearest its way in are asked
 * for. Choosing how to go, or the tap on the door, is then most of the wait.
 * It only fetches: nothing is built, so nothing he is doing now slows down.
 */

import { useEffect } from 'react';
import { filesOnArrival, firstSetOf, thresholdOf } from '@roomate/content';
import { useTravel } from '../map/travelStore.ts';
import { targetFor } from '../map/travelWorld.ts';
import { fetchDoorPictures } from '../threshold/fetchPictures.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { fetchPlaceCode } from './places.tsx';

const asked = new Set<string>();

/** Asks for what the door of this place will wait for, once a visit. */
export function fetchPlace(place: string): void {
  if (asked.has(place)) return;
  asked.add(place);
  /* A failure is met at the door, where there is another try. */
  fetchPlaceCode(place).catch(() => asked.delete(place));
  /* What its door waits for first and alone, then the rest, behind whatever the place he is in still wants. */
  void Promise.all(firstSetOf(place).map((url) => fill(url, 'auto'))).then(() => {
    for (const url of filesOnArrival(place)) void fill(url, 'low');
  });
}

/** Read to the end and dropped: it is the browser's cache that is being filled. */
async function fill(url: string, priority: RequestPriority): Promise<void> {
  try {
    await (await fetch(url, { priority })).arrayBuffer();
  } catch {
    /* The place asks for it again itself. */
  }
}

/** Asks for the picture of the way in to somewhere he may pick, the first thing he will see of it. */
export function fetchWayIn(to: string, picked = false): void {
  const target = targetFor(to);
  if (target !== null)
    fetchDoorPictures([thresholdOf(target.place, usePlace.getState().place, to)], picked);
}

/** He has picked it, on the map or on the Go sheet: its way in, and the place behind it. */
export function fetchPicked(to: string): void {
  fetchWayIn(to, true);
  const target = targetFor(to);
  if (target !== null) fetchPlace(target.place);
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
