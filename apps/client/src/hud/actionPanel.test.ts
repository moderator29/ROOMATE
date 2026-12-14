/**
 * What the contextual panel shows, held to `docs/INTERACTION-CONTRACT.md` §5.
 *
 * Each case here is one sentence of that section, and three of them are
 * bugs we have already shipped once: the room that pointed at the carpet,
 * the dimmed control with no reason on it, and two golds on one screen.
 */

import { describe, expect, it } from 'vitest';
import type { ActionState, InteractionAction, InteractionTarget } from '@roomate/shared';
import { SHORT_ROWS, TALL_ROWS, planPanel } from './actionPanel.ts';

function action(
  id: string,
  rank: InteractionAction['rank'],
  state: ActionState = { kind: 'ready' },
): InteractionAction {
  return { id, label: `Do ${id}`, note: null, rank, state, seconds: null };
}

function target(
  id: string,
  actions: readonly InteractionAction[],
  over: Partial<InteractionTarget> = {},
): InteractionTarget {
  return {
    id,
    kind: 'object',
    name: `The ${id}`,
    line: null,
    distance: 1,
    reach: 'now',
    incidental: false,
    actions,
    ...over,
  };
}

describe('planPanel', () => {
  it('says so rather than drawing an empty panel', () => {
    const plan = planPanel([]);
    expect(plan.empty).toBe(true);
    expect(plan.rows).toHaveLength(0);
    expect(plan.leadKey).toBeNull();
  });

  it('reads primary, then secondary, whatever order they arrived in', () => {
    const plan = planPanel(
      [
        target('kettle', [action('brew', 'secondary')], { distance: 3 }),
        target('sink', [action('wash', 'primary')], { distance: 2 }),
      ],
      TALL_ROWS,
    );
    expect(plan.rows.map((row) => row.actionId)).toEqual(['wash', 'brew']);
  });

  it('puts the nearer thing first at the same rank', () => {
    const plan = planPanel(
      [
        target('cooker', [action('cook', 'primary')], { distance: 3 }),
        target('fridge', [action('raid', 'primary')], { distance: 1 }),
      ],
      TALL_ROWS,
    );
    expect(plan.rows[0]?.targetId).toBe('fridge');
  });

  it('never offers the rug first, however close underfoot it is', () => {
    /* The bug the simulation's own sort already fixed: distance is measured
       to the middle of a thing, so a rug the raccoon stands on measures
       nearer than the fridge he is standing at. */
    const plan = planPanel(
      [
        target('rug', [action('straighten', 'primary')], { distance: 0.1, incidental: true }),
        target('fridge', [action('raid', 'primary')], { distance: 1.2 }),
      ],
      TALL_ROWS,
    );
    expect(plan.rows[0]?.targetId).toBe('fridge');
    expect(plan.leadKey).toBe('fridge:raid');
  });

  it('offers what is in reach before what is a few steps off', () => {
    const plan = planPanel(
      [
        target('cooker', [action('cook', 'primary')], { reach: 'walk', distance: 4 }),
        target('sink', [action('wash', 'primary')], { reach: 'now', distance: 1 }),
      ],
      TALL_ROWS,
    );
    expect(plan.rows.map((row) => row.targetId)).toEqual(['sink', 'cooker']);
    expect(plan.rows[1]?.walk).toBe(true);
  });

  it('keeps to the budget the screen has room for', () => {
    const many = [
      target('a', [action('a1', 'primary'), action('a2', 'secondary')]),
      target('b', [action('b1', 'primary'), action('b2', 'secondary')]),
      target('c', [action('c1', 'primary'), action('c2', 'secondary')]),
    ];
    expect(planPanel(many, SHORT_ROWS).rows).toHaveLength(SHORT_ROWS);
    expect(planPanel(many, SHORT_ROWS).more).toHaveLength(6 - SHORT_ROWS);
    expect(planPanel(many, TALL_ROWS).rows).toHaveLength(TALL_ROWS);
    expect(planPanel(many, TALL_ROWS).more).toHaveLength(6 - TALL_ROWS);
  });

  it('never loses a verb: every one is on the face or behind More', () => {
    const many = [
      target('a', [action('a1', 'primary'), action('a2', 'secondary'), action('a3', 'extra')]),
      target('b', [action('b1', 'primary'), action('b2', 'secondary')]),
    ];
    for (const budget of [SHORT_ROWS, TALL_ROWS, 99]) {
      const plan = planPanel(many, budget);
      expect(plan.rows.length + plan.more.length).toBe(5);
    }
  });

  it('keeps an extra behind More even in an empty room', () => {
    const plan = planPanel([target('sink', [action('wash', 'primary'), action('clean', 'extra')])]);
    expect(plan.rows.map((row) => row.actionId)).toEqual(['wash']);
    expect(plan.more.map((row) => row.actionId)).toEqual(['clean']);
  });

  it('draws a verb that cannot be taken, with its reason', () => {
    const shut: ActionState = { kind: 'shut', line: 'Shuts at six. Opens at eight.' };
    const plan = planPanel([target('bar', [action('order', 'primary', shut)])]);
    expect(plan.rows).toHaveLength(1);
    expect(plan.rows[0]?.state).toEqual(shut);
  });

  it('gives the gold to the first row that can be pressed, and only one', () => {
    const plan = planPanel(
      [
        target('bar', [
          action('order', 'primary', { kind: 'cannot', line: 'You are 40 Coin short.' }),
        ]),
        target('sink', [action('wash', 'primary')], { distance: 2 }),
      ],
      TALL_ROWS,
    );
    /* The refused row keeps its place; the gold moves, not the row. */
    expect(plan.rows.map((row) => row.targetId)).toEqual(['bar', 'sink']);
    expect(plan.leadKey).toBe('sink:wash');
  });

  it('gives no gold at all when nothing on the face can be pressed', () => {
    const plan = planPanel([
      target('bar', [action('order', 'primary', { kind: 'cannot', line: 'Too tired for that.' })]),
    ]);
    expect(plan.leadKey).toBeNull();
    expect(plan.rows).toHaveLength(1);
  });

  it('puts the running action first and gives it the gold', () => {
    const plan = planPanel(
      [
        target('sink', [action('wash', 'primary')], { distance: 0.5 }),
        target('cooker', [action('cook', 'secondary', { kind: 'running', progress: 0.4 })], {
          distance: 3,
        }),
      ],
      TALL_ROWS,
    );
    expect(plan.rows[0]?.actionId).toBe('cook');
    expect(plan.leadKey).toBe('cooker:cook');
  });

  it('gives every row a key of its own, so two verbs on one thing both draw', () => {
    const plan = planPanel(
      [target('sink', [action('wash', 'primary'), action('rinse', 'secondary')])],
      TALL_ROWS,
    );
    const keys = new Set(plan.rows.map((row) => row.key));
    expect(keys.size).toBe(plan.rows.length);
  });

  it('says the same verb on the same thing once, and keeps the nearer', () => {
    /* The flat has two plants and two pairs of slippers, and the panel drew
       "Water Plant — the plant" twice, word for word. */
    const plan = planPanel(
      [
        target('plant-b', [action('water', 'primary')], { name: 'the plant', distance: 4 }),
        target('plant-a', [action('water', 'primary')], { name: 'the plant', distance: 2 }),
      ],
      TALL_ROWS,
    );
    expect(plan.rows).toHaveLength(1);
    expect(plan.more).toHaveLength(0);
    expect(plan.rows[0]?.targetId).toBe('plant-a');
  });

  it('keeps two different verbs on two of the same thing', () => {
    const plan = planPanel(
      [
        target('plant-a', [action('water', 'primary')], { name: 'the plant' }),
        target('plant-b', [action('talk', 'primary')], { name: 'the plant', distance: 2 }),
      ],
      TALL_ROWS,
    );
    expect(plan.rows).toHaveLength(2);
  });

  it('shows one row even when the budget is nothing', () => {
    /* A budget of zero would otherwise draw a panel with a More button and
       no rows: all heading, no verbs, which is the empty panel again. */
    const plan = planPanel([target('sink', [action('wash', 'primary')])], 0);
    expect(plan.rows).toHaveLength(1);
  });
});
