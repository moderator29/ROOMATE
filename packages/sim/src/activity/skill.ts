/**
 * Skills grow by doing. A skill is a running total of practice; its level is
 * read off the thresholds in `ACTIVITY.skillLevels`. Pure.
 */

import { ACTIVITY, type SkillId } from '@roomate/content';

/** Practice per skill. A skill never practised is simply missing. */
export type SkillBook = Readonly<Partial<Record<SkillId, number>>>;

/** The level a total of practice reaches, from 0 to the last threshold's index. */
export function skillLevel(practice: number): number {
  let level = 0;
  ACTIVITY.skillLevels.forEach((needed, index) => {
    if (practice >= needed) level = index;
  });
  return level;
}

/** The level a raccoon has in one skill. */
export function levelIn(book: SkillBook, skill: SkillId): number {
  return skillLevel(book[skill] ?? 0);
}

/** The book with practice added. Practice never goes down. */
export function addPractice(book: SkillBook, skill: SkillId, amount: number): SkillBook {
  if (amount <= 0) return book;
  return { ...book, [skill]: (book[skill] ?? 0) + Math.round(amount) };
}

/** How far through its current level a total of practice is, 0 to 1; 1 at the top level. */
export function levelProgress(practice: number): number {
  const level = skillLevel(practice);
  const from = ACTIVITY.skillLevels[level] ?? 0;
  const to = ACTIVITY.skillLevels[level + 1];
  if (to === undefined) return 1;
  return Math.min(1, Math.max(0, (practice - from) / (to - from)));
}
