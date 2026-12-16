/**
 * What the player's Papers actually allow, and when they lapse.
 *
 * `packages/content/src/profile/documents.ts` holds the paperwork: the
 * offices, the fees, the runs and what each one unlocks. These are the rules
 * over that data, which CLAUDE.md §8 puts here rather than in content.
 *
 * Nothing reads a clock: every answer is against a sim day handed in.
 */

import {
  PAPER_REFUSAL,
  PAPER_WARNING_DAYS,
  documentById,
  type HeldDocument,
  type Permission,
} from '@roomate/content';

/** Days left before a paper must be renewed. Infinite for the ones that never lapse. */
export function daysLeft(held: HeldDocument, today: number): number {
  const def = documentById(held.id);
  if (def === undefined) return 0;
  if (def.validDays === 0) return Number.POSITIVE_INFINITY;
  return Math.max(0, def.validDays - (today - held.issuedDay));
}

/** Whether a held paper is still in date on a given day. */
export function documentValid(held: HeldDocument, today: number): boolean {
  const def = documentById(held.id);
  if (def === undefined) return false;
  if (def.validDays === 0) return true;
  return today - held.issuedDay < def.validDays;
}

/** Whether the player may do a thing, on the strength of their papers. */
export function allowed(
  held: readonly HeldDocument[],
  permission: Permission,
  today: number,
): boolean {
  return held.some(
    (doc) =>
      documentValid(doc, today) && (documentById(doc.id)?.unlocks.includes(permission) ?? false),
  );
}

/**
 * Papers about to lapse, soonest first: the nudge on the Jar and the Den.
 *
 * Only ones that are still valid. A paper that has already lapsed is not
 * "about to lapse" — it belongs in the list of what needs replacing, and
 * leaving it here parked it at nought days for ever.
 */
export function expiringSoon(
  held: readonly HeldDocument[],
  today: number,
  withinDays = PAPER_WARNING_DAYS,
): readonly HeldDocument[] {
  return held
    .filter((doc) => {
      if (!documentValid(doc, today)) return false;
      const left = daysLeft(doc, today);
      return Number.isFinite(left) && left <= withinDays;
    })
    .sort((a, b) => daysLeft(a, today) - daysLeft(b, today));
}

/** Papers that have run out and need replacing. */
export function lapsed(held: readonly HeldDocument[], today: number): readonly HeldDocument[] {
  return held.filter((doc) => !documentValid(doc, today));
}

export type PaperApplication =
  | {
      readonly ok: true;
      /** The papers held after it is issued: one of each, the new one dated today. */
      readonly papers: readonly HeldDocument[];
      readonly feeMinor: number;
    }
  | { readonly ok: false; readonly reason: string };

/**
 * Apply for a paper at its office on sim day `today`.
 *
 * Issued when what it needs is held and in date, and when it is not already
 * held in date (one inside `PAPER_WARNING_DAYS` of lapsing may be renewed).
 * The fee is the caller's to take from the wallet; nothing is issued here
 * until it has.
 */
export function applyForPaper(
  held: readonly HeldDocument[],
  id: string,
  today: number,
): PaperApplication {
  const def = documentById(id);
  if (def === undefined) return { ok: false, reason: PAPER_REFUSAL.unknown };
  const current = held.find((paper) => paper.id === id);
  if (current !== undefined && daysLeft(current, today) > PAPER_WARNING_DAYS) {
    return { ok: false, reason: PAPER_REFUSAL.held };
  }
  if (
    def.needs !== undefined &&
    !held.some((paper) => paper.id === def.needs && documentValid(paper, today))
  ) {
    return { ok: false, reason: PAPER_REFUSAL.needs };
  }
  return {
    ok: true,
    papers: [...held.filter((paper) => paper.id !== id), { id, issuedDay: today }],
    feeMinor: def.feeMinor,
  };
}
