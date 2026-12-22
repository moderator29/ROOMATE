/**
 * When the search for other players may speak out of doors.
 *
 * Nobody asked for it there, so "No players found" is said once a visit, not
 * at every door, and never to somebody new: he has yet to learn there is
 * anybody to find. An answer is always told, and clears the
 * slate. In the flat he invited people himself, so there it always speaks.
 */

import { create } from 'zustand';

interface SearchNoticeState {
  /** This visit has heard that nobody answered. */
  readonly told: boolean;
}

export const useSearchNotice = create<SearchNoticeState>()(() => ({ told: false }));

export interface SearchMoment {
  readonly outdoors: boolean;
  /** He is still being shown round, or has no job behind him yet. */
  readonly newHere: boolean;
  readonly told: boolean;
  readonly found: boolean;
}

export function searchIsQuiet({ outdoors, newHere, told, found }: SearchMoment): boolean {
  return outdoors && !found && (newHere || told);
}
