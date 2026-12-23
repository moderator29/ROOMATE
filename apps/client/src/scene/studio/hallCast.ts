/**
 * Who is in the hall: the one standing here, the one on his way in, and
 * whoever is still on his way out.
 *
 * Pure. A tap asks for somebody; he waits behind the wall until his model is
 * ready, and only then does the one standing here go, so the hall is never
 * empty. The latest tap wins: whoever was asked for before and has not come
 * in yet is simply not coming, so a thumb run along the tray never leaves a
 * queue at the door.
 */

import type { CharacterId } from '@roomate/content';
import { HALL_PLACES } from './hallCues.ts';

export type HallPart = 'coming' | 'here' | 'going';

export interface HallActor {
  readonly key: number;
  readonly id: CharacterId;
  readonly part: HallPart;
  /** Which of the hall's places his feet are kept in (`hallCues.ts`); -1 until he comes in. */
  readonly place: number;
  /** The first one is standing here when the hall is first seen. */
  readonly first: boolean;
}

/** At most this many are seen leaving at once: with the one here, the hall's three places. */
const LEAVING = HALL_PLACES - 1;

export function openHall(id: CharacterId): readonly HallActor[] {
  return [{ key: 0, id, part: 'here', place: 0, first: true }];
}

const nextKey = (cast: readonly HallActor[]): number =>
  Math.max(...cast.map((actor) => actor.key)) + 1;

/** Somebody has been asked for. Asking for the one who is here calls anybody else off. */
export function askFor(cast: readonly HallActor[], id: CharacterId): readonly HallActor[] {
  const coming = cast.find((actor) => actor.part === 'coming');
  const here = cast.find((actor) => actor.part === 'here');
  if (coming?.id === id) return cast;
  if (here?.id === id && coming === undefined) return cast;
  const rest = cast.filter((actor) => actor.part !== 'coming');
  if (here?.id === id) return rest;
  return [...rest, { key: nextKey(cast), id, part: 'coming', place: -1, first: false }];
}

/**
 * He is ready: he comes in and the one standing here goes. `unseen` is true
 * if that one has not got through the door himself yet; then he just is not
 * there, rather than running out behind the one who replaced him.
 */
export function comeIn(
  cast: readonly HallActor[],
  key: number,
  unseen: boolean,
): readonly HallActor[] {
  if (cast.find((actor) => actor.key === key)?.part !== 'coming') return cast;
  const others = cast.flatMap((actor): HallActor[] => {
    if (actor.part === 'coming') return [];
    if (actor.part === 'going') return [actor];
    return unseen ? [] : [{ ...actor, part: 'going' }];
  });
  const going = others.slice(-LEAVING);
  const free = Array.from({ length: HALL_PLACES }, (_, place) => place).find(
    (place) => !going.some((actor) => actor.place === place),
  );
  return [
    ...going,
    ...cast.flatMap((actor): HallActor[] =>
      actor.key === key ? [{ ...actor, part: 'here', place: free ?? 0 }] : [],
    ),
  ];
}

/** He is out of sight. */
export function gone(cast: readonly HallActor[], key: number): readonly HallActor[] {
  return cast.filter((actor) => actor.key !== key || actor.part !== 'going');
}
