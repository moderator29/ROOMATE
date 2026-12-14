/**
 * The journey the player is on, and the one they are about to take.
 *
 * The map chooses; this carries it out. Three things happen on departure and
 * they all happen here, in one place, so none of them can be skipped: the
 * fare leaves the purse, the sim clock moves by every minute the journey
 * costs, and the player is put down at the destination's own arrival point.
 *
 * What is not here: fares (the content table), distances and routes
 * (`packages/world`), and the rules of a journey (`packages/sim`). This is
 * the client's hand on those three.
 */

import { create } from 'zustand';
import { TRAVEL_PLAYBACK, t } from '@roomate/content';
import {
  advanceJourney,
  canCancel,
  journeyProgress,
  minutesLeft,
  startJourney,
  type Journey,
  type JourneyPlan,
  type TravelRefusal,
} from '@roomate/sim';
import { advanceMinutes, clockPhase, createClock, type WalletClock } from '@roomate/sim';
import { useGameStore } from '../game/store.ts';
import { useDiscoveries, type DiscoveryGrant } from '../state/discoveries.ts';
import { useJar } from '../state/jar.ts';
import { useProfile } from '../state/profile.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { choicesFor, nodeOf, reachable, targetFor, type TravelChoice } from './travelWorld.ts';

/** What the player is told when a journey will not start. */
const REFUSAL_COPY: Readonly<Record<TravelRefusal, string>> = {
  'same-place': t('travel.refuse.here'),
  unreachable: t('travel.refuse.shut'),
  'not-offered': t('travel.refuse.mode'),
  'cannot-afford': t('travel.refuse.coins'),
};

/** What a finished journey leaves on screen: where, how long, what it cost. */
export interface Arrival {
  readonly place: string;
  readonly name: string;
  /** False when the player is at the door rather than inside. */
  readonly inside: boolean;
  readonly coins: number;
  readonly minutes: number;
  /** The sim time on arrival, already formatted by the clock. */
  readonly day: number;
  readonly minuteOfDay: number;
  /** Where the raccoon is standing, in the arrival place's own metres. */
  readonly at: { readonly x: number; readonly z: number; readonly facing: number };
  /**
   * The first-visit reward, when one was really paid for arriving here.
   *
   * Null unless a Trail entry exists for it. The card draws this field and
   * nothing else, so there is no way for the screen to announce money that
   * did not move.
   */
  readonly discovery: DiscoveryGrant | null;
}

export interface TravelStore {
  /** The place the chooser is open on, or null. */
  readonly destination: string | null;
  readonly journey: Journey | null;
  /** How long the playback of the current journey lasts, in real seconds. */
  readonly playbackSeconds: number;
  readonly arrival: Arrival | null;
  /** Why the last attempt to leave was refused, in the player's words. */
  readonly refusal: string | null;
  /** Open the chooser on a place. */
  readonly choose: (placeId: string) => void;
  /** Drop it before departure. Free, and nothing has been charged. */
  readonly clearDestination: () => void;
  readonly depart: (modeId: string) => void;
  /**
   * Set off on a way the map worked out (`./ways.ts`): the plan carries the
   * minutes and the fare the player confirmed, and the fare is paid through
   * the sim wallet (the Jar's `debit`) before anything moves. A refused
   * debit leaves the player where they are, with the reason.
   */
  readonly departOn: (plan: JourneyPlan, note: string, at: WalletClock) => void;
  /** Real seconds of playback. The journey spends sim minutes for them. */
  readonly tick: (realSeconds: number) => void;
  /**
   * Finish a journey nobody is watching any more, at once.
   *
   * The fare is paid on departure and there is no getting out halfway, so
   * closing the map mid-journey cannot cancel it. The minutes still owed are
   * spent in one go and the arrival waits on the map. Without this a paid
   * journey freezes for the rest of the session.
   */
  readonly settle: () => void;
  /** Put the arrival card away. */
  readonly acknowledge: () => void;
  readonly clearRefusal: () => void;
}

/** Sim minutes a journey of this length spends per real second of playback. */
function playbackFor(minutes: number): number {
  return Math.max(
    TRAVEL_PLAYBACK.minRealSeconds,
    minutes * TRAVEL_PLAYBACK.realSecondsPerSimMinute,
  );
}

/**
 * The clock a journey starts from.
 *
 * The flat's loop owns the clock while it is running, and it is the only
 * thing that runs it. Before a player has walked in, the store still holds
 * the opening minute of day one, which is not a time of day — so a journey
 * taken from the shell starts from the hour the flat itself would start at.
 */
function clockNow(): { day: number; minuteOfDay: number } {
  const clock = useGameStore.getState().clock;
  if (clock.day === 1 && clock.minuteOfDay === 0) return createClock();
  return clock;
}

export const useTravel = create<TravelStore>((set, get) => ({
  destination: null,
  journey: null,
  playbackSeconds: 0,
  arrival: null,
  refusal: null,

  choose: (placeId) => {
    if (get().journey !== null) return;
    const from = usePlace.getState().place;
    if (nodeOf(placeId) === null) return;
    if (placeId === from) {
      set({ refusal: REFUSAL_COPY['same-place'] });
      return;
    }
    set({ destination: placeId, refusal: null, arrival: null });
  },

  clearDestination: () => {
    if (!canCancel(get().journey)) return;
    set({ destination: null, journey: null, refusal: null });
  },

  depart: (modeId) => {
    const to = get().destination;
    if (to === null || get().journey !== null) return;
    const from = usePlace.getState().place;
    const balanceMinor = useProfile.getState().coinsMinor;
    const choice = choicesFor(from, to, balanceMinor).find(
      (candidate) => candidate.option.mode.id === modeId,
    );
    if (choice === undefined) {
      set({ refusal: REFUSAL_COPY['not-offered'] });
      return;
    }
    const plan: JourneyPlan = {
      to,
      modeId,
      coins: choice.option.coins,
      minutes: choice.option.minutes,
      distanceM: choice.option.distanceM,
    };
    const started = startJourney({
      from,
      plan,
      reachable: reachable(to),
      offered: choice.offered,
      balanceMinor,
    });
    if (!started.ok) {
      set({ refusal: REFUSAL_COPY[started.reason] });
      return;
    }
    // The fare is paid getting in, not getting out: there is no cancelling a
    // journey in flight, so there is nothing to refund.
    if (plan.coins > 0) useProfile.getState().addCoins(-plan.coins);
    set({
      journey: started.journey,
      playbackSeconds: playbackFor(plan.minutes),
      refusal: null,
      arrival: null,
    });
    if (started.journey.phase === 'arrived') land(started.journey);
  },

  departOn: (plan, note, at) => {
    if (get().journey !== null) return;
    const from = usePlace.getState().place;
    const balanceMinor = useProfile.getState().coinsMinor;
    const started = startJourney({
      from,
      plan,
      reachable: reachable(plan.to),
      offered: true,
      balanceMinor,
    });
    if (!started.ok) {
      set({ refusal: REFUSAL_COPY[started.reason] });
      return;
    }
    if (plan.coins > 0) {
      const jar = useJar.getState();
      jar.sync(balanceMinor, at);
      const paid = jar.spend(plan.coins, note, at);
      if (!paid.ok) {
        set({ refusal: paid.reason });
        return;
      }
    }
    set({
      destination: plan.to,
      journey: started.journey,
      playbackSeconds: playbackFor(plan.minutes),
      refusal: null,
      arrival: null,
    });
    if (started.journey.phase === 'arrived') land(started.journey);
  },

  tick: (realSeconds) => {
    const journey = get().journey;
    if (journey === null || journey.phase !== 'travelling') return;
    const perSecond = journey.plan.minutes / Math.max(0.001, get().playbackSeconds);
    const next = advanceJourney(journey, realSeconds * perSecond);
    set({ journey: next });
    if (next.phase === 'arrived') land(next);
  },

  settle: () => {
    const journey = get().journey;
    if (journey === null || journey.phase === 'arrived') return;
    const done = advanceJourney(journey, journey.plan.minutes);
    set({ journey: done });
    land(done);
  },

  acknowledge: () => {
    set({ arrival: null, destination: null, journey: null });
  },

  clearRefusal: () => {
    set({ refusal: null });
  },
}));

/**
 * Arriving: the clock, the place, and the card that says what it cost.
 *
 * Every minute the journey was priced at is spent, however fast the playback
 * ran, so the fare table and the clock can never disagree. The place and the
 * landing come from the destination's own data.
 */
function land(journey: Journey): void {
  const target = targetFor(journey.plan.to);
  const node = nodeOf(journey.plan.to);
  const before = clockNow();
  const after = advanceMinutes(
    { day: before.day, minuteOfDay: before.minuteOfDay },
    journey.plan.minutes,
  );
  useGameStore.getState().patch({ clock: after, phase: clockPhase(after) });
  if (target !== null) usePlace.getState().placeAt(target.place, target.landing);
  /*
   * Finding the place is settled here, where the journey really ends, and
   * against the place the player chose rather than the doorstep they were
   * put down on. It pays through the Jar or it pays nothing: `arrive` hands
   * back a grant only when a transaction happened.
   */
  const discovery = useDiscoveries
    .getState()
    .arrive(journey.plan.to, node?.name ?? journey.plan.to, after);
  useTravel.setState({
    arrival: {
      place: target?.place ?? journey.plan.to,
      name: node?.name ?? journey.plan.to,
      inside: target?.inside ?? false,
      coins: journey.plan.coins,
      minutes: journey.plan.minutes,
      day: after.day,
      minuteOfDay: after.minuteOfDay,
      at: target?.landing ?? { x: 0, z: 0, facing: 0 },
      discovery,
    },
  });
}

/** The chooser's rows for the place it is open on, priced against the purse. */
export function useChoices(): readonly TravelChoice[] {
  const destination = useTravel((s) => s.destination);
  const balanceMinor = useProfile((s) => s.coinsMinor);
  const from = usePlace((s) => s.place);
  if (destination === null) return [];
  return choicesFor(from, destination, balanceMinor);
}

/** Minutes still to go and how far along, for the journey being watched. */
export function journeyView(journey: Journey): {
  readonly left: number;
  readonly progress: number;
} {
  return { left: minutesLeft(journey), progress: journeyProgress(journey) };
}
