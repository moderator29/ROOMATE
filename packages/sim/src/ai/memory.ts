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

import {
  AI,
  COMEDY_TUNING,
  RESPOND,
  SCAR_DAYS,
  type BitRole,
  type ChoiceKind,
  type FlatScar,
} from '@roomate/content';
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

export function liveFondness(fondness: readonly Fondness[], today: number): readonly Fondness[] {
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

export function addFondness(fondness: readonly Fondness[], next: Fondness): readonly Fondness[] {
  const live = liveFondness(fondness, next.day);
  const aboutSame = live.filter((f) => f.aboutId === next.aboutId);
  const trimmed =
    aboutSame.length >= RESPOND.fondness.perPerson ? live.filter((f) => f !== aboutSame[0]) : live;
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
  return fondnessCount(fondness, aboutId, today) - grievanceCount(grievances, aboutId, today);
}

/*
 * The flat's own memory (`docs/design/COMEDY.md` §3.4).
 *
 * Grievances and fondness are what one raccoon holds about another. This is
 * what the flat holds about itself: which bits happened and who was caught,
 * the nicknames earned, and the scars on the flat (a lock on the fridge, a
 * rota on the wall). It is what makes the second three o'clock raid harder
 * than the first, and what the breakfast table brings up the next morning.
 * Bounded like the rest: anything older than `COMEDY_TUNING.memoryDays` goes.
 */

/** One bit that happened in this flat. */
export interface BitMemory {
  readonly runId: string;
  readonly bitId: string;
  readonly day: number;
  /** Who played which part, by actor id. */
  readonly cast: Readonly<Partial<Record<BitRole, string>>>;
  readonly choice: ChoiceKind;
  /** An excuse or a blame that the room believed. */
  readonly landed: boolean;
}

export interface NicknameMemory {
  readonly who: string;
  readonly name: string;
  readonly day: number;
}

export interface ScarMemory {
  readonly scar: FlatScar;
  readonly day: number;
  /** The first day it is gone. */
  readonly untilDay: number;
}

export interface FlatMemory {
  readonly bits: readonly BitMemory[];
  readonly nicknames: readonly NicknameMemory[];
  readonly scars: readonly ScarMemory[];
}

export function createFlatMemory(): FlatMemory {
  return { bits: [], nicknames: [], scars: [] };
}

/** Everything past remembering dropped. */
export function forgetOldBits(memory: FlatMemory, today: number): FlatMemory {
  return {
    bits: memory.bits.filter((bit) => today - bit.day < COMEDY_TUNING.memoryDays),
    nicknames: memory.nicknames.filter((n) => today - n.day < COMEDY_TUNING.nicknameDays),
    scars: memory.scars.filter((scar) => scar.untilDay > today),
  };
}

/** How many times this culprit has done this bit lately: its escalation level. */
export function timesDone(
  memory: FlatMemory,
  bitId: string,
  culpritId: string,
  today: number,
): number {
  return memory.bits.filter(
    (bit) =>
      bit.bitId === bitId &&
      bit.cast.culprit === culpritId &&
      today - bit.day < COMEDY_TUNING.escalationDays,
  ).length;
}

/** Whether a scar is on the flat today. */
export function scarUp(memory: FlatMemory, scar: FlatScar, today: number): boolean {
  return memory.scars.some((s) => s.scar === scar && s.day <= today && s.untilDay > today);
}

/** The nicknames somebody answers to today, newest first. */
export function nicknamesOf(memory: FlatMemory, who: string, today: number): readonly string[] {
  return memory.nicknames
    .filter((n) => n.who === who && today - n.day < COMEDY_TUNING.nicknameDays)
    .sort((a, b) => b.day - a.day)
    .map((n) => n.name);
}

/** A bit has happened: remember it, its nicknames and its scars. */
export function rememberBit(
  memory: FlatMemory,
  bit: BitMemory,
  marks: {
    readonly nicknames: readonly { readonly who: string; readonly name: string }[];
    readonly scars: readonly FlatScar[];
    readonly clearScars: readonly FlatScar[];
  },
): FlatMemory {
  const fresh = forgetOldBits(memory, bit.day);
  let nicknames = fresh.nicknames;
  for (const nick of marks.nicknames) {
    const mine = nicknames.filter((n) => n.who === nick.who && n.name !== nick.name);
    const others = nicknames.filter((n) => n.who !== nick.who);
    const kept = mine.slice(-(COMEDY_TUNING.nicknamesPerPerson - 1));
    nicknames = [...others, ...kept, { who: nick.who, name: nick.name, day: bit.day }];
  }
  const cleared = fresh.scars.filter((s) => !marks.clearScars.includes(s.scar));
  const scars = [
    ...cleared.filter((s) => !marks.scars.includes(s.scar)),
    ...marks.scars.map((scar) => ({ scar, day: bit.day, untilDay: bit.day + SCAR_DAYS[scar] })),
  ];
  return { bits: [...fresh.bits, bit], nicknames, scars };
}

/** The bits whose callback falls today: a nickname at breakfast, the lock still on. */
export function callbacksDue(
  memory: FlatMemory,
  today: number,
  afterDaysOf: (bitId: string) => readonly number[],
): readonly BitMemory[] {
  return memory.bits.filter((bit) => afterDaysOf(bit.bitId).includes(today - bit.day));
}
