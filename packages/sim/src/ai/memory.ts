/**
 * What a roommate holds against you, and what it holds for you.
 *
 * Grievances are the first half of the file. They are a bounded list, not a
 * history: at most `AI.grievancesPerPerson` about any one person, and
 * anything older than
 * `AI.grievanceDecayDays` stops counting. That keeps the save small and the
 * scoring loop short, and it means forgiveness is a property of the system
 * rather than a feature somebody has to write.
 *
 * Fondness, in the second half, is the same shape for the good moments. It
 * was missing, and that asymmetry was the gap: a flat that remembers only
 * the plates you left reads as a flat full of people who do not like you.
 */

import { AI, RESPOND } from '@roomate/content';
import type { Fondness, Grievance, Relationship } from './types.js';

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

/*
 * The other half of memory.
 *
 * Everything above this line is what a roommate holds against you, and until
 * now that was all memory was: a bounded, decaying list of complaints. A
 * player could cover somebody's rent, wash their plates for a week and make
 * them laugh, and the flat kept not one record of it — the warmth was scored
 * the moment it happened and then there was nothing to remember it by.
 *
 * These four functions are the grievance four, mirrored, with the two
 * numbers that differ taken from `RESPOND.fondness`: a good moment is kept
 * for seven days against a grudge's three, and six of them per person
 * against eight. `respondTo` reads both lists in the same breath.
 */

export function liveFondness(
  fondness: readonly Fondness[],
  today: number,
): readonly Fondness[] {
  return fondness.filter((f) => today - f.day < RESPOND.fondness.decayDays);
}

/** How many undecayed good moments this raccoon holds about one person. */
export function fondnessCount(
  fondness: readonly Fondness[],
  aboutId: string,
  today: number,
): number {
  return liveFondness(fondness, today).filter((f) => f.aboutId === aboutId).length;
}

export function addFondness(
  fondness: readonly Fondness[],
  next: Fondness,
): readonly Fondness[] {
  const live = liveFondness(fondness, next.day);
  const aboutSame = live.filter((f) => f.aboutId === next.aboutId);
  const trimmed =
    aboutSame.length >= RESPOND.fondness.perPerson
      ? live.filter((f) => f !== aboutSame[0])
      : live;
  return [...trimmed, next];
}

/** Already pleased about this particular thing. A gift is remembered once. */
export function hasFondness(
  fondness: readonly Fondness[],
  aboutId: string,
  objectId: string,
  today: number,
): boolean {
  return liveFondness(fondness, today).some(
    (f) => f.aboutId === aboutId && f.objectId === objectId,
  );
}

/**
 * Where a person stands in this raccoon's memory, on balance: good moments
 * minus grudges, both live, both about the same person.
 *
 * Not a relationship — `Relationship` is the running score and moves on
 * every interaction. This is what is still being *held*, which is the thing
 * that colours how the next approach is answered.
 */
export function memoryBalance(
  grievances: readonly Grievance[],
  fondness: readonly Fondness[],
  aboutId: string,
  today: number,
): number {
  return (
    fondnessCount(fondness, aboutId, today) - grievanceCount(grievances, aboutId, today)
  );
}
