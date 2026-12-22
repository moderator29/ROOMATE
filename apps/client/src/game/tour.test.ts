import { describe, expect, it } from 'vitest';
import { TOUR } from '@roomate/content';
import { FLAT_STEPS, type WelcomeStepId } from '../state/welcomeSteps.ts';
import { stepTour, TOUR_START, tourHolds, type Tour, type TourMoment } from './tour.ts';

const STILL: TourMoment = {
  seconds: 1,
  done: [],
  skipped: false,
  x: 0,
  z: 0,
  inReach: false,
  needLow: false,
  quest: true,
  acting: false,
};

/** Plays the tour a second at a time and keeps what the profile would. */
function player() {
  let tour: Tour = TOUR_START;
  const done: WelcomeStepId[] = [];
  return {
    done,
    get tour() {
      return tour;
    },
    play: (seconds: number, now: Partial<TourMoment> = {}): (WelcomeStepId | null)[] => {
      const cards: (WelcomeStepId | null)[] = [];
      for (let s = 0; s < seconds; s += 1) {
        const stepped = stepTour(tour, { ...STILL, done, ...now });
        tour = stepped.tour;
        if (stepped.finished !== null) done.push(stepped.finished);
        cards.push(tour.card);
      }
      return cards;
    },
  };
}
const inTurn = (cards: readonly (WelcomeStepId | null)[]): WelcomeStepId[] =>
  cards.filter((card, i): card is WelcomeStepId => card !== null && card !== cards[i - 1]);

describe('the tour', () => {
  it('takes a card away when he has done what it asks, with no tap', () => {
    const p = player();
    p.play(5);
    expect(p.tour.card).toBe('move');
    p.done.push('move');
    p.play(2);
    expect(p.tour.card).toBe('interact');
  });

  it('never shows a card for what he has already done', () => {
    const p = player();
    p.done.push('move', 'interact');
    expect(inTurn(p.play(4))).toEqual(['needs']);
  });

  it('left untouched, puts every card up once, each for its minute, and is over', () => {
    const p = player();
    const cards = p.play(TOUR.cardSeconds * (FLAT_STEPS.length + 3));
    expect(inTurn(cards)).toEqual(FLAT_STEPS.map(({ id }) => id));
    for (const { id } of FLAT_STEPS)
      expect(Math.abs(cards.filter((card) => card === id).length - TOUR.cardSeconds)).toBeLessThan(
        2,
      );
    expect(p.tour.card).toBeNull();
    expect(tourHolds(p.tour, 0)).toBe(false);
  });

  it('brings a card back once, when its moment begins, and holds nothing for it', () => {
    const p = player();
    p.done.push('move');
    /* In reach the whole time it was up: that is not a new moment. */
    p.play(TOUR.cardSeconds + 1, { inReach: true });
    for (const id of ['needs', 'quest', 'interface', 'freeplay'] as const) p.done.push(id);
    expect(inTurn(p.play(10, { inReach: true }))).toEqual([]);
    p.play(3);
    expect(inTurn(p.play(3, { inReach: true }))).toEqual(['interact']);
    expect(tourHolds(p.tour, 0)).toBe(false);
    p.play(TOUR.cardSeconds, { inReach: true });
    expect(p.tour.card).toBeNull();
    p.play(3);
    expect(inTurn(p.play(3, { inReach: true }))).toEqual([]);
    expect(p.done).toContain('interact');
  });

  it('does not wait for a quest that is not there', () => {
    const p = player();
    p.done.push('move', 'interact', 'needs');
    expect(inTurn(p.play(3, { quest: false }))).toEqual(['interface']);
  });

  it('leaves him on his own once he walks off or takes something up', () => {
    for (const going of [{ x: TOUR.freeplayMetres }, { acting: true }]) {
      const p = player();
      p.done.push('move', 'interact', 'needs', 'quest', 'interface');
      p.play(2);
      expect(p.tour.card).toBe('freeplay');
      p.play(1, going);
      expect(p.done).toContain('freeplay');
      expect(p.tour.card).toBeNull();
    }
  });

  it('holds scenes only so long into his life, and nothing at all once skipped', () => {
    const p = player();
    p.play(5);
    expect(tourHolds(p.tour, TOUR.holdsUntilMinutes - 1)).toBe(true);
    expect(tourHolds(p.tour, TOUR.holdsUntilMinutes)).toBe(false);
    p.play(1, { skipped: true });
    expect(p.tour.card).toBeNull();
  });
});
