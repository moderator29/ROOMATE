/**
 * The day-end card: how the flat judges you when the lights go off.
 *
 * Three verdicts, chosen by the sim from the day's score. The verdict line is
 * the headline; the body is one warm line that sets up tomorrow.
 */

export type DayVerdict = 'good' | 'mixed' | 'disaster';

export interface DayVerdictCopy {
  readonly verdict: { readonly id: string; readonly text: string };
  readonly body: { readonly id: string; readonly text: string };
}

export const DAY_END_COPY = {
  good: {
    verdict: { id: 'dayend.good.verdict', text: 'A good day in the trenches' },
    body: { id: 'dayend.good.body', text: 'Fed, clean, solvent. Do it again tomorrow.' },
  },
  mixed: {
    verdict: { id: 'dayend.mixed.verdict', text: 'You survived it' },
    body: { id: 'dayend.mixed.body', text: 'Some things slipped. The flat still stands.' },
  },
  disaster: {
    verdict: { id: 'dayend.disaster.verdict', text: 'That was a disaster' },
    body: { id: 'dayend.disaster.body', text: 'Sleep on it. Tomorrow can only improve.' },
  },
} as const satisfies Readonly<Record<DayVerdict, DayVerdictCopy>>;

/** The card around the verdict. */
export const DAY_END_PANEL_COPY = {
  title: { id: 'dayend.panel.title', text: 'Day {day} done' },
  coinsEarned: { id: 'dayend.panel.coins', text: 'Coins earned' },
  choresDone: { id: 'dayend.panel.chores', text: 'Chores done' },
  mealsEaten: { id: 'dayend.panel.meals', text: 'Meals eaten' },
  xpEarned: { id: 'dayend.panel.xp', text: 'XP earned' },
  continueAction: { id: 'dayend.panel.continue', text: 'Start day {day}' },
  shareAction: { id: 'dayend.panel.share', text: 'Share the damage' },
} as const;
