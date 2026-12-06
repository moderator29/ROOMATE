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
  FLAT_ARGUMENT,
  GOAL_LABEL,
  GREETING,
  GREET_MISSED,
  SPEECH_TIMING,
  VERB_LABEL,
  type CharacterId,
  type InteractionVerb,
} from '@roomate/content';
import type { EmoteMark } from '@roomate/shared';
import {
  buildObstacles,
  addMess,
  createAgents,
  greetablesInRange,
  stepAgents,
  type AgentsState,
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
  frameStepSeconds,
  stepQuests,
  tickClock,
  useItem,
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
import {
  useGameStore,
  type AgentView,
  type Bubble,
  type GameState,
  type ItemUse,
  type Roommate,
} from './store.ts';

/**
 * Where the washing up ends up. Cooking dirties the sink, not the cooker,
 * which is both true and the only place a roommate can do anything about it.
 */
const MESS_OBJECT: Readonly<Record<string, string>> = {
  cooker: 'sink',
  fridge: 'sink',
  table: 'sink',
  kettle: 'sink',
  counter: 'sink',
};

/*
 * The per-frame clamp lives in `packages/content` as `CLOCK.maxFrameSeconds`
 * and is only a guard against a stall: coming back from a hidden tab costs
 * nothing, because the loop resets its stopwatch on `visibilitychange`
 * below. Real elapsed time drives the sim, so the day takes the same 36 real
 * minutes at 30 frames a second as at 60. Below about four frames a second
 * the clamp starts dropping time and the clock runs slow; that is a chosen
 * trade, explained where the number is.
 */
/** How often the HUD is refreshed. 8 a second is smooth and cheap. */
const PUSH_INTERVAL_MS = 125;
/** The chance the director takes its shot at each phase change. */
const EVENT_CHANCE_PER_PHASE = 0.45;

interface LocalState {
  clock: SimClock;
  agents: AgentsState;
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
  /** The answer to the last use-this intent, for the screen that sent it. */
  itemUse: ItemUse | null;
  daysFed: number;
  /** Who the player has said hello to. The opening quest counts these. */
  met: Set<CharacterId>;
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
    doing: '',
  }));
}

export interface LocalGameOptions {
  /** Anything stable: a room code, a house id. Same seed, same week. */
  readonly seed?: string;
  readonly spawn: { readonly x: number; readonly z: number };
  /**
   * Which roommate the player has taken over. That one is left out of the
   * household AI, so the flat does not also run a copy of him.
   */
  readonly playerId?: CharacterId;
}

/** The clip a roommate should be blending to, read from the catalogue. */
function agentAnim(
  objectId: string | null,
  verb: InteractionVerb | null,
  activity: string,
): AgentView['anim'] {
  if (activity !== 'using' || objectId === null || verb === null) return null;
  const kind = FLAT_3B.objects.find((o) => o.id === objectId)?.kind;
  if (kind === undefined) return null;
  return findInteraction(kind, verb)?.anim ?? null;
}

export function createLocalGame(options: LocalGameOptions): GameApi {
  const rng = createRng(seedFromString(options.seed ?? FLAT_3B.id));
  const obstacles = buildObstacles(FLAT_3B);
  const state: LocalState = {
    clock: createClock(),
    agents: createAgents(
      FLAT_3B,
      createRng(seedFromString(`${options.seed ?? FLAT_3B.id}-flat`)),
      options.playerId,
    ),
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
    itemUse: null,
    daysFed: 0,
    met: new Set<CharacterId>(),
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
      greetable: greetablesInRange(state.agents.agents, { x: state.x, z: state.z }, state.met),
      action: state.action
        ? {
            objectId: state.action.effects.objectId,
            interactionId: state.action.effects.interactionId,
            verb: state.action.effects.verb,
            label: state.action.label,
            verbLabel: state.action.verbLabel,
            anim: state.action.effects.anim,
            progress: 1 - state.action.remainingMinutes / Math.max(1, state.action.totalMinutes),
          }
        : null,
      bubbles: state.bubbles,
      pendingEvent: state.pendingEvent,
      eventOutcome: state.eventOutcome,
      quest: quest ?? null,
      questProgress: quest ? questProgress(quest, questContext()) : 0,
      daysUntilRent: daysUntilRent(state.clock),
      roommates: roommates.map((mate) => {
        const agent = state.agents.agents.find((a) => a.id === mate.id);
        return { ...mate, doing: agent?.goal ? GOAL_LABEL[agent.goal] : 'Idling' };
      }),
      agents: state.agents.agents.map((agent): AgentView => ({
        id: agent.id,
        x: agent.mover.x,
        z: agent.mover.z,
        facing: agent.mover.facing,
        speed: agent.mover.speed,
        anim: agentAnim(agent.targetObjectId, agent.verb, agent.activity),
        objectId: agent.activity === 'using' ? agent.targetObjectId : null,
        verb: agent.activity === 'using' ? agent.verb : null,
      })),
      emote: state.emote,
      itemUse: state.itemUse,
    };
    useGameStore.getState().patch(next);
  }

  function questContext(): Parameters<typeof activeQuest>[1] {
    return {
      household: state.household,
      clock: state.clock,
      daysFed: state.daysFed,
      roommatesMet: state.met.size,
      roommatesTotal: state.agents.agents.length,
    };
  }

  function finishAction(nowMs: number): void {
    const inFlight = state.action;
    if (!inFlight) return;
    state.action = null;

    const effects = inFlight.effects;
    state.needs = applyNeedDeltas(state.needs, effects.needDeltas);
    state.household = applyInteractionToHousehold(state.household, effects);

    // Cooking and raiding the fridge leave something behind. Somebody will
    // notice, and what they do about it is their business.
    if (effects.cleanlinessDelta < 0) {
      state.agents = addMess(state.agents, {
        objectId: MESS_OBJECT[effects.objectId] ?? effects.objectId,
        byId: 'local',
        day: state.clock.day,
      });
    }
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

    // The flat lives whether or not anybody is watching: the three of them
    // keep their own hours, use the same objects the player does and say so.
    const flat = stepAgents(state.agents, {
      clock: nextClock,
      previousClock: previous,
      household: state.household,
      obstacles,
      apartment: FLAT_3B,
      player: { id: 'local', x: state.x, z: state.z },
      dtSeconds,
      dtMinutes: dtHours * 60,
    });
    state.agents = flat.state;
    state.household = flat.household;
    for (const line of flat.speech) say(line.text, nowMs, line.agentId);

    if (flat.argument && !state.pendingEvent) {
      const roll = rollEvent(state.director, nextClock, 1, [FLAT_ARGUMENT]);
      state.director = roll.state;
      if (roll.fired) {
        state.pendingEvent = roll.fired;
        state.eventOutcome = null;
      }
    }

    const house = stepHousehold(
      state.household,
      dtHours,
      1 + state.agents.agents.length,
      nextClock,
      previous.day,
    );
    state.household = house.household;
    for (const event of house.events) {
      say(event.text, nowMs);
    }

    // A day finished without going hungry counts towards the eating quest.
    if (nextClock.day > previous.day && previousNeeds.hunger >= 25) {
      state.daysFed += 1;
    }

    // A need dropping a band is the flat's cue to speak. The pulse on the
    // bar itself comes straight from the value, so it needs nothing here.
    for (const crossing of needCrossings(previousNeeds, state.needs)) {
      if (crossing.to === 'ok') continue;
      const trigger = crossing.to === 'critical' ? 'need-critical' : 'need-low';
      const line = pickLine(state.rng, trigger, crossing.need);
      state.rng = line.rng;
      say(line.line, nowMs);
    }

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

  function onVisible(): void {
    if (!document.hidden) lastFrameMs = performance.now();
  }

  function loop(nowMs: number): void {
    if (!running) return;
    frame = requestAnimationFrame(loop);
    const dt = frameStepSeconds((nowMs - lastFrameMs) / 1000);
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
      // Time spent away is not time in the flat: whatever happened to this
      // tab while it was hidden, the next frame measures from now.
      document.addEventListener('visibilitychange', onVisible);
      push();
      frame = requestAnimationFrame(loop);
    },
    stop: () => {
      running = false;
      document.removeEventListener('visibilitychange', onVisible);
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
    greet: (characterId: CharacterId) => {
      // Reach is checked here, not trusted from the button: the roommate is
      // walking, so he can leave while the prompt is still on screen.
      const here = { x: state.x, z: state.z };
      const inReach = greetablesInRange(state.agents.agents, here, state.met);
      const nowMs = performance.now();
      if (!inReach.includes(characterId)) {
        // He walked out of reach between the button being drawn and the
        // thumb landing on it. Say so: a button that does nothing at all
        // reads as broken, which is worse than missing him.
        say(GREET_MISSED, nowMs);
        push();
        return;
      }
      state.met.add(characterId);
      say(GREETING[characterId] ?? GREETING.default, nowMs, characterId);
      push();
    },
    useItem: (itemId: string, held: number) => {
      // The flat decides, not the menu: a full raccoon keeps his noodles.
      const nowMs = performance.now();
      const result = useItem(state.needs, { [itemId]: held }, itemId);
      if (!result.ok) {
        state.itemUse = { itemId, ok: false, reason: result.reason, at: nowMs };
        say(result.reason, nowMs);
        push();
        return;
      }
      state.needs = result.effects.needs;
      state.itemUse = { itemId, ok: true, reason: '', at: nowMs };
      say(result.effects.line, nowMs);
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
