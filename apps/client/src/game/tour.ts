/**
 * The tour of the flat, as a rule: which card is up, when it goes, and how
 * long it may keep a scene waiting.
 *
 * A card goes when he has done what it asks. One he does nothing about steps
 * aside by itself, and holds nothing back after that; the two whose moment
 * can come again (the action key, his needs) may come back once, when it
 * does. Counted in played seconds, so a paused flat does not count.
 */

import { TOUR } from '@roomate/content';
import { FLAT_STEPS, type WelcomeStepId } from '../state/welcomeSteps.ts';

export interface Tour {
  readonly card: WelcomeStepId | null;
  /** The card is up for the second time: it holds nothing back. */
  readonly again: boolean;
  /** Seconds the card has been up. */
  readonly upFor: number;
  /** Where he stood when it came up. */
  readonly from: { readonly x: number; readonly z: number };
  /** Cards that stepped aside and may come back; true once their moment has passed and can begin. */
  readonly aside: Readonly<Partial<Record<WelcomeStepId, boolean>>>;
}

export const TOUR_START: Tour = {
  card: null,
  again: false,
  upFor: 0,
  from: { x: 0, z: 0 },
  aside: {},
};

export interface TourMoment {
  readonly seconds: number;
  /** His progress, as the profile keeps it. */
  readonly done: readonly WelcomeStepId[];
  readonly skipped: boolean;
  readonly x: number;
  readonly z: number;
  /** Something he can use is in reach. */
  readonly inReach: boolean;
  readonly needLow: boolean;
  readonly quest: boolean;
  readonly acting: boolean;
}

export interface TourStep {
  readonly tour: Tour;
  /** The card that is over with, for the profile to remember. */
  readonly finished: WelcomeStepId | null;
}

/** Whether what a card teaches is in front of him now; only these two ever come back. */
function itsMoment(id: WelcomeStepId, now: TourMoment): boolean {
  return (id === 'interact' && now.inReach) || (id === 'needs' && now.needLow);
}

const comesBack = (id: WelcomeStepId): boolean => id === 'interact' || id === 'needs';

export function stepTour(tour: Tour, now: TourMoment): TourStep {
  if (now.skipped) return { tour: TOUR_START, finished: null };
  const aside = { ...tour.aside };
  for (const { id } of FLAT_STEPS) {
    if (now.done.includes(id)) delete aside[id];
    else if (aside[id] === false && !itsMoment(id, now)) aside[id] = true;
  }
  const { card } = tour;
  const none = { ...TOUR_START, aside };
  /* The quest's card points at the quest: with none, there is nothing to point at. */
  const pointless = card === 'quest' && !now.quest;
  if (card !== null && !now.done.includes(card) && !pointless) {
    const walked = Math.hypot(now.x - tour.from.x, now.z - tour.from.z);
    if (card === 'freeplay' && (now.acting || walked >= TOUR.freeplayMetres)) {
      return { tour: none, finished: card };
    }
    const upFor = tour.upFor + now.seconds;
    if (upFor < TOUR.cardSeconds) return { tour: { ...tour, upFor, aside }, finished: null };
    if (tour.again || !comesBack(card)) return { tour: none, finished: card };
    return { tour: { ...none, aside: { ...aside, [card]: false } }, finished: null };
  }
  const show = (id: WelcomeStepId, again: boolean): TourStep => {
    const left = { ...aside };
    delete left[id];
    return {
      tour: { card: id, again, upFor: 0, from: { x: now.x, z: now.z }, aside: left },
      finished: null,
    };
  };
  const next = FLAT_STEPS.find(
    ({ id }) => !now.done.includes(id) && !(id in aside) && (id !== 'quest' || now.quest),
  );
  if (next !== undefined) return show(next.id, false);
  const back = FLAT_STEPS.find(({ id }) => aside[id] === true && itsMoment(id, now));
  return back === undefined ? { tour: none, finished: null } : show(back.id, true);
}

/** Whether the tour still keeps scenes waiting, this many sim minutes into his life. */
export function tourHolds(tour: Tour, livedMinutes: number): boolean {
  return tour.card !== null && !tour.again && livedMinutes < TOUR.holdsUntilMinutes;
}
