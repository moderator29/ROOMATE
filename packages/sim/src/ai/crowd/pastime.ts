/**
 * What a background person is doing with their hands: reading a phone,
 * carrying shopping, holding a coffee, sweeping their step (`PASTIMES`).
 * The founder, 16 December: background people are never idle statues.
 *
 * Pure: the answer follows from who the person is (their id, seeded) and
 * what they are doing now, so it never flickers and every device agrees.
 */

import { PASTIMES } from '@roomate/content';
import { createRng, nextRandom, seedFromString } from '../../core/rng.js';
import type { CrowdPerson } from './crowd.js';

/**
 * `case` (a rolling suitcase), `grit` (a grit bin pushed ahead), `parcel` (a
 * box held in front in both paws) and `onion` (one, under inspection) are only
 * ever carried, never picked by `PASTIMES`.
 */
export type Pastime =
  'phone' | 'coffee' | 'shopping' | 'sweeping' | 'case' | 'grit' | 'parcel' | 'onion';

function unit(id: string, salt: string): number {
  return nextRandom(createRng(seedFromString(`${id}:${salt}`))).value;
}

function pick(id: string, shares: Readonly<Partial<Record<Pastime, number>>>): Pastime | null {
  const roll = unit(id, 'pastime');
  let cursor = 0;
  for (const [kind, share] of Object.entries(shares) as [Pastime, number][]) {
    cursor += share;
    if (roll < cursor) return kind;
  }
  return null;
}

export function pastimeOf(
  person: Pick<CrowdPerson, 'id' | 'activity' | 'reason' | 'workwear' | 'speed' | 'talk' | 'carry'>,
): Pastime | null {
  /* What a place gave them to carry stays in their hand, except on a seat. */
  if (person.carry !== undefined) return person.activity === 'sitting' ? null : person.carry;
  /* Talking is a pastime of its own: hands are for gestures. */
  if (person.talk !== undefined || person.activity === 'talking') return null;
  if (person.activity === 'queuing') return null;
  if (person.activity === 'sitting') return pick(person.id, PASTIMES.sitting);
  if (person.activity === 'walking' && person.speed > 0.05) {
    return pick(person.id, PASTIMES.walking);
  }
  if (person.reason === 'crossing') return null;
  if (person.workwear !== null && person.reason === null) {
    return unit(person.id, 'sweep') < PASTIMES.keeperSweeps ? 'sweeping' : null;
  }
  if (person.reason === 'checking') return pick(person.id, PASTIMES.checking);
  if (person.reason === 'waiting') return pick(person.id, PASTIMES.waiting);
  return pick(person.id, PASTIMES.standing);
}
