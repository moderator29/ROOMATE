/**
 * How each destination stands, for the map (W-13).
 *
 * Lane 15's one registry (`map/registry.ts`), and the player's own papers
 * and day read where they already live. The rule is in
 * `packages/sim/src/navigation/standing.ts`; nothing here decides anything.
 */

import { standingCounts, type DestinationRecord, type UnlockState } from '@roomate/sim';
import { useGameStore } from '../game/store.ts';
import { useJar } from '../state/jar.ts';
import { REGISTRY } from './registry.ts';

/** The places a player navigates by: not the stops, not the rooms of a home. */
export function mapDestinations(): readonly DestinationRecord[] {
  return REGISTRY.records.filter(
    (record) => record.source === 'place' && record.kind !== 'room' && record.kind !== 'country',
  );
}

/** What the player holds that a lock can ask for, read from the real stores. */
export function useUnlockState(): UnlockState {
  const papers = useJar((s) => s.papers);
  const day = useGameStore((s) => s.clock.day);
  return { papers: papers.map((paper) => paper.id), day };
}

export { standingCounts };
