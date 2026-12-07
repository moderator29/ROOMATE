/**
 * One named tuning profile.
 *
 * Every number the simulation reads is gathered here under an id, so a later
 * country or difficulty pack can supply a different profile without a line
 * changing in `packages/sim`. Gate 1 ships exactly one.
 */

import { CLOCK } from './clock.js';
import { ECONOMY } from './economy.js';
import { INTERACT } from './interactions.js';
import { NEEDS } from './needs.js';

export interface TuningProfile {
  readonly id: string;
  readonly label: string;
  readonly currency: string;
  readonly clock: typeof CLOCK;
  readonly needs: typeof NEEDS;
  readonly economy: typeof ECONOMY;
  readonly interact: typeof INTERACT;
}

export const DEFAULT_TUNING: TuningProfile = {
  id: 'standard-lease',
  label: 'Flat 3B, standard lease',
  currency: 'RMC',
  clock: CLOCK,
  needs: NEEDS,
  economy: ECONOMY,
  interact: INTERACT,
};
