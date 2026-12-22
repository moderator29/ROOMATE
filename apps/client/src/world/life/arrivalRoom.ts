/**
 * Room to arrive in. When the player is put down on a street, whoever the
 * crowd already had on that spot, or between him and the lens behind him, is
 * not drawn until he has walked off and left them well behind; everybody else
 * carries on, and steps round him as they pass (`roundPlayer`).
 */

import type { CrowdPerson } from '@roomate/sim';

/** Metres: the ground kept clear, how far away the kept-back return, and a step too long to be a walk. */
export const ARRIVAL_ROOM = { clearM: 5, returnM: 16, jumpM: 6 } as const;

export interface ArrivalRoom {
  /** Takes the kept-back out of `people`, in place. */
  step(people: CrowdPerson[], viewer: { readonly x: number; readonly z: number }): void;
}

export function createArrivalRoom(): ArrivalRoom {
  const kept = new Set<string>();
  let last: { x: number; z: number } | null = null;
  return {
    step(people, viewer) {
      const far = (p: CrowdPerson): number => Math.hypot(p.x - viewer.x, p.z - viewer.z);
      const landed =
        last === null || Math.hypot(viewer.x - last.x, viewer.z - last.z) > ARRIVAL_ROOM.jumpM;
      last = { x: viewer.x, z: viewer.z };
      if (landed) {
        kept.clear();
        for (const person of people) if (far(person) < ARRIVAL_ROOM.clearM) kept.add(person.id);
      }
      if (kept.size === 0) return;
      let to = 0;
      for (const person of people) {
        if (kept.has(person.id) && far(person) > ARRIVAL_ROOM.returnM) kept.delete(person.id);
        if (!kept.has(person.id)) people[to++] = person;
      }
      people.length = to;
    },
  };
}
