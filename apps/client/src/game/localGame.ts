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
  AI,
  ACTION_COPY,
  type ChoiceKind,
  APPROACH,
  ECONOMY,
  FACE_CUES,
  FACE_WITNESS_METRES,
  type FaceEvent,
  FLAT_3B,
  type Expression,
  HOME_UNIT,
  CULPRIT_CHOICES,
  bitById,
  CLOCK,
  type CulpritChoice,
  DOOR_KNOCK,
  EVICTION_NOTICE,
  PIZZA_CONFRONTATION,
  confrontation,
  type ConfrontationDef,
  FLAT_ARGUMENT,
  GOAL_LABEL,
  GESTURES,
  GREETING,
  GO_TO,
  GREET_MISSED,
  INTERACTIONS,
  getCharacter,
  type Footwear,
  PAIR,
  isQuietHour,
  showsRing,
  REFUSAL,
  SPEECH_TIMING,
  VERB_LABEL,
  ROOMMATES,
  objectLabel,
  t,
  type CharacterId,
  type InteractionVerb,
  type GoalId,
  type InteriorDef,
  type InteriorObjectDef,
  type TakenAlong,
  medicineById,
  type PairApproachId,
  type PersonalityId,
  type SpeechTone,
  HOME_COMFORT,
  HOME_COPY,
  PICKED_UP,
  bodyClipAt,
  type InteractionDef,
  outcomeAs,
  type HandheldOutcome,
  INSULATION,
  weeklyRentForHome,
  QUEST_COPY,
  COMEDY_TUNING,
  NEEDS,
  NEED_KEYS,
  TOUR,
  FLATMATES,
  type AnimHint,
} from '@roomate/content';
import type { EmoteMark } from '@roomate/shared';
import {
  feetOf,
  wholeMinute,
  type Answered,
  buildObstacles,
  addMess,
  caughtOut,
  allBusy,
  clearTheView,
  createAgents,
  cueExpression,
  reactionCues,
  reactionFace,
  type FaceReactionCue,
  greetablesInRange,
  jobsOffTheLine,
  keepTheView,
  leaveTheLine,
  NOBODY_LEAVING,
  stepAgents,
  stepRest,
  type Agent,
  type AgentsState,
  activeQuest,
  applyInteractionToHousehold,
  payIntoRent,
  applyNeedDeltas,
  emptiesBin,
  paidByTheHour,
  partialNeedDeltas,
  timeScaleFor,
  treatmentGain,
  activityGain,
  type ActivityReward,
  type ActivitySession,
  type MendStay,
  clockPhase,
  createClock,
  createDirector,
  createHousehold,
  createNeeds,
  createQuestState,
  createRng,
  findInteraction,
  gestureFor,
  noticeOf,
  adjustRelationship,
  addFondness,
  castMark,
  fondnessCount,
  grievanceCount,
  moodAfter,
  pairOffers,
  reasonFor,
  relationshipWith,
  takePair,
  grimySanityDrain,
  getOn,
  hoursBetween,
  layFineGrid,
  turnedBack,
  type GettingOn,
  hudMeters,
  interactablesInRange,
  isKitchenItem,
  nearestOffering,
  needCrossings,
  pickLine,
  planApproach,
  questProgress,
  resolveChoice,
  resolveConfrontation,
  resolveInteraction,
  rollHandheld,
  withHandheldOutcome,
  roommateCatches,
  poseOf,
  releaseAll,
  reserveSeat,
  restCapacity,
  seatingFor,
  type SeatRef,
  roomAt,
  rollEvent,
  seedFromString,
  contentsOf,
  showcaseDone,
  showcaseDue,
  startShowcase,
  stepApproach,
  stillInHand,
  takenAlong,
  passTime,
  stepHousehold,
  stepNeeds,
  frameStepSeconds,
  stepQuests,
  questTarget,
  questValue,
  tickClock,
  useItem,
  daysUntilRent,
  chargeArrears,
  createLandlord,
  noticeDue,
  warningDue,
  offersFor,
  rentArrears,
  serveNotice,
  type ApproachState,
  type DirectorState,
  type EventInstance,
  type LandlordState,
  type HouseholdState,
  type HumourMemory,
  type InteractionEffects,
  type InteractWorld,
  type MoveInput,
  type Gesture,
  type Happening,
  type MoverState,
  type Needs,
  type PairHistory,
  type QuestState,
  type RestFrame,
  type ConfrontContext,
  type RngState,
  type SimClock,
  type HomeState,
  chargeElectricity,
  comfortBand,
  createHomeState,
  feltC,
  isRentDay,
  setDevice,
  patchForObject,
  stepHome,
} from '@roomate/sim';
import { sceneOf } from '../audio/ambientLife.ts';
import { useWalking } from '../input/walking.ts';
import { doorStillShut, onTheWay } from '../map/onTheWay.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { staged, useShowcase } from '../comedy/showcase/useShowcase.ts';
import { carriedFrom, countsOf, outfitFrom, useThings } from '../state/things.ts';
import { eatsInFlat } from '../state/feed.ts';
import { readFlatSave, writeFlatSave, type FlatSave } from '../state/flatSave.ts';
import { remarkOn, type Bystander, type FlatMoment } from './remarks.ts';
import type { GameApi } from './types.ts';
import { useComedy } from '../state/comedy.ts';
import { useComedyView } from '../comedy/useComedyView.ts';
import { NO_CHOICE_HOLD, secondsToAnswer, stepChoiceHold, type ChoiceHold } from './choiceHold.ts';
import { mateAsPlace, visitStep } from './visit.ts';
import { arriveAt, justIn, stepArrival, stillArriving, type Arrival } from './arrival.ts';
import { useJar } from '../state/jar.ts';
import { useProfile } from '../state/profile.ts';
import { useNotices } from '../state/notices.ts';
import { useNetStore } from '../net/store.ts';
import { simHeldNow } from '../state/pause.ts';
import { useOpening } from '../state/opening.ts';
import { useTourCard } from '../state/tourCard.ts';
import { lensBehind } from '../scene/camera/arriveBehind.ts';
import { lensStands } from '../scene/cameraView.ts';
import { NO_STRANGERS, strangersNow } from './strangers.ts';
import { roomInSight, worldCovered } from '../perf/worldLoad.ts';
import { readLine, unread } from './readBack.ts';
import { TOUR_START, stepTour, tourHolds, type Tour } from './tour.ts';
import { useQuestsDone } from '../state/questsDone.ts';
import { debugEnabled, perfStats } from '../perf/stats.ts';
import { feltInFlat } from '../screens/larder/feltInFlat.ts';
import { useLarder } from '../screens/larder/larderStore.ts';
import {
  askAgain,
  answerSolo,
  landSolo,
  freshSeed,
  openSoloComedy,
  soloScene,
  tickSolo,
  tickSoloAway,
  timeFromNow,
  type SoloComedy,
  type SoloFlat,
  type SoloShop,
} from './soloComedy.ts';
import { houseCast, startingRoommates } from './household.ts';
import {
  useGameStore,
  type ActionEvent,
  type AgentView,
  type Bubble,
  type ConfrontationView,
  type GameState,
  type ItemUse,
  type PairView,
  type QuestEvent,
} from './store.ts';
import { tellStory } from '../story/missions/bus.ts';
import { useKitchen } from '../state/kitchen.ts';
import { debugHour } from '../perf/stats.ts';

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

/**
 * The kitchen verbs, as the comedy layer reads them.
 *
 * Categorical rather than numeric on purpose: a meal is a meal because he
 * sat down and ate it, not because a hunger delta cleared a threshold, so
 * there is no tuning number here to drift away from the interaction table.
 */
const KITCHEN_VERBS: ReadonlySet<string> = new Set(['eat', 'cook', 'raid', 'brew', 'prepare']);
/** The one verb that is a proper meal. The rest are a trip to the kitchen. */
const MEAL_VERB = 'eat';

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
/** The absolute sim minute a new raccoon arrives: the opening showcase counts from here. */
const ARRIVED_MINUTE = CLOCK.startDay * 1440 + CLOCK.startHour * 60;

/** Sim minutes somebody at the door waits for a free moment before they stop waiting. */
const CALLER_WAITS_MINUTES = 60;

/** He is new and has not walked yet: the view of him is kept clear (`clearView.ts`). */
function firstSteps(): boolean {
  const { welcome } = useProfile.getState();
  return !welcome.skipped && !welcome.done.includes('move') && !useOpening.getState().running;
}

/** He has done what one of the tour's first two cards asks, whichever card is up. */
function learned(step: 'move' | 'interact'): void {
  const { welcome, completeWelcomeStep } = useProfile.getState();
  if (!welcome.skipped) completeWelcomeStep(step);
}

function isCulpritChoice(choice: ChoiceKind): choice is CulpritChoice {
  return (CULPRIT_CHOICES as readonly ChoiceKind[]).includes(choice);
}

const PUSH_INTERVAL_MS = 125;

/**
 * How often the day is written to the save while it runs, in real
 * milliseconds. A sim minute is 1.5 real seconds, so a reload loses about
 * one; stopping the flat (a screen opening, the tab hiding) writes it at
 * once.
 */
const SAVE_INTERVAL_MS = 2_000;
/** The chance the director takes its shot at each phase change. */
const EVENT_CHANCE_PER_PHASE = 0.45;

interface LocalState {
  clock: SimClock;
  /** The flat's devices, its rooms' air and the meter. */
  home: HomeState;
  agents: AgentsState;
  needs: Needs;
  household: HouseholdState;
  director: DirectorState;
  quests: QuestState;
  /** The last quest finished or missed, for the card's moment. */
  questEvent: QuestEvent | null;
  rng: RngState;
  x: number;
  z: number;
  /** Radians, as the mover reports it: the turn before an action needs it. */
  facing: number;
  action: {
    effects: InteractionEffects;
    tag: string;
    label: string;
    verbLabel: string;
    objectName: string | null;
    remainingMinutes: number;
    totalMinutes: number;
    /** The cushion this action puts him on, worked out once when it starts. */
    rest: RestFrame | null;
    /** Absolute sim minute it began, so stopping dead does not cancel it. */
    startedMinute: number;
    /** How an everyday thing in it went (`HANDHELD_FLOWS`), rolled as it began; or null. */
    outcome: HandheldOutcome | null;
  } | null;
  /** The walk up to an action, while the flat is driving one. */
  approach: ApproachState | null;
  /** The roommate that walk is towards, when it is a visit and not a verb. */
  visiting: CharacterId | null;
  /** What he picked up and is still walking about with. */
  inHand: TakenAlong | null;
  /** What that walk wants the legs to do this frame. */
  steer: MoveInput | null;
  actionEvent: ActionEvent | null;
  pendingEvent: EventInstance | null;
  eventOutcome: string | null;
  /** The landlord's side of the lease: patience, notices, grace. */
  landlord: LandlordState;
  /** The confrontation open in the room, by content id. */
  confrontationId: string | null;
  confrontOutcome: string | null;
  confrontRefusal: string | null;
  /** The day the roommate last came for his pizza, or null. */
  roommateDay: number | null;
  bubbles: Bubble[];
  /**
   * The comedy layer's memory: what has been said and when, so the one
   * engine in `packages/sim` can refuse to repeat itself.
   *
   * Started from the store and written back to it, because the flat is
   * thrown away whenever a screen opens and a memory that reset every time
   * somebody looked in the Larder would not be a memory at all.
   */
  humour: readonly HumourMemory[];
  /** What this step did that the comedy layer might remark on. Read once. */
  moment: { arrived: boolean; chore: boolean; meal: boolean; kitchen: boolean };
  /** The rent-paid-through day the comedy layer last saw. */
  rentPaidThrough: number;
  emote: { mark: EmoteMark; at: number } | null;
  /** The answer to the last use-this intent, for the screen that sent it. */
  itemUse: ItemUse | null;
  /** The roommate he last spoke to, and when. */
  spokeTo: { readonly id: CharacterId; readonly at: number } | null;
  daysFed: number;
  /** Who the player has said hello to. The opening quest counts these. */
  met: Set<CharacterId>;
  lastPhase: string;
  nextBubbleId: number;
  /** The mark a roommate last answered an approach with, over their head. */
  reaction: { actorId: string; mark: EmoteMark; at: number } | null;
  /** The look an answer put on a roommate, until it has played out. */
  answerGesture: { agentId: CharacterId; gesture: Gesture } | null;
  /** When each approach was last aimed at each roommate, in sim minutes. */
  pairHistory: Map<CharacterId, PairHistory>;
  /** What each roommate was last seen deciding, so a change can be read. */
  lastGoal: Map<CharacterId, GoalId | null>;
  /** The sim minute each roommate last explained itself. */
  lastReasonMinute: Map<CharacterId, number>;
  /** Who the chip stack currently belongs to, so it does not swap about. */
  pairWith: CharacterId | null;
  /** The last stack drawn, held for a beat after they walk off. */
  pairLast: PairView | null;
  /** The page clock when they were last really in reach. */
  pairLeftAt: number | null;
}

export interface LocalGameOptions {
  /** Anything stable: a room code, a house id. Same seed, same week. */
  readonly seed?: string;
  readonly spawn: { readonly x: number; readonly z: number; readonly facing?: number };
  /**
   * Which roommate the player has taken over. That one is left out of the
   * household AI, so the flat does not also run a copy of him.
   */
  readonly playerId?: CharacterId;
  /**
   * The place being played. Left out, Flat 3B. Any interior with `restAt`
   * and `interactAt` on its furniture plays: sit, sleep and cook are read
   * from its own objects, not the flat's.
   */
  readonly interior?: InteriorDef;
  /** Whether the household gets on with its day behind the loading door, as it does in play. */
  readonly getsOn?: boolean;
}

/** What a roommate's body is doing, and the seat it is on: never one without the other. */
function agentPose(home: InteriorDef, agent: Agent): Pick<AgentView, 'anim' | 'rest'> {
  const pose = agent.activity === 'using' ? poseOf(home, agent) : null;
  return { anim: pose?.anim ?? null, rest: pose?.frame ?? null };
}

/** An object in the place being played, by id. */
/** The interaction a roommate is in the middle of, for the body it calls for. */
function agentInteraction(
  home: InteriorDef,
  agent: { readonly targetObjectId: string | null; readonly verb: InteractionVerb | null },
): InteractionDef | undefined {
  if (agent.targetObjectId === null || agent.verb === null) return undefined;
  const object = objectOf(home, agent.targetObjectId);
  return object === undefined ? undefined : findInteraction(object.kind, agent.verb);
}

/** The patch a roommate is sweeping, and how far through, or null. */
function agentSweep(
  home: InteriorDef,
  agent: { readonly targetObjectId: string | null; readonly remainingMinutes: number },
  using: InteractionDef | undefined,
): AgentView['sweeping'] {
  if (using?.sweeps !== true || agent.targetObjectId === null) return null;
  const patch = patchForObject(home, agent.targetObjectId);
  if (patch === undefined) return null;
  return {
    patchId: patch.id,
    progress: 1 - agent.remainingMinutes / Math.max(1e-6, using.durationMinutes),
  };
}

/** What the flat says when a switch is worked by hand. */
function switchLine(interactionId: string): string | undefined {
  const lines: Readonly<Record<string, string>> = {
    'tv-plug-in': HOME_COPY.plugIn,
    'tv-unplug': HOME_COPY.unplug,
    'fan-on': HOME_COPY.fanOn,
    'fan-off': HOME_COPY.fanOff,
    'ac-on': HOME_COPY.acOn,
    'ac-off': HOME_COPY.acOff,
  };
  return lines[interactionId];
}

function objectOf(home: InteriorDef, objectId: string): InteriorObjectDef | undefined {
  return home.objects.find((o) => o.id === objectId);
}

/** The personality whose idle habits a raccoon has. The player gets one too. */
function personalityOf(id: CharacterId | undefined): PersonalityId {
  return ROOMMATES.find((mate) => mate.id === id)?.personality ?? 'chill';
}

/** The catalogue entry a given object and verb name, if there is one. */
function interactionFor(home: InteriorDef, objectId: string, verb: InteractionVerb) {
  const kind = objectOf(home, objectId)?.kind;
  return kind === undefined ? undefined : findInteraction(kind, verb);
}

/** What the thing is called on screen: "the sink". Null when nothing is. */
function objectNameOf(home: InteriorDef, objectId: string): string | null {
  const kind = objectOf(home, objectId)?.kind;
  return kind === undefined ? null : (objectLabel(kind) ?? null);
}

/**
 * The clock the flat starts on.
 *
 * Day one, minute zero is the store's own untouched default, so that reads
 * as "no day has started yet" and the sim's fresh clock wins. Anything else
 * was put there by something that spent time — travelling across the
 * district costs minutes before the flat is rebuilt — and starting over
 * would hand those minutes back. (Lane J.)
 */
/**
 * Where the flat's day picks up: the day already running in this tab if the
 * flat is only being rebuilt (a screen closed), else the saved day if the
 * page was reloaded, else a fresh one. The clock, the household and the
 * needs go together; a reload used to restart all three, and a closed
 * screen restarted the household and the needs.
 */
function resumeFlat(): FlatSave {
  const held = useGameStore.getState();
  const running = !(held.clock.day === 1 && held.clock.minuteOfDay === 0);
  const saved = readFlatSave();
  /* Saved as the last flat came down, so a closed screen brings them back too. */
  const lasting = { met: saved?.met ?? [], daysFed: saved?.daysFed ?? 0 };
  const resumed: FlatSave = running
    ? { ...lasting, clock: held.clock, household: held.household, needs: held.needs }
    : (saved ?? {
        clock: createClock(),
        household: createHousehold(),
        needs: createNeeds(),
      });
  /* The proof pack's held hour, so the HUD clock shows the hour the sky is lit for. */
  const asked = typeof window === 'undefined' ? null : debugHour();
  if (asked === null || running) return resumed;
  return { ...resumed, clock: { ...resumed.clock, minuteOfDay: Math.round(asked * 60) } };
}

/**
 * Whether the player has just walked in from somewhere else.
 *
 * Not "has the clock moved": the flat is rebuilt every time a screen is
 * closed (`HEAVY` in `Router.tsx`), and a raccoon who put the Larder down
 * has not come home. What tells the two apart is the place — travelling
 * changes it, opening a screen does not — so the comedy layer remembers
 * where it last saw him. The first look is not an arrival: he woke up
 * here.
 */
function cameFromAway(): boolean {
  const seen = useGameStore.getState().humourPlace;
  return seen !== null && seen !== usePlace.getState().place;
}

/** A debug moment holds long enough for a slow machine's screenshot. */
const DEBUG_MOMENT_HOLD_MS = 20_000;

declare global {
  interface Window {
    /**
     * Behind `?debug=1` only: end the open quest's moment on demand, won or
     * missed, so the e2e can photograph the pill's best beat without playing
     * a week. It shows the moment only; nothing is paid or recorded, and it
     * holds for 20 s rather than 3.2 s so a slow machine can photograph it.
     */
    __roomateQuestMoment?: (kind: QuestEvent['kind']) => boolean;
  }
}

/** Milliseconds of a frame behind the loading door spent on the household's day. */
const GET_AHEAD_MS = 4;

export function createLocalGame(options: LocalGameOptions): GameApi {
  /* The place being played: the flat unless the player is somewhere else. */
  const home: InteriorDef = options.interior ?? FLAT_3B;
  /*
   * The dice of this visit. A test or a preview names its seed and always gets
   * the same flat; a player gets new dice, or every visit would roll the same.
   * Who lives here and what the flat owns stay with the flat's id.
   */
  const playSeed = options.seed ?? freshSeed();
  const rng = createRng(seedFromString(playSeed));
  const obstacles = buildObstacles(home);
  const resumed = resumeFlat();
  /* Rent follows the home the household is in now, by its tier. */
  const household = { ...resumed.household, rentMinor: weeklyRentForHome(home.id) };
  /* Who else lives here: when the flat is full, one AI roommate makes way, by the house seed. */
  const cast = houseCast(options.playerId, options.seed ?? home.id);
  /* Whose place he has here, he has their bed. */
  const playersBeds = FLATMATES.filter(({ id }) => !cast.some((mate) => mate.id === id)).map(
    ({ bedObjectId }) => bedObjectId,
  );
  const state: LocalState = {
    clock: resumed.clock,
    home: createHomeState(FLAT_3B, INSULATION[FLAT_3B.id] ?? 0.5),
    agents: createAgents(
      home,
      createRng(seedFromString(`${playSeed}-flat`)),
      options.playerId,
      cast,
    ),
    needs: resumed.needs,
    household,
    director: createDirector(rng),
    // Jobs finished on an earlier visit stay finished, and are never paid twice.
    quests: { ...createQuestState(), completed: [...useQuestsDone.getState().done] },
    questEvent: null,
    rng,
    x: options.spawn.x,
    z: options.spawn.z,
    facing: options.spawn.facing ?? 0,
    action: null,
    approach: null,
    visiting: null,
    inHand: null,
    steer: null,
    actionEvent: null,
    pendingEvent: null,
    eventOutcome: null,
    landlord: createLandlord(),
    confrontationId: null,
    confrontOutcome: null,
    confrontRefusal: null,
    roommateDay: null,
    bubbles: [],
    humour: useGameStore.getState().humour,
    moment: { arrived: cameFromAway(), chore: false, meal: false, kitchen: false },
    rentPaidThrough: household.rentPaidThroughDay,
    emote: null,
    itemUse: null,
    spokeTo: null,
    daysFed: resumed.daysFed ?? 0,
    met: new Set<CharacterId>(resumed.met),
    lastPhase: clockPhase(resumed.clock),
    nextBubbleId: 1,
    reaction: null,
    answerGesture: null,
    pairHistory: new Map<CharacterId, PairHistory>(),
    lastGoal: new Map<CharacterId, GoalId | null>(),
    lastReasonMinute: new Map<CharacterId, number>(),
    pairWith: null,
    pairLast: null,
    pairLeftAt: null,
  };
  /* The line from him to the lens starts clear, and whether it was being kept so a step ago. */
  state.agents = clearTheView(state.agents, state, lensBehind(state), home.spawnPoints, seatedAt);
  lensStands.live = false;
  let viewKept = true;
  /* The household living ahead of his clock until the door opens, or null once it need not. */
  const floor = layFineGrid(home);
  let ahead: GettingOn | null =
    options.getsOn === true ? { agents: state.agents, clock: state.clock } : null;
  /* Who is stepping out of the line to him in ordinary play. */
  let leaving = NOBODY_LEAVING;
  let strangers = NO_STRANGERS;

  const roommates = startingRoommates(options.playerId, cast);
  /** Each roommate's grievance count and when it last grew: a fresh one shows as surprise. */
  const startled = new Map<CharacterId, { count: number; at: number }>();
  /**
   * Faces game events have put on each raccoon, 'local' being the player's
   * own (`FACE_REACTIONS`): a chore done, the rent, a prank, food, a mess, a
   * knock. Each plays its beats and lets his own face come back.
   */
  const reactions = new Map<string, FaceReactionCue>();
  function react(event: FaceEvent, doerId: string | null): void {
    const raccoons = [
      { id: 'local', x: state.x, z: state.z },
      ...state.agents.agents.map((agent) => ({ id: agent.id, x: agent.mover.x, z: agent.mover.z })),
    ];
    const doer = raccoons.find((one) => one.id === doerId) ?? { x: state.x, z: state.z };
    const at = performance.now() / 1000;
    for (const [id, cue] of reactionCues(event, doerId, doer, raccoons, FACE_WITNESS_METRES, at)) {
      reactions.set(id, cue);
    }
  }
  function reactedFace(id: string): Expression | null {
    const cue = reactions.get(id);
    if (cue === undefined) return null;
    const face = reactionFace(cue, performance.now() / 1000);
    if (face === null) reactions.delete(id);
    return face;
  }
  function faceCue(id: CharacterId, grievances: number): Expression | null {
    const reacted = reactedFace(id);
    if (reacted !== null) return reacted;
    const now = performance.now() / 1000;
    const seen = startled.get(id);
    if (seen === undefined) startled.set(id, { count: grievances, at: -Infinity });
    else if (grievances > seen.count) startled.set(id, { count: grievances, at: now });
    else seen.count = grievances;
    const at = startled.get(id)?.at ?? -Infinity;
    return cueExpression({
      startled: now - at < FACE_CUES.surprisedSeconds,
      caught: caughtOut(state.agents.agents, state.agents.messes, id, [{ x: state.x, z: state.z }]),
    });
  }
  /**
   * The house seed, for the idle life. Same seed and same minute gives the
   * same raccoon the same scratch on every machine, which is what keeps the
   * flat identical in two tabs without sending a byte about it.
   */
  const gestureSeed = seedFromString(playSeed);
  const playerPersonality = personalityOf(options.playerId);
  /** What his own art has on his feet; anything worn there is read fresh each time. */
  const ownFeet: Footwear =
    options.playerId === undefined ? 'none' : getCharacter(options.playerId).ownFootwear;
  let frame = 0;
  let lastFrameMs = 0;
  let lastPushMs = 0;
  let lastSaveMs = 0;

  /** The day as it stands, to the save a reload starts from. */
  function save(): void {
    const comedy = useComedy.getState().soloFlat;
    const day: FlatSave = {
      clock: state.clock,
      household: state.household,
      needs: state.needs,
      met: [...state.met],
      daysFed: state.daysFed,
    };
    writeFlatSave(comedy === null ? day : { ...day, comedy });
  }
  let running = false;
  /** Tells `state/feed.ts` this flat no longer keeps what he eats. */
  let leaveTable = (): void => undefined;
  /** Seconds of the flat on screen left before the arrival knock, or null when it is not waiting. */
  let knockIn: number | null = null;

  function world(): InteractWorld {
    return {
      apartment: home,
      devices: state.home.devices,
      reservations: state.agents.reservations,
      clock: state.clock,
      household: state.household,
      /* What the player buys for himself comes out of his own coins (SYS-117). */
      pocketMinor: useProfile.getState().coinsMinor,
      actors: [
        {
          id: 'local',
          x: state.x,
          z: state.z,
          needs: state.needs,
          busy: state.action !== null,
          feet: feetOf(ownFeet, outfitFrom(useThings.getState()).feet),
        },
      ],
    };
  }

  /**
   * A line, in the container it belongs in.
   *
   * The tone is chosen by what the line is and when it is said, never for
   * variety: a motive is thought rather than announced, and anything said
   * while the flat is asleep is murmured. A caller that knows better — a
   * reason, a row — passes its own.
   */
  function say(
    text: string | undefined,
    nowMs: number,
    actorId = 'local',
    tone?: SpeechTone,
  ): void {
    if (text === undefined) return;
    const chosen = tone ?? (isQuietHour(state.clock.minuteOfDay / 60) ? 'whisper' : 'say');
    const bubble: Bubble = { id: state.nextBubbleId, actorId, text, tone: chosen, bornAt: nowMs };
    state.nextBubbleId += 1;
    state.bubbles = [...state.bubbles, bubble].slice(-SPEECH_TIMING.maxVisible);
  }

  /**
   * Why a roommate just changed its mind, in its own words.
   *
   * Lesson 7 of the experience references, and the cheapest distinctive
   * thing in either set: every input is state the flat computed when it
   * chose the goal, so this simulates nothing. It fires on the change and
   * nowhere else, it is rate limited to the same cooldown an unprompted line
   * gets, and it is drawn as a thought — nobody announces a motive.
   */
  function explainDecisions(nowMs: number): void {
    const minute = simMinute();
    for (const agent of state.agents.agents) {
      const before = state.lastGoal.get(agent.id) ?? null;
      if (agent.goal === before) continue;
      state.lastGoal.set(agent.id, agent.goal);
      if (agent.goal === null) continue;
      const last = state.lastReasonMinute.get(agent.id);
      if (last !== undefined && minute - last < SPEECH_TIMING.idleCooldownMinutes) continue;
      state.lastReasonMinute.set(agent.id, minute);
      const reason = reasonFor({
        goal: agent.goal,
        personality: personalityOf(agent.id),
        needs: agent.needs,
        grievances: agent.grievances,
        day: state.clock.day,
        company: state.agents.agents.filter(
          (other) =>
            other.id !== agent.id &&
            Math.hypot(other.mover.x - agent.mover.x, other.mover.z - agent.mover.z) <=
              PAIR.reachMetres,
        ).length,
        housePressed: state.household.cleanliness < 50,
      });
      say(reason.line, nowMs, agent.id, 'think');
    }
  }

  /**
   * Everyone in the room, and how far off they are standing.
   *
   * Empty anywhere but the flat itself. The same loop draws the landing,
   * the street and the market hall — `FlatGame.tsx` only mounts the
   * roommates when the place is the flat — so out there a line put in a
   * roommate's mouth would hang over an empty pavement with nobody under
   * it. Outside, the player thinks it instead.
   */
  function bystanders(): readonly Bystander[] {
    if (usePlace.getState().place !== HOME_UNIT) return [];
    return state.agents.agents.map((agent) => ({
      id: agent.id,
      away: Math.hypot(agent.mover.x - state.x, agent.mover.z - state.z),
    }));
  }

  /** Whether there is anything in the flat to eat at all. */
  function nothingToEat(): boolean {
    const counts = countsOf(useThings.getState());
    return !Object.entries(counts).some(([itemId, held]) => held > 0 && isKitchenItem(itemId));
  }

  /**
   * The flat's aside, if this step earned one.
   *
   * The only call into the comedy layer. It gathers what the step did,
   * `remarks.ts` says which of the twelve written occasions that is, and
   * the engine in `packages/sim` decides whether to speak at all and what
   * to say — including its own 55% silence, which is not doubled here.
   *
   * Nothing in this path can fake an event: every field below is something
   * the simulation has already done, and a `HumourLine` cannot hold a
   * number, so the rent figure, the pay and the balance are still said by
   * the interface's own copy and never by a joke.
   */
  function remark(
    nowMs: number,
    dayTurned: boolean,
    messNoticed: boolean,
    nightFell: boolean,
  ): void {
    const moment: FlatMoment = {
      justArrived: state.moment.arrived,
      rentJustPaid: state.household.rentPaidThroughDay > state.rentPaidThrough,
      choreJustDone: state.moment.chore,
      mealJustEaten: state.moment.meal,
      kitchenJustUsed: state.moment.kitchen,
      /* Only worth asking the register when somebody has just looked. */
      larderEmpty: state.moment.kitchen && nothingToEat(),
      daysUntilRent: dayTurned ? daysUntilRent(state.clock) : null,
      balanceMinor: state.household.balance,
      messJustNoticed: messNoticed,
      nightJustFell: nightFell,
    };
    state.moment = { arrived: false, chore: false, meal: false, kitchen: false };
    state.rentPaidThrough = state.household.rentPaidThroughDay;

    const said = remarkOn(moment, {
      rng: state.rng,
      history: state.humour,
      minuteOfDay: state.clock.minuteOfDay,
      scene: sceneOf(usePlace.getState().place),
      nowMinute: simMinute(),
      bystanders: bystanders(),
      reachMetres: PAIR.reachMetres,
      personalityOf: (id) => personalityOf(id as CharacterId),
    });
    state.rng = said.rng;
    /*
     * Back to the store, because the flat does not outlive a screen change
     * and the memory has to. Written only when it has grown: `patch` is a
     * store write, and a silent step changes nothing.
     */
    if (said.history !== state.humour) {
      state.humour = said.history;
      useGameStore.getState().patch({ humour: said.history });
    }
    /* A roommate within earshot says it; alone, he thinks it instead. */
    say(said.text, nowMs, said.speakerId ?? 'local', said.speakerId === null ? 'think' : undefined);
  }

  /**
   * Whether the player has something edible in their paws.
   *
   * Read from the one register of owned things rather than a second list, so
   * the chip that offers to share food is offered when there is food — the
   * same fact the raccoon is visibly holding.
   */
  function holdingFood(): boolean {
    return carriedFrom(useThings.getState()).some((itemId) => isKitchenItem(itemId));
  }

  /**
   * The roommate the player is standing with, and what may be done about it.
   *
   * Two pieces of stickiness, both of them about the thumb rather than the
   * rules. Whoever is already the pair keeps it while they are anywhere near
   * reach, so two roommates standing together do not swap the stack between
   * them; and the stack holds for a moment after they walk off, so a chip
   * does not vanish from under a thumb that is already on its way down.
   * Everything the chips offer is re-tested when one is taken, so neither
   * can let a player act on somebody who has genuinely gone.
   */
  function pairNow(): PairView | null {
    const held = state.pairWith;
    let closest: (typeof state.agents.agents)[number] | undefined;
    let away: number = PAIR.reachMetres;
    for (const agent of state.agents.agents) {
      const gap = Math.hypot(agent.mover.x - state.x, agent.mover.z - state.z);
      const reach = agent.id === held ? PAIR.reachMetres + PAIR.holdMetres : PAIR.reachMetres;
      if (gap > reach) continue;
      if (agent.id !== held && gap > away) continue;
      away = gap;
      closest = agent;
      if (agent.id === held) break;
    }
    if (closest === undefined) {
      /* Gone, but not yet: the stack is held for a beat so a tap already in
         flight lands on the chip it was aimed at. */
      const last = state.pairLeftAt;
      if (held !== null && last !== null && performance.now() - last < PAIR.lingerMs) {
        return state.pairLast;
      }
      state.pairWith = null;
      state.pairLast = null;
      return null;
    }
    if (closest.id !== held) state.pairWith = closest.id;
    state.pairLeftAt = performance.now();
    const theirMess =
      state.agents.messes.find((mess) => mess.byId === closest.id)?.objectId ?? null;
    const view: PairView = {
      id: closest.id,
      name: getCharacter(closest.id).name,
      x: closest.mover.x,
      z: closest.mover.z,
      offers: pairOffers({
        needs: closest.needs,
        minute: simMinute(),
        history: state.pairHistory.get(closest.id) ?? {},
        theirMessObjectId: theirMess,
        holdingFood: holdingFood(),
      }),
    };
    state.pairLast = view;
    return view;
  }

  /**
   * Where the last thing worth looking at happened, and when.
   *
   * `FEEL.md` §12: the raccoons around you are people. A person whose
   * flatmate says something from across the kitchen looks up. The sim has
   * had `noticeGesture` since the gestures went in and nothing ever fired
   * it, so every raccoon carried on breathing at the wall while the room
   * talked. A bubble is the one event the flat already publishes with an
   * owner and a birth time, so that is what they look at.
   */
  function latestHappening(): Happening | null {
    const bubble = state.bubbles[state.bubbles.length - 1];
    if (bubble === undefined) return null;
    // Only while it is new: a look is a reaction, not a stare. `bornAt` and
    // this both come from `performance.now()`, the one real clock in here.
    if (performance.now() - bubble.bornAt > GESTURES.seconds.notice * 1000) return null;
    if (bubble.actorId === 'local') return { x: state.x, z: state.z, actorId: 'local' };
    const agent = state.agents.agents.find((a) => a.id === bubble.actorId);
    if (agent === undefined) return null;
    return { x: agent.mover.x, z: agent.mover.z, actorId: agent.id };
  }

  /**
   * The look round, if this raccoon is near enough and is not the one who
   * spoke. Null means carry on with whatever the dice had it doing.
   */
  function lookAt(who: string, x: number, z: number): Gesture | null {
    return noticeOf(who, x, z, latestHappening(), simMinute());
  }

  /**
   * The look an answer put on a roommate, while it is still playing.
   *
   * It is the same `Gesture` shape the idle dice hand back and it runs on
   * the same clock, so the rig needs to know nothing about where it came
   * from: `TONE_BODY` chose it, `takePair` wrapped it, this hands it over
   * until its seconds are up.
   */
  function answerGestureFor(agentId: CharacterId): Gesture | null {
    const held = state.answerGesture;
    if (held === null || held.agentId !== agentId) return null;
    const overBy = simMinute() - held.gesture.startedMinute;
    /* A sim minute is 1.5 real seconds, so a two-second look is over in
       rather less than two sim minutes. Two is the generous rounding. */
    if (overBy > 2) {
      state.answerGesture = null;
      return null;
    }
    return held.gesture;
  }

  /**
   * What the landlord is owed, and what the flat can put against it.
   *
   * Read fresh every time rather than cached: the jar moves on every chore
   * and every shift, and a notice that quoted a stale figure would be the
   * one thing in this game that is allowed to be funny and is not.
   */
  function confrontContext(): ConfrontContext {
    return {
      day: state.clock.day,
      balanceMinor: state.household.balance,
      arrears: rentArrears(
        state.household.rentPaidThroughDay,
        state.clock.day,
        state.household.lateFeesMinor,
        state.household.rentMinor,
      ),
      landlord: state.landlord,
    };
  }

  /** The confrontation open in the room, with its offers worked out. */
  function confrontationView(): ConfrontationView | null {
    if (state.confrontationId === null) return null;
    const def = confrontation(state.confrontationId);
    if (!def) return null;
    const context = confrontContext();
    return { def, offers: offersFor(def, context), owedMinor: context.arrears.owedMinor };
  }

  /** Somebody who wants a word, waiting until the player's paws are free. */
  let caller: { readonly def: ConfrontationDef; readonly since: number } | null = null;

  /** They are heard at once, from the door or across the room; the sheet comes when he is free. */
  function comeCalling(def: ConfrontationDef): void {
    if (caller !== null) return;
    caller = { def, since: simMinute() };
    const nowMs = performance.now();
    const here = state.agents.agents.some((one) => one.id === def.speaker);
    if (here) say(def.coming, nowMs, def.speaker);
    else say(def.coming, nowMs, 'local', 'think');
  }

  /** Opens it, in the first quiet moment, or after an hour of never having one. Never mid-step. */
  function answerCaller(): void {
    if (caller === null || state.confrontationId !== null || hasHim()) return;
    if (useWalking.getState().walking) return;
    if (leftAlone() && simMinute() - caller.since < CALLER_WAITS_MINUTES) return;
    const { def } = caller;
    caller = null;
    if (def.id === EVICTION_NOTICE.id) {
      /* He paid while the landlord was on the stairs. */
      if (!rentNoticeDue()) return;
      state.landlord = serveNotice(state.landlord, state.clock.day);
    }
    state.confrontationId = def.id;
    state.confrontOutcome = null;
    state.confrontRefusal = null;
  }

  function rentNoticeDue(): boolean {
    return noticeDue(
      state.landlord,
      state.household.rentPaidThroughDay,
      state.clock.day,
      state.household.lateFeesMinor,
      state.household.rentMinor,
    ).due;
  }

  /**
   * The landlord, on the day the rent did not get paid.
   *
   * Not rolled for and not scheduled: `noticeDue` reads the arrears the
   * household itself recorded, so a player who pays never meets him and a
   * player who does not meets him on the day it happens.
   */
  function knockForRent(): void {
    const arrears = rentArrears(
      state.household.rentPaidThroughDay,
      state.clock.day,
      state.household.lateFeesMinor,
      state.household.rentMinor,
    );
    const before = state.landlord;
    state.landlord = chargeArrears(state.landlord, arrears);
    /* The first missed rent is a note under the door, not a knock. */
    if (warningDue(before, state.landlord)) {
      useNotices.getState().add('message', t('rent.warned'), Date.now());
      react('rent-due', 'local');
    }
    if (state.confrontationId !== null || state.pendingEvent) return;
    if (!rentNoticeDue()) return;
    react('door-knock', 'local');
    comeCalling(EVICTION_NOTICE);
  }

  /**
   * The roommate, after a snack from his shelf.
   *
   * `roommateCatches` decides, on the seeded roll; this only opens the
   * scene when nothing else is already happening in the room.
   */
  function catchSnacker(verb: string): void {
    if (state.confrontationId !== null || state.pendingEvent) return;
    const check = roommateCatches(state.rng, {
      verb,
      day: state.clock.day,
      lastDay: state.roommateDay,
    });
    state.rng = check.rng;
    if (!check.due) return;
    state.roommateDay = state.clock.day;
    comeCalling(PIZZA_CONFRONTATION);
  }

  function push(): void {
    const quest = activeQuest(state.quests, questContext());
    const room = roomAt(home, state.x, state.z);
    const offered = (reach?: number) =>
      unread(interactablesInRange(world(), 'local', reach), readAt, simMinute());
    const reachable = offered();
    const next: Partial<GameState> = {
      clock: state.clock,
      phase: clockPhase(state.clock),
      needs: state.needs,
      meters: hudMeters(state.needs),
      household: state.household,
      landlord: state.landlord,
      devices: state.home.devices,
      deviceNear: deviceInReach(),
      climate: state.home.climate.map((air) => {
        const occupants =
          (room?.id === air.room ? 1 : 0) +
          state.agents.agents.filter((a) => roomAt(FLAT_3B, a.mover.x, a.mover.z)?.id === air.room)
            .length;
        const felt = feltC(state.home, air.room, occupants);
        return { room: air.room, tempC: air.tempC, feltC: felt, band: comfortBand(felt) };
      }),
      roomId: room?.id ?? null,
      roomName: room?.name ?? null,
      nearby: reachable,
      /*
       * What he could walk to, minus what he can already touch.
       *
       * Both lists, always. The flat is dense enough that something is
       * nearly always within arm's reach — the hall mat is 40 cm from the
       * spawn point — so publishing this only when the reach list was empty
       * meant the walk-over offer and the mark on the floor would almost
       * never appear, which is the complaint rather than the fix.
       */
      within: offered(GO_TO.offerMetres)
        .filter((item) => !reachable.some((near) => near.objectId === item.objectId))
        .slice(0, GO_TO.offerMax),
      greetable: offeredHello(performance.now()),
      action: state.action
        ? {
            objectId: state.action.effects.objectId,
            interactionId: state.action.effects.interactionId,
            verb: state.action.effects.verb,
            tag: state.action.tag,
            label: state.action.label,
            verbLabel: state.action.verbLabel,
            objectName: state.action.objectName,
            anim: state.action.effects.anim,
            clip:
              state.action.outcome?.clip ??
              bodyClipAt(
                state.action.effects.interactionId,
                1 - state.action.remainingMinutes / Math.max(1e-6, state.action.totalMinutes),
              ),
            held: PICKED_UP[state.action.effects.interactionId] ?? null,
            sweptPatch: state.action.effects.sweptPatch ?? null,
            rest: state.action.rest,
            showRing: showsRing(state.action.effects.verb, state.action.totalMinutes),
            progress: 1 - state.action.remainingMinutes / Math.max(1, state.action.totalMinutes),
          }
        : null,
      inHand: state.inHand?.tool ?? null,
      approach: state.approach
        ? {
            objectId: state.approach.objectId,
            verb: state.approach.verb,
            tag: interactionFor(home, state.approach.objectId, state.approach.verb)?.tag ?? '',
            objectName:
              state.visiting === null
                ? objectNameOf(home, state.approach.objectId)
                : getCharacter(state.visiting).name,
            phase: state.approach.phase,
          }
        : null,
      actionEvent: state.actionEvent,
      bubbles: state.bubbles,
      pendingEvent: state.pendingEvent,
      eventOutcome: state.eventOutcome,
      confrontation: confrontationView(),
      confrontOutcome: state.confrontOutcome,
      confrontRefusal: state.confrontRefusal,
      rentOwedMinor: rentArrears(
        state.household.rentPaidThroughDay,
        state.clock.day,
        state.household.lateFeesMinor,
        state.household.rentMinor,
      ).owedMinor,
      quest: quest ?? null,
      questProgress: quest ? questProgress(quest, questContext()) : 0,
      questValue: quest ? questValue(quest, questContext()) : 0,
      questTarget: quest ? questTarget(quest, questContext()) : 0,
      questEvent: state.questEvent,
      daysUntilRent: daysUntilRent(state.clock),
      roommates: roommates.map((mate) => {
        const agent = state.agents.agents.find((a) => a.id === mate.id);
        /* Where is X: what they are up to and the room they are in, from
           the same schedule and routes that move them (PARITY §7). */
        const room = agent === undefined ? undefined : roomAt(home, agent.mover.x, agent.mover.z);
        const label = agent?.goal ? GOAL_LABEL[agent.goal] : 'Idling';
        return {
          ...mate,
          doing:
            room === undefined
              ? label
              : t('hud.roommates.where', { doing: label, room: room.name }),
          /* One mark each, off what they remember rather than off the view:
             see `castMark`. A roommate the flat has not started yet is a
             stranger, which is what the greet prompt already says. */
          met: state.met.has(mate.id),
          mark:
            agent === undefined
              ? 'question'
              : castMark({
                  met: state.met.has(mate.id),
                  energy: agent.needs.energy,
                  grievances: grievanceCount(agent.grievances, 'local', state.clock.day),
                  fondnesses: fondnessCount(agent.fondness, 'local', state.clock.day),
                  warmth: relationshipWith(agent.relationships, 'local').warmth,
                }),
        };
      }),
      agents: state.agents.agents.map((agent): AgentView => {
        const using = agent.activity === 'using' ? agentInteraction(home, agent) : undefined;
        return {
          id: agent.id,
          x: agent.mover.x,
          z: agent.mover.z,
          facing: agent.mover.facing,
          speed: agent.mover.speed,
          ...agentPose(home, agent),
          clip:
            using === undefined
              ? null
              : bodyClipAt(
                  using.id,
                  1 - agent.remainingMinutes / Math.max(1e-6, using.durationMinutes),
                ),
          held: using === undefined ? null : (PICKED_UP[using.id] ?? null),
          sweeping: agentSweep(home, agent, using),
          /*
           * One gesture system, three sources, in order of how much they
           * mean: the answer this raccoon just gave the player, then a look
           * round at whatever happened near them, then the idle dice.
           */
          gesture:
            answerGestureFor(agent.id) ??
            lookAt(agent.id, agent.mover.x, agent.mover.z) ??
            gestureFor(gestureSeed, agent.id, simMinute(), personalityOf(agent.id), agent.needs),
          objectId: agent.activity === 'using' ? agent.targetObjectId : null,
          verb: agent.activity === 'using' ? agent.verb : null,
          goal: agent.goal,
          expression: faceCue(agent.id, agent.grievances.length),
        };
      }),
      emote: state.emote,
      reaction: state.reaction,
      pair: pairNow(),
      itemUse: state.itemUse,
      spokeTo: state.spokeTo,
      gesture:
        lookAt('local', state.x, state.z) ??
        gestureFor(gestureSeed, 'local', simMinute(), playerPersonality, state.needs),
      expression: reactedFace('local'),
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

  /** The absolute sim minute, for anything that measures sim time. */
  function simMinute(): number {
    return state.clock.day * 1440 + state.clock.minuteOfDay;
  }

  function note(kind: ActionEvent['kind'], nowMs: number): void {
    state.actionEvent = { kind, at: nowMs };
  }

  /** The actor as the approach controller reads it. */
  function here(): { x: number; z: number; facing: number } {
    return { x: state.x, z: state.z, facing: state.facing };
  }

  /**
   * The player claims his seat in the table the roommates claim theirs in,
   * from the moment he sets off for it until he is up again: nobody sits down
   * on him, and he is never sent to a seat somebody has.
   */
  function claimSeat(on: SeatRef | null, anim: AnimHint): void {
    leaveSeat();
    const object = on === null ? undefined : objectOf(home, on.objectId);
    if (on === null || object === undefined) return;
    const { reservations } = state.agents;
    const capacity = restCapacity(object, anim);
    state.agents = {
      ...state.agents,
      reservations: reserveSeat(reservations, on.objectId, on.seat, 'local', capacity),
    };
  }

  /** Whether he could do this now: false where somebody has the seat or the bed it wants. */
  function seatOpen(object: InteriorObjectDef, def: InteractionDef): boolean {
    return seatingFor(home, object, def, state.agents.reservations, 'local') !== null;
  }

  function leaveSeat(): void {
    if (!Object.values(state.agents.reservations).includes('local')) return;
    const reservations = releaseAll(state.agents.reservations, 'local');
    state.agents = { ...state.agents, reservations };
  }

  /** When he last read each thing that is read (`readBack.ts`). */
  const readAt = new Map<string, number>();

  function clearApproach(): void {
    if (state.approach !== null && state.action === null) leaveSeat();
    state.approach = null;
    state.visiting = null;
    state.steer = null;
  }

  /**
   * Starts the action for real: the resolver gets the last word, because the
   * flat has moved on since the player asked — a roommate may have taken the
   * sink, or the walk may have cost enough minutes to empty a need.
   */
  function startAction(objectId: string, verb: InteractionVerb, nowMs: number): void {
    const result = resolveInteraction(world(), 'local', objectId, verb);
    if (!result.ok) {
      leaveSeat();
      say(result.reason, nowMs);
      note('refuse', nowMs);
      push();
      return;
    }
    /*
     * At the cooker, the cupboards open (ACT-094): no timer runs and no meter
     * moves; what he makes and how long it takes is the recipe's, chosen on
     * the Larder's Cook tab, which finds the cooker in what is in reach.
     */
    if (verb === 'prepare') {
      useKitchen.getState().show();
      push();
      return;
    }
    const def = interactionFor(home, objectId, verb);
    claimSeat(result.on, result.effects.anim);
    /*
     * A meal, a coffee, a long shower: paid from the purse at the start, the
     * way a till takes the money before the food. The Jar has the last word;
     * a purse that moved since the resolver looked refuses here.
     */
    if (result.effects.pocketDelta < 0) {
      const at = wholeMinute(state.clock);
      const jar = useJar.getState();
      jar.tillWallet(at);
      const paid = jar.spend(-result.effects.pocketDelta, def?.tag ?? VERB_LABEL[verb], at);
      if (!paid.ok) {
        say(REFUSAL.brokePocket, nowMs);
        note('refuse', nowMs);
        push();
        return;
      }
    }
    /* His paws are wanted: whatever was in them is put down. */
    state.inHand = null;
    /*
     * A thing in the paw can go two ways: rolled here, once, on the flat's
     * own dice, so the body, the timer and the meters all tell one story.
     */
    const went = rollHandheld(state.rng, result.effects.interactionId);
    state.rng = went.rng;
    /* As he would do it: The Boss reads the label, The Freeloader leaves the bottle (`MANNERS`). */
    const outcome =
      went.outcome === null ? null : outcomeAs(went.outcome, options.playerId ?? 'boss');
    const effects =
      outcome === null ? result.effects : withHandheldOutcome(result.effects, outcome);
    // Optimistic: the action shows the instant it is asked for, before any
    // authority has agreed. The server's answer replaces it, it never waits.
    state.action = {
      effects,
      outcome,
      tag: def?.tag ?? VERB_LABEL[verb],
      label: def?.label ?? VERB_LABEL[verb],
      verbLabel: VERB_LABEL[verb],
      objectName: objectNameOf(home, objectId),
      remainingMinutes: effects.durationMinutes,
      totalMinutes: effects.durationMinutes,
      rest:
        result.on === null
          ? null
          : (poseOf(home, {
              targetObjectId: objectId,
              verb,
              seatOn: result.on.objectId,
              seat: result.on.seat,
            })?.frame ?? null),
      startedMinute: simMinute(),
    };
    note('start', nowMs);
    push();
  }

  /**
   * Takes the player on the walk to something out of reach.
   *
   * The route and the steering are the sim's, so the roommates and the
   * player get there the same way. Nothing moves here: the walk is fed to
   * the mover a frame at a time through `autoWalk`.
   */
  function beginApproach(objectId: string, verb: InteractionVerb, nowMs: number): void {
    const object = objectOf(home, objectId);
    if (!object) {
      say(REFUSAL.unknownObject, nowMs);
      note('refuse', nowMs);
      push();
      return;
    }
    const def = findInteraction(object.kind, verb);
    const { reservations } = state.agents;
    const seating = def === undefined ? null : seatingFor(home, object, def, reservations, 'local');
    if (def !== undefined && seating === null) {
      say(REFUSAL.seatTaken, nowMs);
      note('refuse', nowMs);
      push();
      return;
    }
    const on = seating?.on ?? null;
    const at = on === null ? undefined : objectOf(home, on.objectId);
    if (seating !== null) claimSeat(on, seating.anim);
    const approach = planApproach(home, here(), object, verb, at);
    const step = stepApproach(approach, here(), 0, obstacles);
    if (step.kind === 'stuck') {
      leaveSeat();
      say(ACTION_COPY.cannotReach, nowMs);
      note('refuse', nowMs);
      push();
      return;
    }
    if (step.kind === 'arrived') {
      startAction(objectId, verb, nowMs);
      return;
    }
    state.approach = step.approach;
    state.steer = step.intent;
    note('approach', nowMs);
    push();
  }

  /** Who he may say hello to, as the key and its press both see it. */
  function offeredHello(nowMs: number): readonly CharacterId[] {
    const inReach = greetablesInRange(state.agents.agents, here(), state.met);
    strangers = strangersNow(strangers, inReach, state.met, nowMs);
    return strangers.offered;
  }

  /** Beside him: a stranger gets his hello, and anybody else gets the chips. */
  function reach(mate: CharacterId, nowMs: number): void {
    const inReach = greetablesInRange(state.agents.agents, here(), state.met);
    if (inReach.includes(mate)) {
      api.greet(mate);
      return;
    }
    note('finish', nowMs);
    push();
  }

  function planVisit(mate: CharacterId, at: { readonly x: number; readonly z: number }): void {
    /* No verb waits at the end of this one: `visiting` answers for it. */
    const step = stepApproach(
      planApproach(home, here(), mateAsPlace(mate, at), 'sit'),
      here(),
      0,
      obstacles,
    );
    if (step.kind !== 'moving') return;
    state.approach = step.approach;
    state.visiting = mate;
    state.steer = step.intent;
  }

  /** True when the visit is settled for this frame and there is no more to step. */
  function visitSettled(mate: CharacterId, nowMs: number): boolean {
    const at = state.agents.agents.find((one) => one.id === mate)?.mover;
    if (at === undefined || state.approach === null) return false;
    const next = visitStep(here(), at, state.approach.aim);
    if (next === 'replan') planVisit(mate, at);
    if (next !== 'there') return false;
    clearApproach();
    reach(mate, nowMs);
    return true;
  }

  /** One frame of the walk, driven by the mover's own position. */
  function stepTowardsAction(walkedSeconds: number, nowMs: number): void {
    if (state.visiting !== null && visitSettled(state.visiting, nowMs)) return;
    const approach = state.approach;
    if (!approach) return;
    /* The mover's own time, not the clock's: see `APPROACH.giveUpMinutes`. */
    const elapsed = (walkedSeconds * 60) / CLOCK.secondsPerSimHour;
    const step = stepApproach(approach, here(), elapsed, obstacles);
    if (step.kind === 'arrived') {
      const mate = state.visiting;
      /* Straight on to the job: the seat he walked to stays his. */
      state.approach = null;
      clearApproach();
      if (mate !== null) reach(mate, nowMs);
      else startAction(approach.objectId, approach.verb, nowMs);
      return;
    }
    if (step.kind === 'stuck') {
      clearApproach();
      say(ACTION_COPY.cannotReach, nowMs);
      note('refuse', nowMs);
      push();
      return;
    }
    const turned = step.approach.phase !== approach.phase;
    state.approach = step.approach;
    state.steer = step.intent;
    // Only the change of beat is worth a render; the steering is read off
    // this object every frame without one.
    if (turned) push();
  }

  /**
   * Stop the action part way: the needs it has given so far are kept (a
   * night cut short by a nudge of the stick still rested him), never its
   * money or its chore, which are paid only on finishing.
   */
  function abandonAction(): void {
    const inFlight = state.action;
    if (!inFlight) return;
    state.action = null;
    leaveSeat();
    oncePlugged = null;
    if (paidByTheHour(inFlight.effects.verb)) return;
    const done = 1 - inFlight.remainingMinutes / Math.max(1, inFlight.totalMinutes);
    state.needs = applyNeedDeltas(
      state.needs,
      partialNeedDeltas(inFlight.effects.needDeltas, done),
    );
  }

  function finishAction(nowMs: number): void {
    const inFlight = state.action;
    if (!inFlight) return;
    state.action = null;
    leaveSeat();
    note('finish', nowMs);

    const effects = inFlight.effects;
    state.inHand = takenAlong(effects.interactionId);
    if (!paidByTheHour(effects.verb)) {
      state.needs = applyNeedDeltas(state.needs, effects.needDeltas);
    }
    state.household = applyInteractionToHousehold(state.household, effects, state.clock.day);
    /* The plug is home, the fan is on: the device answers as the body finishes. */
    if (effects.setsDevice !== undefined) {
      const switched = setDevice(state.home, effects.objectId, effects.setsDevice);
      if (switched.ok) {
        state.home = switched.home;
        const line = switchLine(effects.interactionId);
        if (line !== undefined) say(line, nowMs);
      }
    }

    // Cooking and raiding the fridge leave something behind. Somebody will
    // notice, and what they do about it is their business.
    if (effects.cleanlinessDelta < 0) {
      state.agents = addMess(state.agents, {
        objectId: MESS_OBJECT[effects.objectId] ?? effects.objectId,
        byId: 'local',
        day: state.clock.day,
      });
      react('mess', 'local');
    }
    catchSnacker(effects.verb);
    /* Read out as he reads it; it has nothing new for him for a while. */
    const read = readLine(state.rng, effects.interactionId);
    if (read !== null) {
      state.rng = read.rng;
      readAt.set(effects.interactionId, simMinute());
      say(read.line, nowMs, 'local', 'think');
    }
    /* The drink that came back up gets a word; the one that went down needs none. */
    if (inFlight.outcome?.line !== undefined) say(inFlight.outcome.line, nowMs);
    /* The bins taken down by hand empty the bin the flat's comedy smells (COM-153). */
    const solo = useComedy.getState().soloFlat;
    if (solo !== null && emptiesBin(effects.interactionId)) {
      useComedy.getState().keepSolo({ ...solo, binHours: 0 });
    }
    tellStory({ type: 'did', verb: effects.verb, target: effects.objectId });
    // What the comedy layer may remark on once this step is finished. The
    // player's own line below is the flat's answer; the aside is a
    // roommate's, and `remark` lets at most one of them land.
    if (KITCHEN_VERBS.has(effects.verb)) state.moment.kitchen = true;
    if (effects.verb === MEAL_VERB) {
      state.moment.meal = true;
      react('meal', 'local');
    }
    if (effects.isChore) {
      state.moment.chore = true;
      react('chore-done', 'local');
      const line = pickLine(state.rng, 'chore-done');
      state.rng = line.rng;
      say(line.line, nowMs);
      // A mark over the head, so a finished chore lands in the room as well
      // as in the corner of the screen.
      state.emote = { mark: 'heart', at: nowMs };
    }
    if (oncePlugged?.socketId === effects.objectId) oncePlugged.go();
  }

  /*
   * Comedy, alone. The same desk the room runs, read off this flat. Online
   * the room runs it instead, so the local copy stands down while connected,
   * and it only plays in the flat itself.
   */
  const flatSeed = options.seed ?? home.id;
  /* After a reload the flat's comedy memory comes back from the save; in the tab, from the store. */
  const savedComedy =
    useComedy.getState().soloFlat === null ? (readFlatSave()?.comedy ?? null) : null;
  /* How far into this visit the player is: no scene lands on somebody still arriving. */
  let arrival: Arrival = arriveAt(options.spawn.x, options.spawn.z);
  /* The sim minute he is left alone until: what he chose finishes first, and so does the tour. */
  let aloneUntil = Number.NEGATIVE_INFINITY;
  /* What the house has yet to roll for: it waits for him, and is never let go. */
  let owed = { argument: false, phase: false };
  let tour: Tour = TOUR_START;
  /** What he asked of a thing that had no power: he does it once its plug is home. */
  let oncePlugged: { readonly socketId: string; readonly go: () => void } | null = null;
  /** Sim minutes of this visit that went by behind the loading door. */
  let unseenMinutes = 0;
  const soloShop: SoloShop = {
    buy: (buyableId) => useThings.getState().buy(buyableId, wholeMinute(state.clock)).ok,
    cook: (recipeId) => useLarder.getState().cookRecipe(recipeId, 'cooker', state.clock.day).ok,
  };

  function soloFlat(): SoloFlat {
    return {
      clock: state.clock,
      seed: flatSeed,
      character: options.playerId ?? 'boss',
      needs: state.needs,
      agents: state.agents.agents,
      cleanliness: state.household.cleanliness,
      landlord: state.landlord,
      larder: useLarder.getState().larder,
      /* A visit where he never takes a step is not left without a scene for ever. */
      arriving:
        arrival.seconds < TOUR.firstStepSeconds
          ? stillArriving(arrival, stillCoaching())
          : justIn(arrival) || stillCoaching(),
      busy: leftAlone(),
    };
  }

  /** Whether he stands at a fan or an AC of the room he is in. The one on the ceiling is over all of it. */
  function deviceInReach(): boolean {
    const room = roomAt(home, state.x, state.z)?.id;
    return state.home.devices.some((device) => {
      if (device.kind === 'tv' || device.kind === 'ceiling-fan') return false;
      if (device.room !== room) return false;
      const at = home.objects.find((object) => object.id === device.objectId);
      return (
        at !== undefined && Math.hypot(at.x - state.x, at.z - state.z) <= HOME_COMFORT.reachMetres
      );
    });
  }

  /** He is at something of his own, or a breath past it: nothing opens a sheet over him. */
  function leftAlone(): boolean {
    return useOpening.getState().running || simMinute() < aloneUntil;
  }

  /**
   * True while the tour has a card up that is still his to answer: nothing
   * opens a sheet over somebody being shown round (COM-148). Never for long:
   * see `tour.ts`.
   */
  function stillCoaching(): boolean {
    return tourHolds(tour, livedMinutes());
  }

  /** A scene or a house event has the player: the tour stands still, out of sight. */
  function hasHim(): boolean {
    return (
      useOpening.getState().running ||
      state.pendingEvent !== null ||
      useShowcase.getState().run !== null ||
      (useComedy.getState().soloFlat?.desk.director.running ?? null) !== null
    );
  }

  function walkTheTour(seconds: number): void {
    if (hasHim()) return;
    const { welcome, completeWelcomeStep } = useProfile.getState();
    const stepped = stepTour(tour, {
      seconds,
      done: welcome.done,
      skipped: welcome.skipped,
      inReach: useGameStore.getState().nearby.length > 0,
      needLow: NEED_KEYS.some((key) => state.needs[key] < NEEDS.complainBelow),
    });
    tour = stepped.tour;
    if (stepped.finished !== null) completeWelcomeStep(stepped.finished);
  }

  /** Last in the step: the clock may stop for an answer, and the card must be gone by then. */
  function showTheTour(): void {
    const card = hasHim() || !roomInSight() ? null : tour.card;
    if (useTourCard.getState().card !== card) useTourCard.setState({ card });
  }

  /** Something has the room: a scene, an event waiting, or a row. */
  function inAScene(): boolean {
    return hasHim() || state.confrontationId !== null;
  }

  /** He has a line up, or the player has only just spoken to him. */
  function inTalk(id: string, nowMs: number): boolean {
    const { spokeTo, bubbles } = state;
    const holdMs = SPEECH_TIMING.holdSeconds * 1000;
    if (spokeTo?.id === id && nowMs - spokeTo.at < holdMs) return true;
    return bubbles.some((bubble) => bubble.actorId === id);
  }

  /** The seat a flatmate is drawn on, which is not where he stopped walking. */
  function seatedAt(agent: AgentsState['agents'][number]): RestFrame['origin'] | null {
    return agentPose(home, agent).rest?.origin ?? null;
  }

  /** Sim minutes of his new life he has been able to see. */
  function livedMinutes(): number {
    return simMinute() - ARRIVED_MINUTE - unseenMinutes;
  }

  function leaveAlone(): void {
    const { afterJobMinutes } = COMEDY_TUNING;
    const now = simMinute();
    if (!roomInSight()) aloneUntil = Math.max(aloneUntil, now + afterJobMinutes);
    if (stillCoaching()) {
      const left = Math.max(0, TOUR.holdsUntilMinutes - livedMinutes());
      aloneUntil = Math.max(aloneUntil, now + Math.min(TOUR.afterMinutes, left));
    }
    if (state.action !== null || state.approach !== null) {
      aloneUntil = Math.max(aloneUntil, now + afterJobMinutes);
    }
  }

  /** What the house has been waiting to put to him, at this hour of its clock. */
  function rollHouse(clock: SimClock): void {
    const rolls = [
      ...(owed.argument ? [{ chance: 1, events: [FLAT_ARGUMENT] }] : []),
      ...(owed.phase ? [{ chance: EVENT_CHANCE_PER_PHASE, events: undefined }] : []),
    ];
    owed = { argument: false, phase: false };
    for (const { chance, events } of rolls) {
      if (state.pendingEvent !== null) return;
      const roll = rollEvent(state.director, clock, chance, events);
      state.director = roll.state;
      if (!roll.fired) continue;
      state.pendingEvent = roll.fired;
      state.eventOutcome = null;
    }
  }

  /** Asleep: the one job the night's promised bit may cut short, and pays out as it does. */
  function sleeping(): boolean {
    const verb = state.action?.effects.verb;
    return verb === 'sleep' || verb === 'nap';
  }

  function landComedy(solo: SoloComedy, answered: Answered, choice?: ChoiceKind): SoloComedy {
    const landed = landSolo(solo, answered, soloFlat(), soloShop);
    state.needs = landed.needs;
    state.agents = { ...state.agents, agents: landed.agents };
    state.household = { ...state.household, cleanliness: landed.cleanliness };
    state.landlord = landed.landlord;
    const runId = landed.stage.runId;
    if (staged(runId) && choice !== undefined && isCulpritChoice(choice)) {
      /* The night showcase plays its own ending; the chips wait for the end of it. */
      if (choice !== 'own-it') raidTheFridge();
      const chips = landed.stage.directions.flatMap((d) =>
        d.beat === 'chip' ? [{ who: d.who, chip: d.chip }] : [],
      );
      useShowcase.getState().land(runId, { choice, landed: answered.landed }, chips);
    } else {
      useComedy.getState().receive(landed.stage);
    }
    return landed.solo;
  }

  /** The 3am thief ate what was oldest in the fridge: a real line out of the larder. */
  function raidTheFridge(): void {
    const larder = useLarder.getState();
    const oldest = contentsOf(larder.larder, 'chiller')[0];
    if (oldest === undefined) return;
    /* Eating writes the store, and this loop writes over the store: the flat keeps the change itself. */
    feltInFlat(
      {
        awayNeeds: (deltas) => {
          state.needs = applyNeedDeltas(state.needs, deltas);
        },
      },
      () => larder.eatLine(oldest.id, state.clock.day),
    );
  }

  /**
   * The flat's promised bits (`FLAT_SHOWCASE`): the opening, inside a new
   * player's first minutes, and the night's 3am thief, staged with bodies.
   * Only in the flat itself: a player out on the street misses it.
   */
  function startDueShowcase(solo: SoloComedy): SoloComedy {
    if (usePlace.getState().place !== HOME_UNIT || useShowcase.getState().run !== null) {
      return solo;
    }
    const flat = soloFlat();
    const woken = sleeping();
    if (flat.busy && !woken) return solo;
    const scene = soloScene({ ...flat, busy: false }, solo);
    const due = showcaseDue(solo.showcase, scene, solo.desk.director.seed, ARRIVED_MINUTE);
    /* A promised bit keeps its own hour, but never lands the moment the flat opens. */
    if (due === null || justIn(arrival) || stillCoaching()) return solo;
    if (due.kind === 'opening' && woken) return solo;
    const begun = startShowcase(solo.desk, scene, due.bitIds);
    const run = begun.started;
    if (run === null) return { ...solo, desk: begun.desk };
    const next: SoloComedy = {
      ...solo,
      desk: begun.desk,
      showcase: showcaseDone(solo.showcase, due.kind, scene.day),
    };
    const owner = run.cast.owner === undefined ? undefined : run.characters[run.cast.owner];
    if (due.kind === 'opening' || owner === undefined) {
      useComedy.getState().receive(run.setup);
      return next;
    }
    const witness = run.cast.witness === undefined ? undefined : run.characters[run.cast.witness];
    /*
     * If he was asleep he is up and at the fridge now. The sleep cut short
     * keeps the share of its needs he got, so the night's rest so far is not
     * lost (COM-141). Anything else he chose has finished by now.
     */
    if (state.action !== null) note('cancel', performance.now());
    abandonAction();
    clearApproach();
    useShowcase.getState().open({
      runId: run.runId,
      title: bitById(run.bitId)?.title ?? '',
      cast: { thief: options.playerId ?? 'boss', owner, third: witness ?? null },
      options: (run.setup.choice?.options ?? []).flatMap((o) =>
        isCulpritChoice(o.kind) ? [{ kind: o.kind, label: o.label }] : [],
      ),
    });
    return next;
  }

  /** Standing in it, its door open: a flat's story waits for a player who is out, or on a ride. */
  function inTheFlat(): boolean {
    const { place, aboard, placing } = usePlace.getState();
    return place === HOME_UNIT && aboard === null && !placing;
  }

  function stepComedy(): void {
    if (home.id !== FLAT_3B.id || useNetStore.getState().status === 'connected') return;
    const store = useComedy.getState();
    const last = store.soloFlat ?? savedComedy ?? openSoloComedy(playSeed);
    if (!inTheFlat()) {
      useComedy.setState({ soloAway: true });
      store.keepSolo(tickSoloAway(last, soloFlat()));
      return;
    }
    const back = store.soloAway ? askAgain(last, state.clock) : { solo: last, setup: null };
    useComedy.setState({ soloAway: false });
    if (back.setup !== null) store.receive(back.setup);
    /* He is walking, so the card has not opened: the time to answer it has not begun. */
    const unseen = useWalking.getState().walking && useComedyView.getState().choice !== null;
    const before = startDueShowcase(unseen ? timeFromNow(back.solo, state.clock) : back.solo);
    const ran = tickSolo(before, soloFlat());
    let solo = ran.solo;
    for (const stage of ran.turn.stages) {
      const answered = ran.turn.answered.find((a) => a.stage === stage);
      if (answered === undefined) store.receive(stage);
      else solo = landComedy(solo, answered);
    }
    store.keepSolo(solo);
  }

  function answerComedyAlone(runId: string, choice: ChoiceKind): void {
    const solo = useComedy.getState().soloFlat;
    if (solo === null) return;
    const done = answerSolo(solo, runId, choice, state.clock);
    if (done === null) return;
    useComedy.getState().keepSolo(landComedy(done.solo, done.answered, choice));
    push();
  }

  /** What midnight brings, once the house has settled what it could of the rent. */
  function newDay(nowMs: number): void {
    /* The electricity, on rent day, after the rent, and never below an empty jar. */
    if (isRentDay(state.clock.day)) {
      const charge = chargeElectricity(state.household, state.home, FLAT_3B);
      state.household = charge.household;
      state.home = charge.home;
      if (charge.text !== null) say(charge.text, nowMs);
    }
    /* Rent left outstanding has a person attached to it: this is the only thing that puts him at the door. */
    knockForRent();
    /* A roommate may ask the player to chip in (seeded, once a day). */
    useJar.getState().hearRoommates(
      flatSeed,
      state.agents.agents.map((agent) => agent.id),
      options.playerId ?? 'boss',
      wholeMinute(state.clock),
    );
  }

  /** A journey's minutes, lived at once: his needs, the house and the hour, by the rules every minute has. */
  function passMinutes(minutes: number): void {
    const { clock, needs, household: held } = state;
    const { day, events } = passTime(
      { clock, needs, household: held },
      minutes,
      1 + state.agents.agents.length,
    );
    state.clock = day.clock;
    state.needs = day.needs;
    state.household = day.household;
    state.home = stepHome(state.home, HOME_COMFORT.placeholderOutsideC, minutes);
    unseenMinutes += minutes;
    const now = performance.now();
    for (const event of events) say(event.text, now);
    if (day.clock.day > clock.day) newDay(now);
    push();
  }

  function stepSim(dtSeconds: number, nowMs: number): void {
    const previous = state.clock;
    const previousNeeds = state.needs;
    const previousClean = state.household.cleanliness;
    /* Asleep, the night runs fast; the roommates still walk at their own pace. */
    const nextClock = tickClock(
      previous,
      dtSeconds * timeScaleFor(state.action?.effects.verb ?? null),
    );
    const dtHours = hoursBetween(previous, nextClock);

    state.clock = nextClock;
    state.needs = stepNeeds(previousNeeds, dtHours, {
      gainPerHour: { sanity: -grimySanityDrain(state.household) },
    });
    if (state.action) {
      const { effects, totalMinutes, remainingMinutes } = state.action;
      state.needs = stepRest(
        state.needs,
        { verb: effects.verb, needDeltas: effects.needDeltas, totalMinutes, remainingMinutes },
        dtHours * 60,
      );
    }

    // The flat lives whether or not anybody is watching: the three of them
    // keep their own hours, use the same objects the player does and say so.
    const flat = stepAgents(state.agents, {
      clock: nextClock,
      previousClock: previous,
      household: state.household,
      obstacles,
      apartment: home,
      player: { id: 'local', x: state.x, z: state.z },
      playersBeds,
      dtSeconds,
      dtMinutes: dtHours * 60,
    });
    /* While the room is hidden, and until a newcomer has walked, nobody comes between him and the lens. */
    const hidden = !roomInSight();
    const keep = firstSteps() || hidden;
    const lens = lensStands.live ? lensStands : lensBehind(state);
    state.agents = keep
      ? keepTheView(state.agents, flat.state, simMinute(), dtSeconds, state, lens, seatedAt, home)
      : flat.state;
    if (hidden || (keep && !viewKept)) {
      state.agents = clearTheView(state.agents, state, lens, home.spawnPoints, seatedAt);
    }
    viewKept = keep;
    ({ leaving, state: state.agents } = leaveTheLine(leaving, state.agents, {
      player: { x: state.x, z: state.z },
      lens: lensStands,
      obstacles,
      dtSeconds,
      held: keep || !lensStands.live || state.action !== null || inAScene(),
      talking: (id) => inTalk(id, nowMs),
    }));
    if (keep && debugEnabled()) {
      perfStats.firstLook = {
        lens: [lens.x, lens.z],
        mates: state.agents.agents.map((mate) => {
          const { x, z } = seatedAt(mate) ?? mate.mover;
          return `${mate.id} ${mate.activity} ${x.toFixed(2)},${z.toFixed(2)}`;
        }),
      };
    }
    state.household = flat.household;
    for (const line of flat.speech) say(line.text, nowMs, line.agentId);
    explainDecisions(nowMs);

    if (flat.argument) owed = { ...owed, argument: true };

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

    /*
     * The rooms and the meter. Outside is a warm placeholder until the
     * region's weather is wired in (Lane 5 owns it).
     */
    state.home = stepHome(state.home, HOME_COMFORT.placeholderOutsideC, dtHours * 60);
    if (nextClock.day > previous.day) newDay(nowMs);

    /* Behind the loading door the clock runs and he sees none of it: his own time has not begun. */
    const seen = roomInSight();
    if (!seen || useOpening.getState().running) unseenMinutes += dtHours * 60;
    for (const mate of useOpening.getState().met) state.met.add(mate);
    arrival = stepArrival(arrival, seen ? dtSeconds : 0, state.x, state.z);
    if (seen) walkTheTour(dtSeconds);
    leaveAlone();
    /* He has walked: that was the whole of the first lesson. */
    if (arrival.walked) learned('move');
    if (state.action !== null) learned('interact');
    stepComedy();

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
      /* What the last part of the day still owes comes now, whatever he is at: late, never lost. */
      if (owed.phase || owed.argument) rollHouse(previous);
      owed = { ...owed, phase: true };
    }
    if ((owed.phase || owed.argument) && !leftAlone()) rollHouse(nextClock);
    answerCaller();
    showTheTour();

    const quests = stepQuests(state.quests, questContext());
    state.quests = quests.state;
    state.household = quests.household;
    for (const done of quests.completed) say(done.done, nowMs);
    if (quests.completed.length > 0) {
      useQuestsDone.getState().note(quests.completed.map((done) => done.id));
    }
    const finished = quests.completed[0];
    const missed = quests.failed[0];
    if (finished !== undefined) {
      state.questEvent = { kind: 'done', title: finished.title, line: finished.done, at: nowMs };
    } else if (missed !== undefined) {
      state.questEvent = {
        kind: 'missed',
        title: missed.title,
        line: QUEST_COPY.failed,
        at: nowMs,
      };
    }

    /*
     * The flat's one aside for this step. Three crossings it cannot work
     * out for itself: the day turning, the flat tipping from liveable to
     * not, and the hour the night lines were written for — which is the
     * same 23:00 the whisper starts at, so the two agree about when the
     * flat is asleep.
     */
    const quietBefore = isQuietHour(previous.minuteOfDay / 60);
    remark(
      nowMs,
      nextClock.day > previous.day,
      previousClean >= ECONOMY.messyBelow && state.household.cleanliness < ECONOMY.messyBelow,
      !quietBefore && isQuietHour(nextClock.minuteOfDay / 60),
    );

    const cutoff = nowMs - SPEECH_TIMING.holdSeconds * 1000;
    if (state.bubbles.some((b) => b.bornAt < cutoff)) {
      state.bubbles = state.bubbles.filter((b) => b.bornAt >= cutoff);
    }
    if (state.emote && state.emote.at < nowMs - 2200) state.emote = null;
    if (state.reaction && state.reaction.at < nowMs - 2200) state.reaction = null;
  }

  function onVisible(): void {
    if (!document.hidden) lastFrameMs = performance.now();
  }

  /** The clock's hold while a solo bit's choice is read (`choiceHold.ts`). */
  let choiceHold: ChoiceHold = NO_CHOICE_HOLD;

  /** The sheet's quiet countdown to the moment the game answers for the player. */
  function sayAnswerIn(nowMs: number): void {
    const view = useComedyView.getState();
    const run = useComedy.getState().soloFlat?.desk.director.running ?? null;
    const left =
      view.choice === null || run === null
        ? null
        : secondsToAnswer(
            choiceHold,
            nowMs,
            COMEDY_TUNING.choiceReadSeconds * 1000,
            run.startedAt +
              COMEDY_TUNING.choiceTimeoutMinutes -
              (state.clock.day * CLOCK.minutesPerDay + state.clock.minuteOfDay),
          );
    if (left !== view.answerIn) view.set({ answerIn: left });
  }

  function readingChoice(nowMs: number): boolean {
    if (useNetStore.getState().status === 'connected') {
      if (useComedyView.getState().answerIn !== null)
        useComedyView.getState().set({ answerIn: null });
      return false;
    }
    /* Just home: the bit has to be put to them again before there is anything to read. */
    const comedy = useComedy.getState();
    const step = stepChoiceHold(
      choiceHold,
      inTheFlat() && !comedy.soloAway && (comedy.soloFlat?.desk.director.running ?? null) !== null,
      /* Asked, and on the screen: a card waiting until he stops has not opened yet. */
      useComedyView.getState().choice !== null && !useWalking.getState().walking,
      nowMs,
      COMEDY_TUNING.choiceReadSeconds * 1000,
    );
    choiceHold = step.hold;
    sayAnswerIn(nowMs);
    return step.held;
  }

  /** A little of the household's day behind the door, until everybody is at something and off his line. */
  function getAhead(): void {
    if (ahead === null) return;
    const from = performance.now();
    /* The floor they will walk on first, a row at a time. */
    while (performance.now() - from < GET_AHEAD_MS) if (floor.next().done === true) break;
    const lens = lensStands.live ? lensStands : lensBehind(state);
    const player = { id: 'local', x: state.x, z: state.z };
    const { household } = state;
    while (performance.now() - from < GET_AHEAD_MS) {
      const next = getOn(ahead, { household, obstacles, apartment: home, player });
      const minute = next.clock.day * CLOCK.minutesPerDay + next.clock.minuteOfDay;
      ahead = {
        agents: jobsOffTheLine(next.agents, minute, state, lens, seatedAt),
        clock: next.clock,
      };
      const lived = hoursBetween(state.clock, ahead.clock) * 60;
      if (!allBusy(ahead.agents) && lived < AI.gettingOn.mostMinutes) continue;
      /* Whoever is still crossing as the time runs out starts clear of it. */
      const clear = clearTheView(ahead.agents, state, lens, home.spawnPoints, seatedAt);
      state.agents = turnedBack({ ...ahead, agents: clear }, state.clock);
      ahead = null;
      push();
      return;
    }
  }

  function loop(nowMs: number): void {
    if (!running) return;
    frame = requestAnimationFrame(loop);
    const dt = frameStepSeconds((nowMs - lastFrameMs) / 1000);
    lastFrameMs = nowMs;
    if (dt <= 0) return;
    // Paused or reading the day recap alone, the flat stands still. On his way somewhere, too.
    if (simHeldNow()) return;
    /* Under the loading card, the curtain or a door he was sent to, it has not begun: he came home at two, not ten past. */
    if (worldCovered() || doorStillShut()) {
      leaveAlone();
      getAhead();
      return;
    }
    ahead = null;
    if (onTheWay()) return;

    /* A walk to a job stops where it is while an answer is owed: he slows to a stand. */
    if (state.steer !== null && useComedyView.getState().choice !== null) clearApproach();

    /* The night showcase is a scene, not time: the flat's clock holds while it plays. */
    if (useShowcase.getState().run === null && !readingChoice(nowMs)) stepSim(dt, nowMs);
    if (knockIn !== null) {
      knockIn -= dt;
      if (knockIn <= 0) {
        knockIn = null;
        knockForRent();
      }
    }

    if (nowMs - lastPushMs >= PUSH_INTERVAL_MS) {
      lastPushMs = nowMs;
      push();
    }
    if (nowMs - lastSaveMs >= SAVE_INTERVAL_MS) {
      lastSaveMs = nowMs;
      save();
    }
  }

  const api: GameApi = {
    start: () => {
      if (running) return;
      running = true;
      leaveTable = eatsInFlat(api.awayNeeds, passMinutes);
      lastFrameMs = performance.now();
      lastPushMs = 0;
      // Time spent away is not time in the flat: whatever happened to this
      // tab while it was hidden, the next frame measures from now.
      document.addEventListener('visibilitychange', onVisible);
      /*
       * He is already there when you get in. A tenant who walked out of a
       * flat with rent outstanding and walked back into silence would have
       * learned that leaving the room is how you avoid the landlord. He
       * knocks once the flat has been on screen a moment, not before its
       * first frame.
       */
      knockIn = DOOR_KNOCK.afterArrivalSeconds;
      /* Home again: the flat looks up and beams. */
      if (state.moment.arrived) react('friend-arrives', 'local');
      /*
       * Where the comedy layer has now seen him. Written here rather than
       * when the flat is built, because building it happens inside a React
       * render and a store written to from one is a store written to at the
       * wrong time. `cameFromAway` read this a moment ago, in the same
       * render, which is what tells coming home from closing a screen.
       */
      if (debugEnabled()) {
        window.__roomateQuestMoment = (kind) => {
          const open = activeQuest(state.quests, questContext());
          if (open === undefined) return false;
          const line = kind === 'done' ? open.done : QUEST_COPY.failed;
          state.questEvent = {
            kind,
            title: open.title,
            line,
            at: performance.now(),
            holdMs: DEBUG_MOMENT_HOLD_MS,
          };
          push();
          return true;
        };
      }
      push();
      useGameStore.getState().patch({ humourPlace: usePlace.getState().place });
      useComedy.getState().setAnswerer('solo', answerComedyAlone);
      frame = requestAnimationFrame(loop);
    },
    catchUp: () => {
      if (running) return;
      const { clock, needs, household: held } = useGameStore.getState();
      state.clock = clock;
      state.needs = needs;
      state.household = { ...held, rentMinor: household.rentMinor };
      state.rentPaidThrough = held.rentPaidThroughDay;
      state.lastPhase = clockPhase(clock);
      /* What was being read when he left is put to him again, with its full time. */
      choiceHold = NO_CHOICE_HOLD;
    },
    stop: () => {
      if (running) {
        /*
         * The flat is rebuilt from the store when he comes back, and the
         * store trails the game by up to one push: a meal finished in that
         * gap was eaten and then had never happened.
         */
        push();
        save();
      }
      running = false;
      leaveTable();
      delete window.__roomateQuestMoment;
      useComedy.getState().setAnswerer('solo', null);
      document.removeEventListener('visibilitychange', onVisible);
      cancelAnimationFrame(frame);
    },
    onMove: (mover: MoverState, walkedSeconds: number) => {
      state.x = mover.x;
      state.z = mover.z;
      state.facing = mover.facing;
      const nowMs = performance.now();
      if (state.inHand !== null) {
        state.inHand = stillInHand(state.inHand, here(), home.objects);
        if (state.inHand === null) push();
      }
      /*
       * Moving cancels a timed action, as the spec asks: you cannot wash up
       * from the hallway. The grace is for the walk-up — arriving at the
       * sink at 1.4 m/s and stopping takes a tenth of a second, and without
       * it the action the walk was for cancelled itself on the frame it
       * started.
       */
      if (
        state.action &&
        mover.speed > 0.1 &&
        simMinute() - state.action.startedMinute > APPROACH.settleMinutes
      ) {
        abandonAction();
        note('cancel', nowMs);
        push();
      }
      stepTowardsAction(walkedSeconds, nowMs);
    },
    autoWalk: () => state.steer,
    interact: (objectId: string, verb: InteractionVerb) => {
      const nowMs = performance.now();
      // A second ask replaces the walk the first one started, rather than
      // being refused by a flat that is already busy walking.
      clearApproach();
      oncePlugged = null;
      const result = resolveInteraction(world(), 'local', objectId, verb);
      if (!result.ok) {
        if (result.reason === REFUSAL.outOfRange) {
          beginApproach(objectId, verb, nowMs);
          return;
        }
        const socket =
          result.reason === REFUSAL.unplugged
            ? home.objects.find((object) => object.powers === objectId)
            : undefined;
        /* He says it is not plugged in, sees to it, and comes back for what he asked. */
        if (socket !== undefined) {
          say(result.reason, nowMs);
          api.interact(socket.id, 'switch-on');
          oncePlugged = {
            socketId: socket.id,
            go: () => {
              api.interact(objectId, verb);
            },
          };
          return;
        }
        say(result.reason, nowMs);
        note('refuse', nowMs);
        push();
        return;
      }
      startAction(objectId, verb, nowMs);
    },
    act: (targetId: string, actionId: string) => {
      /*
       * The panel's one call, resolved back to the two the flat already
       * has. A roommate takes the greeting; anything else is an object and
       * an interaction id, and the id names its own verb — which is why
       * nothing wider than two strings has to cross the seam.
       */
      if (actionId === 'greet') {
        api.greet(targetId as CharacterId);
        return;
      }
      const def = INTERACTIONS.find((candidate) => candidate.id === actionId);
      if (def === undefined) {
        say(REFUSAL.noSuchVerb, performance.now());
        push();
        return;
      }
      api.interact(targetId, def.verb);
    },
    interactNearest: (verbs: readonly InteractionVerb[], first?: readonly InteractionVerb[]) => {
      const nowMs = performance.now();
      const found =
        (first === undefined ? undefined : nearestOffering(home, here(), first, seatOpen)) ??
        nearestOffering(home, here(), verbs, seatOpen);
      if (!found) {
        state.emote = { mark: 'question', at: nowMs };
        push();
        return;
      }
      api.interact(found.object.id, found.verb);
    },
    cancelApproach: () => {
      oncePlugged = null;
      if (!state.approach) return;
      clearApproach();
      note('cancel', performance.now());
      push();
    },
    /**
     * One chip, taken.
     *
     * The whole exchange in one call, and every part of it comes from a
     * system that already existed: the offer is re-tested here rather than
     * trusted from the chip, because the roommate is walking and may have
     * left; the answer is `respondTo`, four personalities deep, shifted by
     * memory, warmth and tiredness; the mark and the look are the tone's own
     * body language; and the warmth, the trust, the mood and the memory all
     * land on the raccoon who answered.
     *
     * A favour is the one that does not end here: it hands the player the
     * chore the roommate left, which is a walk and a real interaction, so
     * the thanks arrives and the sink is genuinely emptied.
     */
    pairAct: (characterId: CharacterId, approach: PairApproachId) => {
      const nowMs = performance.now();
      const pair = pairNow();
      if (pair === null || pair.id !== characterId) {
        say(GREET_MISSED, nowMs);
        push();
        return;
      }
      const offer = pair.offers.find((one) => one.chip.id === approach);
      if (offer === undefined || !offer.ok) {
        say(offer?.refusal ?? REFUSAL.noSuchVerb, nowMs);
        note('refuse', nowMs);
        push();
        return;
      }
      const agent = state.agents.agents.find((one) => one.id === characterId);
      if (agent === undefined) return;

      const minute = simMinute();
      const result = takePair({
        seed: gestureSeed,
        responderId: agent.id,
        personality: personalityOf(agent.id),
        approacherId: 'local',
        approach,
        needs: agent.needs,
        relationship: relationshipWith(agent.relationships, 'local'),
        grievances: agent.grievances,
        fondness: agent.fondness,
        day: state.clock.day,
        minute,
        aboutObjectId: offer.objectId ?? approach,
      });

      state.pairHistory.set(characterId, {
        ...(state.pairHistory.get(characterId) ?? {}),
        [approach]: minute,
      });
      state.met.add(characterId);

      state.agents = {
        ...state.agents,
        agents: state.agents.agents.map((one) =>
          one.id !== characterId
            ? one
            : {
                ...one,
                mood: moodAfter(one.mood, result.response),
                relationships: adjustRelationship(one.relationships, 'local', {
                  warmth: result.response.warmth,
                  trust: result.response.trust,
                }),
                fondness:
                  result.fondness === null
                    ? one.fondness
                    : addFondness(one.fondness, result.fondness),
              },
        ),
      };

      /* A wind-up is said with an edge on it; everything else is said. */
      say(result.opener, nowMs, 'local', approach === 'prank' ? 'shout' : undefined);
      say(
        result.response.line,
        nowMs,
        characterId,
        result.response.tone === 'sharp' ? 'shout' : undefined,
      );
      state.spokeTo = { id: characterId, at: nowMs };
      state.reaction = { actorId: characterId, mark: result.response.mark, at: nowMs };
      /* A prank that lands: his gasp, and the prankster's laugh. */
      if (approach === 'prank') react('prank-landed', characterId);
      state.answerGesture = { agentId: characterId, gesture: result.gesture };
      tellStory({ type: 'talked', character: characterId });
      note('start', nowMs);

      /* The favour is a promise, not a line: go and do the thing. */
      if (approach === 'favour' && offer.objectId !== null) {
        api.interact(offer.objectId, 'tidy');
        return;
      }
      push();
    },
    walkTo: (characterId: CharacterId) => {
      const nowMs = performance.now();
      const at = state.agents.agents.find((one) => one.id === characterId)?.mover;
      if (at === undefined) return;
      clearApproach();
      if (visitStep(here(), at, at) === 'there') {
        reach(characterId, nowMs);
        return;
      }
      abandonAction();
      planVisit(characterId, at);
      note('approach', nowMs);
      push();
    },
    greet: (characterId: CharacterId) => {
      // Reach is checked here, not trusted from the button, by the rule the
      // button is drawn by: he is held for a beat after he has walked by.
      const nowMs = performance.now();
      if (!offeredHello(nowMs).includes(characterId)) {
        // He walked out of reach between the button being drawn and the
        // thumb landing on it. Say so: a button that does nothing at all
        // reads as broken, which is worse than missing him.
        say(GREET_MISSED, nowMs);
        push();
        return;
      }
      state.met.add(characterId);
      /* The first press of the main key, whatever it did, is the second lesson. */
      learned('interact');
      state.spokeTo = { id: characterId, at: nowMs };
      say(GREETING[characterId] ?? GREETING.default, nowMs, characterId);
      tellStory({ type: 'talked', character: characterId });
      push();
    },
    nudgeTrust: (characterId: CharacterId, delta: number) => {
      if (delta === 0) return;
      state.agents = {
        ...state.agents,
        agents: state.agents.agents.map((one) =>
          one.id !== characterId
            ? one
            : {
                ...one,
                relationships: adjustRelationship(one.relationships, 'local', { trust: delta }),
              },
        ),
      };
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
    setDevice: (objectId: string, setting: number, targetC?: number) => {
      // The remote works anywhere in the room the device is in, nowhere else.
      const device = state.home.devices.find((d) => d.objectId === objectId);
      if (device === undefined) return;
      if (roomAt(FLAT_3B, state.x, state.z)?.id !== device.room) {
        say(HOME_COPY.tooFar, performance.now());
        push();
        return;
      }
      const result = setDevice(state.home, objectId, setting, targetC);
      if (!result.ok) return;
      state.home = result.home;
      push();
    },
    mendTreat: (stay: MendStay, fromMinute: number, toMinute: number) => {
      const gain = treatmentGain(stay, fromMinute, toMinute);
      if (Object.keys(gain).length === 0) return;
      state.needs = applyNeedDeltas(state.needs, gain);
      push();
    },
    mendDose: (medicineId: string) => {
      const medicine = medicineById(medicineId);
      if (medicine === undefined) return;
      state.needs = applyNeedDeltas(state.needs, medicine.needDeltas);
      say(medicine.line, performance.now());
      push();
    },
    activityTick: (session: ActivitySession, fromMinute: number, toMinute: number) => {
      const gain = activityGain(session, fromMinute, toMinute);
      if (Object.keys(gain).length === 0) return;
      state.needs = applyNeedDeltas(state.needs, gain);
      push();
    },
    activityReward: (reward: ActivityReward) => {
      if (Object.keys(reward.needDeltas).length === 0) return;
      state.needs = applyNeedDeltas(state.needs, reward.needDeltas);
      push();
    },
    awayNeeds: (deltas) => {
      if (Object.keys(deltas).length === 0) return;
      state.needs = applyNeedDeltas(state.needs, deltas);
      push();
    },
    cancelAction: () => {
      clearApproach();
      abandonAction();
      note('cancel', performance.now());
      push();
    },
    emote: (mark: EmoteMark) => {
      state.emote = { mark, at: performance.now() };
      push();
    },
    payIn: (amountMinor: number) => {
      const next = payIntoRent(state.household, amountMinor);
      if (next === null) return false;
      const at = wholeMinute(state.clock);
      const jar = useJar.getState();
      /* Caught up with the purse first, so the debit sees what the HUD shows. */
      jar.tillWallet(at);
      const paid = jar.spend(amountMinor, t('jar.note.payIn'), at);
      if (!paid.ok) return false;
      state.household = next;
      say(t('rent.paidIn'), performance.now());
      push();
      return true;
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
    chooseConfrontation: (choiceId: string) => {
      if (state.confrontationId === null) return;
      const def = confrontation(state.confrontationId);
      if (!def) return;

      const answer = resolveConfrontation(state.rng, def, choiceId, confrontContext());
      if (!answer.ok) {
        state.confrontRefusal = answer.reason;
        push();
        return;
      }

      const result = answer.result;
      state.rng = result.rng;
      state.needs = applyNeedDeltas(state.needs, result.needDeltas);
      state.household = {
        ...state.household,
        balance: state.household.balance + result.moneyDelta,
        cleanliness: Math.min(
          100,
          Math.max(0, state.household.cleanliness + result.cleanlinessDelta),
        ),
        /* Settling pays the fees off with the rent; failing adds one. */
        lateFeesMinor:
          result.settledMinor > 0 ? 0 : state.household.lateFeesMinor + result.noticeFeeMinor,
        ...(result.rentPaidThroughDay === undefined
          ? {}
          : { rentPaidThroughDay: result.rentPaidThroughDay }),
      };
      state.landlord = result.landlord;
      state.confrontRefusal = null;
      /* The speaker stays in the room until the player closes it: the
         outcome is said in their face, not behind their back. */
      state.confrontOutcome = result.outcome;
      say(result.outcome, performance.now());
      push();
    },
    dismissConfrontation: () => {
      state.confrontationId = null;
      state.confrontOutcome = null;
      state.confrontRefusal = null;
      push();
    },
    dismissEvent: () => {
      state.pendingEvent = null;
      state.eventOutcome = null;
      push();
    },
  };

  return api;
}
