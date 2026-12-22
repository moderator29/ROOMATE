/**
 * The raccoons as the site shows them, read from the game's own tables:
 * names and taglines from `CHARACTERS`, personalities from `FLATMATES` and
 * `PERSONALITIES`, first lines from `GREETING`, and the trait bars from
 * the numbers the game's flatmate AI actually runs on. Nothing here is
 * written for the site; a raccoon with no tuning shows no bars.
 *
 * Only `profiles.test.ts` runs this. The page reads the result, kept in
 * `profiles.json`, so a visitor does not download the game's whole content.
 */

import { CHARACTERS, FLATMATES, GREETING, PERSONALITIES } from '@roomate/content';
import type { Profile } from './profiles.ts';

/** Goal weights run from about 0.4 to 1.8; the bars read them on 0 to 2. */
const WEIGHT_SCALE = 2;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function readProfiles(): readonly Profile[] {
  const flatIds = new Set(FLATMATES.map((mate) => mate.id));
  const ordered = [
    ...CHARACTERS.filter((c) => flatIds.has(c.id)),
    ...CHARACTERS.filter((c) => !flatIds.has(c.id)),
  ];
  return ordered.map((character) => {
    const mate = FLATMATES.find((m) => m.id === character.id);
    const personality =
      mate === undefined ? undefined : PERSONALITIES.find((p) => p.id === mate.personality);
    return {
      id: character.id,
      name: character.name,
      tagline: character.tagline,
      head: `/assets/portraits/${character.id}-head.png`,
      body: `/assets/portraits/${character.id}-body.png`,
      playable: character.playable,
      flatmate: mate !== undefined,
      accent: character.accentColour,
      personality:
        personality === undefined ? null : { name: personality.name, blurb: personality.blurb },
      greeting: GREETING[character.id] ?? null,
      traits:
        mate === undefined
          ? null
          : {
              tidiness: clamp01(mate.tidiness),
              temper: clamp01(mate.temper),
              appetite: clamp01(mate.weights.eat / WEIGHT_SCALE),
              work: clamp01(mate.weights.work / WEIGHT_SCALE),
              fun: clamp01(mate.weights.fun / WEIGHT_SCALE),
            },
    };
  });
}
