/**
 * The flat's sense of occasion.
 *
 * Two rules here are load-bearing and neither is obvious from reading the
 * function: **one aside per step**, so a busy step is not three bubbles,
 * and **nothing is remarked on that did not happen**, which is the whole of
 * the founder's hard rule as it reaches this file.
 */

import { describe, expect, it } from 'vitest';
import { HUMOUR_LINES, HUMOUR_TUNING } from '@roomate/content';
import { createRng, type RngState } from '@roomate/sim';
import { occasionFor, remarkOn, speakerFor, type FlatMoment, type RemarkWorld } from './remarks.ts';

const QUIET: FlatMoment = {
  justArrived: false,
  rentJustPaid: false,
  choreJustDone: false,
  mealJustEaten: false,
  kitchenJustUsed: false,
  larderEmpty: false,
  daysUntilRent: null,
  balanceMinor: 100_000,
  messJustNoticed: false,
  nightJustFell: false,
};

describe('what the flat remarks on', () => {
  it('says nothing about a step in which nothing happened', () => {
    expect(occasionFor(QUIET)).toBeNull();
  });

  it('names an occasion the writing actually has lines for', () => {
    const written = new Set(HUMOUR_LINES.map((line) => line.occasion));
    const moments: readonly Partial<FlatMoment>[] = [
      { justArrived: true },
      { rentJustPaid: true },
      { choreJustDone: true },
      { mealJustEaten: true },
      { kitchenJustUsed: true, larderEmpty: true },
      { daysUntilRent: 0 },
      { daysUntilRent: 6, balanceMinor: 0 },
      { messJustNoticed: true },
      { nightJustFell: true },
    ];
    for (const moment of moments) {
      const occasion = occasionFor({ ...QUIET, ...moment });
      expect(occasion).not.toBeNull();
      expect(written, `nothing is written for ${String(occasion)}`).toContain(occasion);
    }
  });

  it('remarks once on a step that did three things at the same time', () => {
    const busy: FlatMoment = {
      ...QUIET,
      rentJustPaid: true,
      choreJustDone: true,
      messJustNoticed: true,
      nightJustFell: true,
      daysUntilRent: 0,
    };
    /* One occasion, and the one a player would most want noticed. */
    expect(occasionFor(busy)).toBe('paid-up');
  });

  it('mentions an empty larder only when somebody went looking', () => {
    expect(occasionFor({ ...QUIET, larderEmpty: true })).toBeNull();
    expect(occasionFor({ ...QUIET, kitchenJustUsed: true, larderEmpty: true })).toBe(
      'fridge-empty',
    );
  });

  it('mentions rent only while it is close, and only as a day turns', () => {
    const far = HUMOUR_TUNING.rentLoomingDays + 1;
    expect(occasionFor({ ...QUIET, daysUntilRent: far })).toBeNull();
    expect(occasionFor({ ...QUIET, daysUntilRent: HUMOUR_TUNING.rentLoomingDays })).toBe(
      'rent-looming',
    );
    /* Mid-day, with no day having turned, rent is the interface's business. */
    expect(occasionFor({ ...QUIET, daysUntilRent: null })).toBeNull();
  });

  it('is only rude about the jar when the jar deserves it', () => {
    const skint = { ...QUIET, daysUntilRent: 6, balanceMinor: HUMOUR_TUNING.brokeBelowMinor - 1 };
    expect(occasionFor(skint)).toBe('broke');
    expect(occasionFor({ ...skint, balanceMinor: HUMOUR_TUNING.brokeBelowMinor })).toBeNull();
  });
});

describe('who says it', () => {
  it('gives the line to the nearest roommate in reach', () => {
    const speaker = speakerFor(
      [
        { id: 'boss', away: 3.1 },
        { id: 'chaser', away: 0.8 },
      ],
      4,
    );
    expect(speaker).toBe('chaser');
  });

  it('leaves it to the player when nobody is close enough to overhear', () => {
    expect(speakerFor([{ id: 'boss', away: 9 }], 4)).toBeNull();
    expect(speakerFor([], 4)).toBeNull();
  });
});

/** A flat with two roommates in it, one of them close enough to be heard. */
function world(seed: number, over: Partial<RemarkWorld> = {}): RemarkWorld {
  return {
    rng: createRng(seed),
    history: [],
    minuteOfDay: 20 * 60,
    scene: 'flat',
    nowMinute: 20 * 60,
    bystanders: [
      { id: 'boss', away: 1.2 },
      { id: 'chaser', away: 7 },
    ],
    reachMetres: 4,
    personalityOf: () => 'chill',
    ...over,
  };
}

/** Keep rolling until the engine decides to speak: 55% of rolls are silent. */
function heard(moment: FlatMoment, over: Partial<RemarkWorld> = {}): string {
  let rng: RngState = createRng(5);
  for (let tries = 0; tries < 400; tries += 1) {
    const said = remarkOn(moment, world(0, { ...over, rng }));
    if (said.text !== undefined) return said.text;
    rng = said.rng;
  }
  throw new Error('the flat never said anything in four hundred tries');
}

describe('the flat remarking on a step', () => {
  it('says nothing at all about a step that did nothing', () => {
    const said = remarkOn(QUIET, world(3));
    expect(said.text).toBeUndefined();
    expect(said.history).toEqual([]);
  });

  it('hands the line to the roommate who is standing there', () => {
    let rng: RngState = createRng(2);
    for (let tries = 0; tries < 400; tries += 1) {
      const said = remarkOn({ ...QUIET, choreJustDone: true }, world(0, { rng }));
      rng = said.rng;
      if (said.text === undefined) continue;
      expect(said.speakerId).toBe('boss');
      return;
    }
    throw new Error('the flat never said anything in four hundred tries');
  });

  it('leaves it to the player when the flat is empty', () => {
    let rng: RngState = createRng(2);
    for (let tries = 0; tries < 400; tries += 1) {
      const said = remarkOn({ ...QUIET, choreJustDone: true }, world(0, { rng, bystanders: [] }));
      rng = said.rng;
      if (said.text === undefined) continue;
      expect(said.speakerId).toBeNull();
      return;
    }
    throw new Error('the flat never said anything in four hundred tries');
  });

  it('carries the roll forward even when it stays quiet, so silence is not a loop', () => {
    const first = remarkOn({ ...QUIET, choreJustDone: true }, world(1));
    expect(first.rng).not.toEqual(createRng(1));
  });

  it('remembers what it said, so the engine can refuse to repeat it', () => {
    let rng: RngState = createRng(9);
    for (let tries = 0; tries < 400; tries += 1) {
      const said = remarkOn({ ...QUIET, choreJustDone: true }, world(0, { rng }));
      rng = said.rng;
      if (said.text === undefined) continue;
      expect(said.history.length).toBe(1);
      return;
    }
    throw new Error('the flat never said anything in four hundred tries');
  });

  it('says the same thing twice from the same state, so two tabs agree', () => {
    const a = remarkOn({ ...QUIET, rentJustPaid: true }, world(42));
    const b = remarkOn({ ...QUIET, rentJustPaid: true }, world(42));
    expect(a.text).toBe(b.text);
    expect(a.speakerId).toBe(b.speakerId);
  });

  /**
   * The founder's hard rule, at the point of use. A line may comment on
   * money and may never state a sum: no digit, no currency mark, and no
   * placeholder for anything to be substituted into later.
   */
  it('never puts a figure in a raccoon’s mouth', () => {
    const moments: readonly Partial<FlatMoment>[] = [
      { rentJustPaid: true },
      { daysUntilRent: 0 },
      { daysUntilRent: 6, balanceMinor: 0 },
      { mealJustEaten: true },
      { kitchenJustUsed: true, larderEmpty: true },
      { choreJustDone: true },
      { messJustNoticed: true },
      { justArrived: true },
    ];
    for (const moment of moments) {
      const text = heard({ ...QUIET, ...moment });
      expect(text, text).not.toMatch(/[0-9]/);
      expect(text, text).not.toMatch(/[{}]/);
      expect(text, text).not.toMatch(/[$\u00a3\u20ac\u00a5]/);
    }
  });

  it('does not say a flat line on a pavement', () => {
    /*
     * The same loop draws the street, so the scene is passed rather than
     * assumed. Coming home has only ever been written for the flat, and a
     * raccoon arriving at the market must not claim the door sticks.
     */
    let rng: RngState = createRng(6);
    for (let tries = 0; tries < 200; tries += 1) {
      const said = remarkOn({ ...QUIET, justArrived: true }, world(0, { rng, scene: 'market' }));
      expect(said.text).toBeUndefined();
      rng = said.rng;
    }
  });

  it('writes the lines for an hour only in that hour', () => {
    /* Nothing in the night set is written for the afternoon, so an engine
       asked for one at three o'clock must come back empty. */
    let rng: RngState = createRng(4);
    for (let tries = 0; tries < 200; tries += 1) {
      const said = remarkOn(
        { ...QUIET, nightJustFell: true },
        world(0, { rng, minuteOfDay: 15 * 60 }),
      );
      expect(said.text).toBeUndefined();
      rng = said.rng;
    }
  });
});
