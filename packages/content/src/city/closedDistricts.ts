/**
 * What a district nobody can enter yet says for itself: the one table of it.
 *
 * It tells the truth and no more. There is no date here, and nothing that
 * sounds as if a player could earn a way in, because there is nothing behind
 * the mist to be let into. Twelve words or fewer, no dates, no promises.
 */

/**
 * - `building`: being made now.
 * - `next`: first in line after that.
 * - `planned`: on the city plan and nothing more.
 */
export type ClosedState = 'building' | 'next' | 'planned';

export interface ClosedDistrict {
  readonly state: ClosedState;
  readonly line: string;
}

export const CLOSED_STATE_WORD: Readonly<Record<ClosedState, string>> = {
  building: 'Being built now',
  next: 'Next to be built',
  planned: 'Not built yet',
};

/** By the last part of a district's address. An open district's row is never read. */
export const CLOSED_DISTRICTS: Readonly<Record<string, ClosedDistrict>> = {
  'tower-quay': { state: 'building', line: 'The clock is up. The time on it is a guess.' },
  'the-green': { state: 'building', line: 'They are still filling the lake.' },
  lampside: { state: 'next', line: 'Somebody is still untangling the fairy lights.' },
  waterfront: { state: 'planned', line: 'The gulls have moved in early. They like it empty.' },
  'old-lanes': { state: 'planned', line: 'They got as far as the sofa.' },
  'ring-road': { state: 'planned', line: 'So far, one cone. It is a good cone.' },
  'silk-walk': { state: 'planned', line: 'The bags arrived before the shops did.' },
  hillcrest: { state: 'planned', line: 'They are still counting the stairs.' },
  'villa-estate': { state: 'planned', line: 'The gate came first. Naturally.' },
};
