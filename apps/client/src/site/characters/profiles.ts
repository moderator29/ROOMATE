/**
 * The raccoons as the site shows them. `profiles.json` is written from the
 * game's tables by `readProfiles.ts`, and `profiles.test.ts` fails when the
 * two differ (run that file with `--update=all` to write it again).
 */

import type { CharacterId } from '@roomate/content';
import WRITTEN from './profiles.json';

export type TraitId = 'tidiness' | 'temper' | 'appetite' | 'work' | 'fun';

export interface Profile {
  readonly id: CharacterId;
  readonly name: string;
  readonly tagline: string;
  readonly head: string;
  readonly body: string;
  readonly playable: boolean;
  readonly flatmate: boolean;
  readonly accent: string;
  readonly personality: { readonly name: string; readonly blurb: string } | null;
  readonly greeting: string | null;
  /** 0 to 1 each, or null when the game has no tuning for this raccoon. */
  readonly traits: Readonly<Record<TraitId, number>> | null;
}

/* Safe: the test holds the file to `readProfiles`, which is typed. */
const PROFILES = WRITTEN as readonly Profile[];

export function profiles(): readonly Profile[] {
  return PROFILES;
}
