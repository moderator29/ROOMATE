/**
 * Reading a question: what it is about, and which place it names.
 *
 * Plain word matching against `content/copilot/topics.ts`. No model, no
 * randomness: the same question always reads the same way, which is what
 * lets a test promise Nosy never names a place outside the registry.
 */

import {
  COPILOT_TOPICS,
  COPILOT_TUNING,
  PLACE_ASK_PREFIXES,
  PLACE_NAME_FILLER,
  type CopilotTopicDef,
} from '@roomate/content';
import type { CopilotPlace, PlaceSource } from './places.js';

/**
 * Lower case, letters, digits and single spaces only, cut to the longest
 * question Nosy accepts. Apostrophes are dropped rather than spaced, so
 * "where's" reads as "wheres".
 */
export function cleanQuestion(text: string): string {
  return text
    .slice(0, COPILOT_TUNING.maxQuestionChars)
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** True when `phrase` sits in `text` as whole words. Both already clean. */
export function hasPhrase(text: string, phrase: string): boolean {
  return ` ${text} `.includes(` ${phrase} `);
}

/** The first topic whose words appear in the question, or null. */
export function topicOf(clean: string): CopilotTopicDef | null {
  if (clean === '') return null;
  return COPILOT_TOPICS.find((topic) => topic.words.some((word) => hasPhrase(clean, word))) ?? null;
}

/**
 * The place name the player asked for, when the question asks for one place
 * ("where is the airport", "take me to the beach"). Undefined otherwise.
 */
export function askedPlaceName(clean: string): string | undefined {
  const prefix = PLACE_ASK_PREFIXES.find((start) => clean.startsWith(`${start} `));
  if (prefix === undefined) return undefined;
  const words = clean
    .slice(prefix.length + 1)
    .split(' ')
    .filter((word) => word !== '' && !PLACE_NAME_FILLER.includes(word));
  return words.length === 0 ? undefined : words.join(' ');
}

/** A place's name as a question would spell it, without a leading "the". */
function nameKey(place: CopilotPlace): string {
  return cleanQuestion(place.name).replace(/^the /, '');
}

/**
 * The registry place the question names, longest name first, so "the
 * market block" is not read as "market". Undefined when none is named.
 */
export function namedPlace(clean: string, source: PlaceSource): CopilotPlace | undefined {
  let best: CopilotPlace | undefined;
  let bestLength = 0;
  for (const place of source.all()) {
    const key = nameKey(place);
    if (key.length > bestLength && hasPhrase(clean, key)) {
      best = place;
      bestLength = key.length;
    }
  }
  return best;
}

/**
 * The place a player means by a word the registry keeps for it ("airport"),
 * for a question that asked for one place. Whole phrases only; a place you
 * go to beats the district it stands in; open beats listed. Undefined when
 * no keyword matches.
 */
export function placeByKeyword(asked: string, source: PlaceSource): CopilotPlace | undefined {
  const matches = source
    .all()
    .filter(
      (place) =>
        place.status !== 'closed' &&
        (place.keywords ?? []).some((word) => hasPhrase(asked, cleanQuestion(word))),
    );
  const rank = (place: CopilotPlace): number =>
    (place.purpose === 'area' ? 0 : 2) + (place.status === 'open' ? 1 : 0);
  return matches.reduce<CopilotPlace | undefined>(
    (best, place) => (best === undefined || rank(place) > rank(best) ? place : best),
    undefined,
  );
}

/** Shortest word worth matching on for "did you mean". */
const CLOSE_WORD_MIN = 4;

/**
 * A real place sharing a word with a name that matched nothing, for "did
 * you mean". Only open places are offered, first in registry order.
 */
export function closestPlace(asked: string, source: PlaceSource): CopilotPlace | undefined {
  const words = asked.split(' ').filter((word) => word.length >= CLOSE_WORD_MIN);
  if (words.length === 0) return undefined;
  return source
    .all()
    .find(
      (place) =>
        place.status === 'open' &&
        place.purpose !== 'area' &&
        words.some((word) => hasPhrase(nameKey(place), word)),
    );
}
