/**
 * The thread is derived, so it is testable without a browser — which is the
 * point of deriving it. These are the promises the phone makes: a message
 * exists only while the thing it reports is true, it is stable across
 * renders so marking it read means something, and nobody sends anything
 * from later in the day than the clock says it is.
 */

import { describe, expect, it } from 'vitest';
import { flatThread, type FlatFacts } from './flatThread.ts';

const FACTS: FlatFacts = {
  day: 3,
  minuteOfDay: 23 * 60,
  daysUntilRent: 6,
  cleanliness: 90,
  choresDone: 0,
  quest: null,
  roommates: ['boss', 'freeloader'],
};

const facts = (over: Partial<FlatFacts>): FlatFacts => ({ ...FACTS, ...over });

describe('the flat thread', () => {
  it('says nothing when there is nothing to say', () => {
    expect(flatThread(FACTS)).toEqual([]);
  });

  it('has nobody to write it when the flat is empty', () => {
    expect(flatThread(facts({ roommates: [], daysUntilRent: 1 }))).toEqual([]);
  });

  it('chases the rent only inside three days, and sharpens as it lands', () => {
    expect(flatThread(facts({ daysUntilRent: 4 }))).toHaveLength(0);
    const three = flatThread(facts({ daysUntilRent: 3 }));
    expect(three).toHaveLength(1);
    expect(three[0]?.text).toContain('3 days');
    expect(flatThread(facts({ daysUntilRent: 1 }))[0]?.text).toContain('tomorrow');
    expect(flatThread(facts({ daysUntilRent: 0 }))[0]?.text).toContain('today');
  });

  it('notices the state of the place only once it is a state', () => {
    expect(flatThread(facts({ cleanliness: 45 }))).toHaveLength(0);
    expect(flatThread(facts({ cleanliness: 44 }))).toHaveLength(1);
  });

  it('remarks on chores at the marks and not between them', () => {
    expect(flatThread(facts({ choresDone: 4 }))).toHaveLength(0);
    expect(flatThread(facts({ choresDone: 7 }))[0]?.text).toContain('5');
    expect(flatThread(facts({ choresDone: 26 }))[0]?.text).toContain('25');
  });

  it('gives the same message the same id twice running', () => {
    const once = flatThread(facts({ daysUntilRent: 2 }));
    const twice = flatThread(facts({ daysUntilRent: 2 }));
    expect(once.map((m) => m.id)).toEqual(twice.map((m) => m.id));
    expect(once[0]?.id).toBe('3-rent-2');
  });

  it('does not send anything from later today than it is now', () => {
    // The mess line is sent at 20:40. At eight in the morning it has not
    // been sent, and a phone that showed it would be inventing a timestamp.
    const morning = facts({ cleanliness: 10, minuteOfDay: 8 * 60 });
    expect(flatThread(morning)).toHaveLength(0);
    expect(flatThread({ ...morning, minuteOfDay: 21 * 60 })).toHaveLength(1);
  });

  it('keeps the thread in the order it was sent', () => {
    const busy = flatThread(
      facts({
        daysUntilRent: 2,
        cleanliness: 10,
        choresDone: 12,
        quest: { id: 'meet', nudge: 'Come and say hello.' },
      }),
    );
    const minutes = busy.map((message) => message.minute);
    expect([...minutes].sort((a, b) => a - b)).toEqual(minutes);
  });

  it('keeps one voice on the rent and another on the complaining', () => {
    const both = flatThread(facts({ daysUntilRent: 1, cleanliness: 10 }));
    expect(both).toHaveLength(2);
    expect(both[0]?.from).toBe('boss');
    expect(both[1]?.from).toBe('freeloader');
  });

  it('has the Bill-Payer chase the rent whenever he lives here', () => {
    const rent = flatThread(
      facts({ daysUntilRent: 1, roommates: ['boss', 'billpayer', 'freeloader'] }),
    );
    expect(rent[0]?.from).toBe('billpayer');
  });

  it("texts the open job in a flatmate's voice, never as its rule", () => {
    const nudge = flatThread(facts({ quest: { id: 'pay-the-rent', nudge: 'Feed the jar.' } }));
    expect(nudge.map((message) => message.text)).toEqual(['Feed the jar.']);
  });
});
