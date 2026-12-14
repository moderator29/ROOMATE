/**
 * The proof that a personality is more than four need numbers.
 *
 * The first test is the one the directive asks for: the same approach, from
 * the same raccoon, in the same minute, answered by two different
 * personalities, and the two answers are different in tone, in words and in
 * what the bond gains. The rest holds the loop together — a good moment is
 * remembered, a remembered good moment warms the next answer, a grudge cools
 * it, and all of it is the same on every machine.
 */

import { describe, expect, it } from 'vitest';
import {
  RESPOND,
  RESPONSES,
  TONE_LADDER,
  type ApproachKind,
  type PersonalityId,
} from '@roomate/content';
import { createNeeds } from '../needs/needs.js';
import { addFondness, fondnessCount, liveFondness, memoryBalance } from './memory.js';
import { fondnessFrom, moodAfter, respondTo, responseTone, toneShift } from './respond.js';
import type { Fondness, Grievance } from './types.js';

const SEED = 20261209;

function input(
  personality: PersonalityId,
  approach: ApproachKind,
  over: {
    readonly grievances?: readonly Grievance[];
    readonly fondness?: readonly Fondness[];
    readonly warmth?: number;
    readonly energy?: number;
    readonly minute?: number;
  } = {},
) {
  return {
    seed: SEED,
    responderId: 'boss',
    personality,
    approacherId: 'player',
    approach,
    needs: createNeeds({ energy: over.energy ?? 80 }),
    relationship: { withId: 'player', warmth: over.warmth ?? 0, trust: 0 },
    grievances: over.grievances ?? [],
    fondness: over.fondness ?? [],
    day: 4,
    minute: over.minute ?? 540,
  };
}

const PRANK: Grievance = { aboutId: 'player', kind: 'left-dishes', objectId: 'sink', day: 4 };
const GOOD: Fondness = { aboutId: 'player', kind: 'gave-a-gift', objectId: 'mug', day: 4 };

describe('two personalities, one approach', () => {
  it('answers a prank in different tones, different words and different cost', () => {
    const messy = respondTo(input('messy', 'prank'));
    const hustler = respondTo(input('hustler', 'prank'));

    expect(messy.tone).toBe('delighted');
    expect(hustler.tone).toBe('sharp');
    expect(messy.line).not.toBe(hustler.line);
    // The Messy one gains warmth off a prank; the Hustler loses it.
    expect(messy.warmth).toBeGreaterThan(0);
    expect(hustler.warmth).toBeLessThan(0);
    expect(messy.mark).not.toBe(hustler.mark);
  });

  it('answers a hello differently in every one of the four', () => {
    const tones = (['chill', 'messy', 'hustler', 'nightowl'] as const).map(
      (id) => respondTo(input(id, 'greet')).tone,
    );
    expect(new Set(tones).size).toBeGreaterThan(1);
    const lines = (['chill', 'messy', 'hustler', 'nightowl'] as const).map(
      (id) => respondTo(input(id, 'greet')).line,
    );
    expect(new Set(lines).size).toBe(4);
  });

  it('every personality has words for every approach, inside the copy rule', () => {
    for (const row of Object.values(RESPONSES)) {
      for (const def of Object.values(row)) {
        expect(def.lines.length).toBeGreaterThanOrEqual(3);
        for (const line of def.lines) {
          expect(line.split(' ').length).toBeLessThanOrEqual(12);
          expect(line).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
        }
      }
    }
  });
});

describe('memory moves the answer', () => {
  it('cools a Hustler by a whole step per grudge and barely moves the Chill one', () => {
    expect(toneShift(input('hustler', 'greet', { grievances: [PRANK] }))).toBe(-1);
    expect(toneShift(input('chill', 'greet', { grievances: [PRANK] }))).toBe(0);
  });

  it('warms an answer that a good moment is remembered behind', () => {
    const cold = respondTo(input('hustler', 'greet'));
    const fond = respondTo(
      input('hustler', 'greet', { fondness: [GOOD, { ...GOOD, objectId: 'kettle' }] }),
    );
    expect(TONE_LADDER.indexOf(fond.tone)).toBeGreaterThan(TONE_LADDER.indexOf(cold.tone));
    expect(fond.warmth).toBeGreaterThan(cold.warmth);
  });

  it('drops a step when the responder is running on empty', () => {
    expect(toneShift(input('nightowl', 'greet', { energy: RESPOND.tiredBelow - 1 }))).toBe(-1);
    expect(toneShift(input('nightowl', 'greet', { energy: RESPOND.tiredBelow + 1 }))).toBe(0);
  });

  it('lets banked warmth carry an answer up the ladder', () => {
    expect(toneShift(input('chill', 'greet', { warmth: RESPOND.warmthPerStep }))).toBe(1);
  });

  it('never walks off either end of the ladder', () => {
    const many = Array.from({ length: 12 }, (_, at) => ({ ...PRANK, objectId: `plate-${at}` }));
    expect(responseTone(input('hustler', 'prank', { grievances: many }))).toBe('sharp');
    const lots = Array.from({ length: 12 }, (_, at) => ({ ...GOOD, objectId: `gift-${at}` }));
    expect(responseTone(input('messy', 'gift', { fondness: lots }))).toBe('delighted');
  });
});

describe('the loop: a good moment is kept', () => {
  it('files a warmly taken gift and ignores a hello', () => {
    const warm = respondTo(input('hustler', 'gift'));
    const kept = fondnessFrom(warm, 'gift', 'player', 'mug', 4);
    expect(kept).not.toBeNull();
    expect(kept?.kind).toBe('gave-a-gift');
    expect(
      fondnessFrom(respondTo(input('nightowl', 'greet')), 'greet', 'player', '', 4),
    ).toBeNull();
  });

  it('does not file a gift that was taken badly', () => {
    const grudges = Array.from({ length: 4 }, (_, at) => ({ ...PRANK, objectId: `plate-${at}` }));
    const sour = respondTo(input('hustler', 'gift', { grievances: grudges }));
    expect(TONE_LADDER.indexOf(sour.tone)).toBeLessThan(
      TONE_LADDER.indexOf(RESPOND.fondness.fromTone),
    );
    expect(fondnessFrom(sour, 'gift', 'player', 'mug', 4)).toBeNull();
  });

  it('closes the loop: remembering a gift warms the next hello', () => {
    const gift = respondTo(input('hustler', 'gift'));
    const kept = fondnessFrom(gift, 'gift', 'player', 'mug', 4);
    expect(kept).not.toBeNull();
    const held = kept === null ? [] : addFondness([], kept);
    const before = respondTo(input('hustler', 'greet'));
    const after = respondTo(input('hustler', 'greet', { fondness: held }));
    expect(TONE_LADDER.indexOf(after.tone)).toBeGreaterThan(TONE_LADDER.indexOf(before.tone));
  });
});

describe('determinism and bounds', () => {
  it('gives the same answer twice for the same minute, and varies by minute', () => {
    expect(respondTo(input('chill', 'greet')).line).toBe(respondTo(input('chill', 'greet')).line);
    const spread = new Set(
      Array.from(
        { length: 40 },
        (_, at) => respondTo(input('chill', 'greet', { minute: 600 + at })).line,
      ),
    );
    expect(spread.size).toBeGreaterThan(1);
  });

  it('keeps a mood inside its bounds however good the news is', () => {
    const delighted = respondTo(input('messy', 'gift'));
    expect(moodAfter({ valence: 98 }, delighted).valence).toBeLessThanOrEqual(100);
    expect(moodAfter({ valence: -100 }, respondTo(input('hustler', 'prank'))).valence).toBe(-100);
  });
});

describe('fondness, as bounded and forgetful as a grudge', () => {
  it('forgets a good moment once it is past the window', () => {
    const old: Fondness = { ...GOOD, day: 0 };
    expect(liveFondness([old], RESPOND.fondness.decayDays)).toHaveLength(0);
    expect(liveFondness([old], RESPOND.fondness.decayDays - 1)).toHaveLength(1);
  });

  it('keeps a good moment longer than it keeps a grudge', () => {
    expect(RESPOND.fondness.decayDays).toBeGreaterThan(3);
  });

  it('prunes the oldest past the cap, per person', () => {
    let held: readonly Fondness[] = [];
    for (let at = 0; at < RESPOND.fondness.perPerson + 3; at += 1) {
      held = addFondness(held, { ...GOOD, objectId: `thing-${at}` });
    }
    expect(fondnessCount(held, 'player', 4)).toBe(RESPOND.fondness.perPerson);
    expect(held.some((f) => f.objectId === 'thing-0')).toBe(false);
  });

  it('nets the good against the bad', () => {
    expect(memoryBalance([PRANK], [GOOD, { ...GOOD, objectId: 'kettle' }], 'player', 4)).toBe(1);
    expect(memoryBalance([PRANK], [], 'somebody-else', 4)).toBe(0);
  });
});
