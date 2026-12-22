/**
 * The first scene of a new life, and the one place that says it is over.
 *
 * Whoever plays the scene calls `openingBegins` before the room is shown and
 * `openingIsOver` after its last line. In between the flat asks him nothing:
 * no tour card, task, chip, house event or other scene, and the keys are away.
 * The tour starts when it is over, with those who were in it counted as met.
 */

import type { CharacterId } from '@roomate/content';
import { create } from 'zustand';

interface Opening {
  readonly running: boolean;
  /** Who the scene introduced; the flat takes them off the list of strangers. */
  readonly met: readonly CharacterId[];
}

export const useOpening = create<Opening>(() => ({ running: false, met: [] }));

export function openingBegins(): void {
  useOpening.setState({ running: true, met: [] });
}

export function openingIsOver(met: readonly CharacterId[]): void {
  useOpening.setState({ running: false, met });
}
