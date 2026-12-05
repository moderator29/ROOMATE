/**
 * What a roommate holds against you.
 *
 * Memory is a bounded list of grievances, not a history: at most
 * `AI.grievancesPerPerson` about any one person, and anything older than
 * `AI.grievanceDecayDays` stops counting. That keeps the save small and the
 * scoring loop short, and it means forgiveness is a property of the system
 * rather than a feature somebody has to write.
 */

import { AI } from '@roomate/content';
import type { Grievance, Relationship } from './types.js';

export function liveGrievances(
  grievances: readonly Grievance[],
  today: number,
): readonly Grievance[] {
  return grievances.filter((g) => today - g.day < AI.grievanceDecayDays);
}

/** How many undecayed grievances this raccoon holds against one person. */
export function grievanceCount(
  grievances: readonly Grievance[],
  aboutId: string,
  today: number,
): number {
  return liveGrievances(grievances, today).filter((g) => g.aboutId === aboutId).length;
}

export function addGrievance(
  grievances: readonly Grievance[],
  next: Grievance,
): readonly Grievance[] {
  const live = liveGrievances(grievances, next.day);
  const aboutSame = live.filter((g) => g.aboutId === next.aboutId);
  const trimmed =
    aboutSame.length >= AI.grievancesPerPerson ? live.filter((g) => g !== aboutSame[0]) : live;
  return [...trimmed, next];
}

/** Already annoyed about this particular thing, left in this particular place. */
export function hasGrievance(
  grievances: readonly Grievance[],
  aboutId: string,
  objectId: string,
  today: number,
): boolean {
  return liveGrievances(grievances, today).some(
    (g) => g.aboutId === aboutId && g.objectId === objectId,
  );
}

const NEUTRAL: Relationship = { withId: '', warmth: 0, trust: 0 };

export function relationshipWith(
  relationships: readonly Relationship[],
  withId: string,
): Relationship {
  return relationships.find((r) => r.withId === withId) ?? { ...NEUTRAL, withId };
}

function clamp100(value: number): number {
  return Math.max(-100, Math.min(100, value));
}

export function adjustRelationship(
  relationships: readonly Relationship[],
  withId: string,
  deltas: { readonly warmth?: number; readonly trust?: number },
): readonly Relationship[] {
  const current = relationshipWith(relationships, withId);
  const next: Relationship = {
    withId,
    warmth: clamp100(current.warmth + (deltas.warmth ?? 0)),
    trust: clamp100(current.trust + (deltas.trust ?? 0)),
  };
  const others = relationships.filter((r) => r.withId !== withId);
  return [...others, next];
}
