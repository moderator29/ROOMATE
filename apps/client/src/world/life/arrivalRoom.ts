/**
 * Room to arrive in. When the player is put down on a street, whoever the
 * crowd already had on that spot, or between him and the lens behind him, is
 * not drawn until he has walked off and left them well behind; everybody else
 * carries on, and steps round him as they pass (`roundPlayer`). A shop's
 * keeper and whoever is in its queue stay: he lands at a counter to be
 * served, and a shop with nobody in it looks shut.
 */

import type { CrowdPerson } from '@roomate/sim';

/**
 * Metres: the ground kept clear behind him and round him, how far away the
 * kept-back return, and a step too long to be a walk. Behind him that is as far as
 * the lens and a step past it. For `holdS` seconds after the picture is up
 * nobody comes up from behind the lens either, so the first picture is his.
 */
export const ARRIVAL_ROOM = { clearM: 7, spotM: 1.6, holdS: 8, returnM: 16, jumpM: 6 } as const;

const atTheCounter = ({ id }: CrowdPerson): boolean => /^(keeper-|queue:)/.test(id);

export interface ArrivalRoom {
  /** Takes the kept-back out of `people`, in place. */
  step(
    people: CrowdPerson[],
    viewer: { readonly x: number; readonly z: number },
    /** Which way the picture looks, flat on the ground. */
    look: { readonly x: number; readonly z: number },
    dt: number,
    /** The player can see the street: false while the loading card is up. */
    shown?: boolean,
  ): void;
}

export function createArrivalRoom(): ArrivalRoom {
  const kept = new Set<string>();
  let last: { x: number; z: number } | null = null;
  let since = 0;
  let seen = false;
  return {
    step(people, viewer, look, dt, shown = true) {
      const far = (p: CrowdPerson): number => Math.hypot(p.x - viewer.x, p.z - viewer.z);
      const landed =
        last === null || Math.hypot(viewer.x - last.x, viewer.z - last.z) > ARRIVAL_ROOM.jumpM;
      last = { x: viewer.x, z: viewer.z };
      const lifted = shown && !seen;
      seen = shown;
      if (landed || lifted) {
        kept.clear();
        since = 0;
        for (const person of people) {
          if (atTheCounter(person)) continue;
          const ahead = (person.x - viewer.x) * look.x + (person.z - viewer.z) * look.z > 0;
          /* Somebody a few steps in front of him is the welcome, not in the way. */
          if (far(person) < (ahead ? ARRIVAL_ROOM.spotM : ARRIVAL_ROOM.clearM)) kept.add(person.id);
        }
      }
      /* A slow phone used the hold up behind the card. */
      if (shown) since += dt;
      if (since < ARRIVAL_ROOM.holdS)
        for (const person of people) {
          const behind = (person.x - viewer.x) * look.x + (person.z - viewer.z) * look.z < 0;
          const followsLens =
            Math.sin(person.facing) * look.x + Math.cos(person.facing) * look.z > 0.3;
          if (behind && followsLens && far(person) < ARRIVAL_ROOM.clearM) kept.add(person.id);
        }
      if (kept.size === 0) return;
      let to = 0;
      for (const person of people) {
        /* Behind their own counter, a keeper is in nobody's way. */
        if (person.id.startsWith('keeper-')) kept.delete(person.id);
        if (kept.has(person.id) && far(person) > ARRIVAL_ROOM.returnM) kept.delete(person.id);
        if (!kept.has(person.id)) people[to++] = person;
      }
      people.length = to;
    },
  };
}
