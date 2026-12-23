import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { DAILY_STREAK } from '@roomate/content';

vi.mock('../../ui/index.ts', () => ({
  Sheet: ({ title, children }: { title: string; children?: ReactNode }) =>
    createElement('section', null, title, children),
  Button: ({ children }: { children?: ReactNode }) => createElement('button', null, children),
}));

/** What the store holds: the test puts a payment in it on purpose. */
let milestones: readonly unknown[] = [];
vi.mock('../../state/dailyStreak.ts', () => ({
  useDailyStreak: (pick: (state: object) => unknown) =>
    pick({ milestones, dismissMilestone: () => undefined }),
}));

const { StreakMilestone } = await import('./StreakMilestone.tsx');

describe('the milepost card', () => {
  it.each(DAILY_STREAK.milestones)('says day $days and a line, and never coins', (milepost) => {
    milestones = [
      { days: milepost.days, paid: { rewardMinor: milepost.rewardMinor, ledgerId: 7 } },
    ];
    const card = renderToStaticMarkup(createElement(StreakMilestone));
    expect(card).toContain(`${String(milepost.days)} days played`);
    expect(card).not.toMatch(/coin|wallet|reward|prize|ledger|bank/i);
  });
});
