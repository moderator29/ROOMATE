/**
 * The flat, running in this tab.
 *
 * **This file is the seam.** It is the only thing that turns real time into
 * simulation: it owns the sim state, steps `packages/sim`, and pushes the
 * result into the store the HUD reads. Swapping it for a server-backed
 * implementation of `GameApi` is the whole job of making the server
 * authoritative — no rule lives here, only the loop and the plumbing.
 */

import {
  DEMO_CHARACTERS,
  FLAT_3B,
  SPEECH_TIMING,
  VERB_LABEL,
  type InteractionVerb,
} from '@roomate/content';
import type { EmoteMark } from '@roomate/shared';
import {
  activeQuest,
  applyInteractionToHousehold,
  applyNeedDeltas,
  clockPhase,
  createClock,
  createDirector,
  createHousehold,
  createNeeds,
  createQuestState,
  createRng,
  findInteraction,
  grimySanityDrain,
  hoursBetween,
  hudMeters,
  interactablesInRange,
  needCrossings,
  pickLine,
  questProgress,
  resolveChoice,
  resolveInteraction,
  roomAt,
  rollEvent,
  seedFromString,
  stepHousehold,
  stepNeeds,
  stepQuests,
  tickClock,
  daysUntilRent,
  type DirectorState,
  type EventInstance,
  type HouseholdState,
  type InteractionEffects,
  type InteractWorld,
  type MoverState,
  type Needs,
  type QuestState,
  type RngState,
  type SimClock,
} from '@roomate/sim';
import type { GameApi } from './types.ts';
import { useGameStore, type Bubble, type GameState, type Roommate } from './store.ts';

/** Never step the sim with a huge delta after a tab has been in the background. */
const MAX_STEP_SECONDS = 1 / 10;
/** How often the HUD is refreshed. 8 a second is smooth and cheap. */
const PUSH_INTERVAL_MS = 125;
/** The chance the director takes its shot at each phase change. */
const EVENT_CHANCE_PER_PHASE = 0.45;

interface LocalState {
  clock: SimClock;
  needs: Needs;
  household: HouseholdState;
  director: DirectorState;
  quests: QuestState;
  rng: RngState;
  x: number;
  z: number;
  action: {
    effects: InteractionEffects;
    label: string;
    verbLabel: string;
    remainingMinutes: number;
    totalMinutes: number;
  } | null;
  pendingEvent: EventInstance | null;
  eventOutcome: string | null;
  bubbles: Bubble[];
  emote: { mark: EmoteMark; at: number } | null;
  criticalPulse: string[];
  daysFed: number;
  roommatesMet: number;
  lastPhase: string;
  nextBubbleId: number;
}

/** The other three raccoons, until the server tells us who is really here. */
function demoRoommates(): Roommate[] {
  return DEMO_CHARACTERS.map((character, index) => ({
    id: character.id,
    name: character.name,
    level: 5 - index,
    online: true,
    host: index === 0,
  }));
}

export interface LocalGameOptions {
  /** Anything stable: a room code, a house id. Same seed, same week. */
  readonly seed?: string;
  readonly spawn: { readonly x: number; readonly z: number };
}

export function createLocalGame(options: LocalGameOptions): GameApi {
  const rng = createRng(seedFromString(options.seed ?? FLAT_3B.id));
  const state: LocalState = {
    clock: createClock(),
    needs: createNeeds(),
    household: createHousehold(),
    director: createDirector(rng),
    quests: createQuestState(),
    rng,
    x: options.spawn.x,
    z: options.spawn.z,
    action: null,
    pendingEvent: null,
    eventOutcome: null,
    bubbles: [],
    emote: null,
    criticalPulse: [],
    daysFed: 0,
    roommatesMet: 0,
    lastPhase: clockPhase(createClock()),
    nextBubbleId: 1,
  };

  const roommates = demoRoommates();
  let frame = 0;
  let lastFrameMs = 0;
  let lastPushMs = 0;
  let running = false;

  function world(): InteractWorld {
    return {
      apartment: FLAT_3B,
      clock: state.clock,
      household: state.household,
      actors: [
        {
          id: 'local',
          x: state.x,
          z: state.z,
          needs: state.needs,
          busy: state.action !== null,
        },
      ],
    };
  }

  function say(text: string | undefined, nowMs: number, actorId = 'local'): void {
    if (text === undefined) return;
    const bubble: Bubble = { id: state.nextBubbleId, actorId, text, bornAt: nowMs };
    state.nextBubbleId += 1;
    state.bubbles = [...state.bubbles, bubble].slice(-SPEECH_TIMING.maxVisible);
  }

  function push(): void {
    const quest = activeQuest(state.quests, questContext());
    const room = roomAt(FLAT_3B, state.x, state.z);
    const next: Partial<GameState> = {
      clock: state.clock,
      phase: clockPhase(state.clock),
      needs: state.needs,
      meters: hudMeters(state.needs),
      household: state.household,
      roomName: room?.name ?? null,
      nearby: interactablesInRange(world(), 'local'),
      action: state.action
        ? {
            objectId: state.action.effects.objectId,
            interactionId: state.action.effects.interactionId,
            label: state.action.label,
            verbLabel: state.action.verbLabel,
            progress: 1 - state.action.remainingMinutes / Math.max(1, state.action.totalMinutes),
          }
        : null,
      bubbles: state.bubbles,
      pendingEvent: state.pendingEvent,
      eventOutcome: state.eventOutcome,
      quest: quest ?? null,
      questProgress: quest ? questProgress(quest, questContext()) : 0,
      daysUntilRent: daysUntilRent(state.clock),
      roommates,
      emote: state.emote,
      criticalPulse: state.criticalPulse,
    };
    useGameStore.getState().patch(next);
  }

  function questContext(): Parameters<typeof activeQuest>[1] {
    return {
      household: state.household,
      clock: state.clock,
      daysFed: state.daysFed,
      roommatesMet: state.roommatesMet,
    };
  }

  function finishAction(nowMs: number): void {
    const inFlight = state.action;
    if (!inFlight) return;
    state.action = null;

    const effects = inFlight.effects;
    state.needs = applyNeedDeltas(state.needs, effects.needDeltas);
    state.household = applyInteractionToHousehold(state.household, effects);
    if (effects.isChore) {
      const line = pickLine(state.rng, 'chore-done');
      state.rng = line.rng;
      say(line.line, nowMs);
    }
  }

  function stepSim(dtSeconds: number, nowMs: number): void {
    const previous = state.clock;
    const previousNeeds = state.needs;
    const nextClock = tickClock(previous, dtSeconds);
    const dtHours = hoursBetween(previous, nextClock);

    state.clock = nextClock;
    state.needs = stepNeeds(previousNeeds, dtHours, {
      gainPerHour: { sanity: -grimySanityDrain(state.household) },
    });

    const house = stepHousehold(state.household, dtHours, 1, nextClock, previous.day);
    state.household = house.household;
    for (const event of house.events) {
      say(event.text, nowMs);
    }

    // A day finished without going hungry counts towards the eating quest.
    if (nextClock.day > previous.day && previousNeeds.hunger >= 25) {
      state.daysFed += 1;
    }

    const crossings = needCrossings(previousNeeds, state.needs);
    const pulses: string[] = [];
    for (const crossing of crossings) {
      if (crossing.to === 'ok') continue;
      const trigger = crossing.to === 'critical' ? 'need-critical' : 'need-low';
      const line = pickLine(state.rng, trigger, crossing.need);
      state.rng = line.rng;
      say(line.line, nowMs);
      if (crossing.to === 'critical') pulses.push(crossing.need);
    }
    if (pulses.length > 0) state.criticalPulse = pulses;

    if (state.action) {
      state.action.remainingMinutes -= dtHours * 60;
      if (state.action.remainingMinutes <= 0) finishAction(nowMs);
    }

    const phase = clockPhase(nextClock);
    if (phase !== state.lastPhase) {
      state.lastPhase = phase;
      if (!state.pendingEvent) {
        const roll = rollEvent(state.director, nextClock, EVENT_CHANCE_PER_PHASE);
        state.director = roll.state;
        if (roll.fired) {
          state.pendingEvent = roll.fired;
          state.eventOutcome = null;
        }
      }
    }

    const quests = stepQuests(state.quests, questContext());
    state.quests = quests.state;
    state.household = quests.household;
    for (const done of quests.completed) say(done.done, nowMs);

    const cutoff = nowMs - SPEECH_TIMING.holdSeconds * 1000;
    if (state.bubbles.some((b) => b.bornAt < cutoff)) {
      state.bubbles = state.bubbles.filter((b) => b.bornAt >= cutoff);
    }
    if (state.emote && state.emote.at < nowMs - 2200) state.emote = null;
  }

  function loop(nowMs: number): void {
    if (!running) return;
    frame = requestAnimationFrame(loop);
    const dt = Math.min((nowMs - lastFrameMs) / 1000, MAX_STEP_SECONDS);
    lastFrameMs = nowMs;
    if (dt <= 0) return;

    stepSim(dt, nowMs);

    if (nowMs - lastPushMs >= PUSH_INTERVAL_MS) {
      lastPushMs = nowMs;
      push();
    }
  }

  return {
    start: () => {
      if (running) return;
      running = true;
      lastFrameMs = performance.now();
      lastPushMs = 0;
      push();
      frame = requestAnimationFrame(loop);
    },
    stop: () => {
      running = false;
      cancelAnimationFrame(frame);
    },
    onMove: (mover: MoverState) => {
      state.x = mover.x;
      state.z = mover.z;
      // Moving cancels a timed action, as the spec asks: you cannot wash up
      // from the hallway.
      if (state.action && mover.speed > 0.1) state.action = null;
    },
    interact: (objectId: string, verb: InteractionVerb) => {
      const result = resolveInteraction(world(), 'local', objectId, verb);
      const nowMs = performance.now();
      if (!result.ok) {
        say(result.reason, nowMs);
        push();
        return;
      }
      const def = findInteraction(
        FLAT_3B.objects.find((o) => o.id === objectId)?.kind ?? 'fridge',
        verb,
      );
      // Optimistic: the action shows the instant it is asked for, before any
      // authority has agreed. The server's answer replaces it, it never waits.
      state.action = {
        effects: result.effects,
        label: def?.label ?? VERB_LABEL[verb],
        verbLabel: VERB_LABEL[verb],
        remainingMinutes: result.effects.durationMinutes,
        totalMinutes: result.effects.durationMinutes,
      };
      push();
    },
    cancelAction: () => {
      state.action = null;
      push();
    },
    emote: (mark: EmoteMark) => {
      state.emote = { mark, at: performance.now() };
      push();
    },
    chooseEventOption: (choiceId: string) => {
      const event = state.pendingEvent;
      if (!event) return;
      const choice = event.choices.find((c) => c.id === choiceId);
      if (!choice) return;

      const outcome = resolveChoice(state.rng, choice);
      state.rng = outcome.rng;
      state.needs = applyNeedDeltas(state.needs, outcome.needDeltas);
      state.household = {
        ...state.household,
        balance: state.household.balance + outcome.moneyDelta,
        cleanliness: Math.min(
          100,
          Math.max(0, state.household.cleanliness + outcome.cleanlinessDelta),
        ),
      };
      state.eventOutcome = outcome.outcome;
      state.pendingEvent = null;
      say(outcome.outcome, performance.now());
      push();
    },
    dismissEvent: () => {
      state.pendingEvent = null;
      state.eventOutcome = null;
      push();
    },
  };
}
