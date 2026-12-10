/**
 * The jobs the cat leaves, and who actually did them.
 *
 * This is the ledger the comedy and the grievance both come out of. A
 * behaviour leaves a job; a job sits there until somebody deals with it;
 * and the ledger remembers **which** somebody, because the whole feeling the
 * founder asked for is "I did not bring this animal and I am cleaning up
 * after it". A count of jobs done would have been cheaper and would have
 * thrown that away.
 *
 * Pure, and separate from `CatState` on purpose: this list changes when
 * something happens, not every tick, so it is not on the hot sync path.
 */

import { CAT, catJob, type CatJobKind, type CharacterId } from '@roomate/content';

/** One outstanding job. */
export interface CatJobItem {
  readonly kind: CatJobKind;
  /** The sim day it was left. A job still here tomorrow costs bonds. */
  readonly madeOnDay: number;
}

export interface CatLedger {
  /** Outstanding, oldest first. */
  readonly open: readonly CatJobItem[];
  /** Jobs cleared, by whoever cleared them. */
  readonly cleared: Readonly<Record<string, number>>;
  /**
   * Pieces of chaos the owner answers for: a raid, a breakage, a night of
   * noise, a cat that went quiet. Counted since move-in and never reset, so
   * a bond reflects the whole tenancy rather than the last hour.
   */
  readonly grievances: number;
}

export function createCatLedger(): CatLedger {
  return { open: [], cleared: {}, grievances: 0 };
}

/** Leaves a job for somebody. The same kind can be outstanding twice. */
export function addCatJob(ledger: CatLedger, kind: CatJobKind, day: number): CatLedger {
  return { ...ledger, open: [...ledger.open, { kind, madeOnDay: day }] };
}

/** Records one more thing the owner answers for. */
export function addCatGrievance(ledger: CatLedger): CatLedger {
  return { ...ledger, grievances: ledger.grievances + 1 };
}

export type CatJobRefusal = 'no-job';

export interface CatJobCleared {
  readonly ledger: CatLedger;
  /** Points of flat cleanliness doing it puts back. */
  readonly cleanlinessRestore: number;
  /** Sim minutes it took. */
  readonly minutes: number;
}

export type CatJobResult =
  | { readonly ok: true; readonly value: CatJobCleared }
  | { readonly ok: false; readonly reason: CatJobRefusal };

/**
 * Somebody deals with one job of a kind, oldest first.
 *
 * Refuses rather than silently doing nothing: a screen that offered the
 * button has to be told it was wrong, which is the rule the rest of the sim
 * keeps and the reason nothing here clamps quietly.
 */
export function clearCatJob(ledger: CatLedger, kind: CatJobKind, who: CharacterId): CatJobResult {
  const index = ledger.open.findIndex((job) => job.kind === kind);
  if (index < 0) return { ok: false, reason: 'no-job' };
  const def = catJob(kind);
  const open = [...ledger.open.slice(0, index), ...ledger.open.slice(index + 1)];
  const done = (ledger.cleared[who] ?? 0) + 1;
  return {
    ok: true,
    value: {
      ledger: { ...ledger, open, cleared: { ...ledger.cleared, [who]: done } },
      cleanlinessRestore: def.cleanlinessRestore,
      minutes: def.minutes,
    },
  };
}

/** Outstanding jobs, all of them or only one kind. */
export function openCatJobs(ledger: CatLedger, kind?: CatJobKind): readonly CatJobItem[] {
  return kind === undefined ? ledger.open : ledger.open.filter((job) => job.kind === kind);
}

/** Jobs that have been sitting there since a previous day. */
export function staleCatJobs(ledger: CatLedger, day: number): readonly CatJobItem[] {
  return ledger.open.filter((job) => day - job.madeOnDay >= CAT.bond.staleAfterDays);
}

/** How many of the cat's jobs this one has done. */
export function catJobsClearedBy(ledger: CatLedger, who: CharacterId): number {
  return ledger.cleared[who] ?? 0;
}

/** Jobs cleared by everybody. */
export function catJobsCleared(ledger: CatLedger): number {
  return Object.values(ledger.cleared).reduce((sum, count) => sum + count, 0);
}

/**
 * How many jobs this one has done beyond an even split.
 *
 * Zero when they have done their share or less. This is the number the
 * grievance is scored from: it is not "did you help", it is "are you the one
 * who always does it".
 */
export function catJobsOverShare(
  ledger: CatLedger,
  who: CharacterId,
  residents: readonly CharacterId[],
): number {
  if (residents.length === 0) return 0;
  const share = catJobsCleared(ledger) / residents.length;
  return Math.max(0, catJobsClearedBy(ledger, who) - share);
}
