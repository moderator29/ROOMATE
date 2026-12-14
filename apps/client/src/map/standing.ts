/**
 * How each destination stands, for the map (W-13).
 *
 * One registry, built once from the content that ships, and the player's own
 * papers and day read where they already live. The rule is in
 * `packages/sim/src/navigation/standing.ts`; nothing here decides anything.
 */

import { DESTINATION_LOCKS, type DestinationLock } from '@roomate/content';
import {
  buildRegistry,
  defaultRegistryInput,
  standingCounts,
  standingOf,
  type DestinationRecord,
  type Registry,
  type StandingView,
  type UnlockState,
} from '@roomate/sim';
import { useGameStore } from '../game/store.ts';
import { useJar } from '../state/jar.ts';

let built: Registry | null = null;

/** The destination registry, joined on first use and kept. */
export function destinationRegistry(): Registry {
  built ??= buildRegistry(defaultRegistryInput());
  return built;
}

/** The places a player navigates by: not the stops, not the rooms of a home. */
export function mapDestinations(): readonly DestinationRecord[] {
  return destinationRegistry().records.filter(
    (record) => record.source === 'place' && record.kind !== 'room' && record.kind !== 'country',
  );
}

/** What the player holds that a lock can ask for, read from the real stores. */
export function useUnlockState(): UnlockState {
  const papers = useJar((s) => s.papers);
  const day = useGameStore((s) => s.clock.day);
  return { papers: papers.map((paper) => paper.id), day };
}

export function standingFor(
  record: DestinationRecord,
  state: UnlockState,
  locks: readonly DestinationLock[] = DESTINATION_LOCKS,
): StandingView {
  return standingOf(record, locks, state);
}

export { standingCounts };
