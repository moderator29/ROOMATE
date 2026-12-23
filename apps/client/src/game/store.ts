/**
 * Everything the HUD draws, in one store.
 *
 * This is a view of the simulation, never a copy of its rules: nothing here
 * decides anything. Something upstream — the local sim today, the Colyseus
 * room tomorrow — works out the next state and pushes it in here. See
 * `localGame.ts` for the seam.
 */

import { create } from 'zustand';
import type { EmoteMark } from '@roomate/shared';
import type {
  AnimHint,
  CharacterClip,
  HandTool,
  SpeechTone,
  CharacterId,
  DayPhase,
  Expression,
  GoalId,
  HudMeterKey,
  InteractionVerb,
  QuestDef,
  ConfrontationDef,
  ComfortBand,
} from '@roomate/content';
import type {
  ChoiceOffer,
  EventInstance,
  Gesture,
  HumourMemory,
  PairOffer,
  HouseholdState,
  Interactable,
  LandlordState,
  Needs,
  RestFrame,
  SimClock,
  DeviceState,
} from '@roomate/sim';
import { createLandlord } from '@roomate/sim';
import { keepUnchanged } from './keepSame.ts';
import { ECONOMY } from '@roomate/content';

/** A line somebody in the flat is saying right now. */
export interface Bubble {
  readonly id: number;
  /** Empty means the local player. */
  readonly actorId: string;
  readonly text: string;
  /**
   * Which container it is drawn in: said out loud, thought, shouted or
   * murmured. Chosen by what the line is and the hour it is said at, never
   * for variety — `packages/content/src/speech.ts` says why.
   */
  readonly tone: SpeechTone;
  /** Real milliseconds, from the page clock, for the fade. */
  readonly bornAt: number;
}

/** A timed interaction in flight. */
export interface RunningAction {
  readonly objectId: string;
  readonly interactionId: string;
  readonly verb: InteractionVerb;
  /**
   * The two-or-three-word name of the action: `Wash Dishes`. This is what
   * the card shows. `label` is flavour and is deliberately kept off it —
   * "Carry six mugs in two hands. Expert." read as an instruction telling
   * the player what to do next.
   */
  readonly tag: string;
  readonly label: string;
  readonly verbLabel: string;
  /** What it is being done to, written out: `the sink`. */
  readonly objectName: string | null;
  /** The clip the player's own rig should hold while this runs. */
  readonly anim: AnimHint | null;
  /** The body's real clip for this chore at this moment (`BODY_WORK`), over the hint. */
  readonly clip: CharacterClip | null;
  /** What a pick-up closes the paw on (`PICKED_UP`). */
  readonly held: HandTool | null;
  /** The floor patch a sweep is cleaning, for the crumbs to move on. */
  readonly sweptPatch: string | null;
  /**
   * The cushion, mattress or stool this action puts the raccoon *on*, when
   * it is one you do off your feet. Null for everything you do standing up.
   */
  readonly rest: RestFrame | null;
  /**
   * Whether this one is worth a progress ring. A tap that opens a door is
   * over before a ring could draw its first frame, and a ring on it reads
   * as the game buffering; a shift at work is a wait the player is meant to
   * feel. See `INTERACTION_TIMING.ringAboveMinutes`.
   */
  readonly showRing: boolean;
  /** 0 to 1. */
  readonly progress: number;
}

/** A walk the flat is taking the player on, before an action can start. */
export interface ApproachView {
  readonly objectId: string;
  readonly verb: InteractionVerb;
  /** The action waiting at the end of the walk, named as the card shows it. */
  readonly tag: string;
  readonly objectName: string | null;
  /** Walking over, or already there and turning to face it. */
  readonly phase: 'walking' | 'turning';
}

/**
 * The last thing that happened to an action, for whatever answers the player
 * back. `at` is a page-clock millisecond, so the same outcome twice still
 * reads as two events.
 */
export interface ActionEvent {
  readonly kind: 'approach' | 'start' | 'finish' | 'cancel' | 'refuse';
  readonly at: number;
}

export interface Roommate {
  readonly id: CharacterId;
  readonly name: string;
  readonly level: number;
  readonly online: boolean;
  readonly host: boolean;
  /** What they are doing right now, in two words: Asleep, Tidying, Working. */
  readonly doing: string;
  /**
   * How you stand with them, as one drawn mark.
   *
   * Lesson 11 of the experience references: a row of the cast, one mark
   * each. `castMark` in the simulation chooses it off what they really
   * remember about you, so the roster cannot invent a feeling.
   */
  readonly mark: EmoteMark;
  /** Whether the player has said hello to them yet. */
  readonly met: boolean;
}

/** Where a roommate is standing, for the scene to draw. */
export interface AgentView {
  readonly id: CharacterId;
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  readonly speed: number;
  /** The clip the rig should blend to while they use something. */
  readonly anim: AnimHint | null;
  /** The body's real clip for the chore in hand (`BODY_WORK`), over the hint. */
  readonly clip: CharacterClip | null;
  readonly held: HandTool | null;
  /** The floor patch they are sweeping and how far through, so the crumbs move for them too. */
  readonly sweeping: { readonly patchId: string; readonly progress: number } | null;
  /** Where they are settling onto, when that clip is a sit or a lie. */
  readonly rest: RestFrame | null;
  /** The small idle motion they are in the middle of, or null. */
  readonly gesture: Gesture | null;
  /** What they are using right now, and with which verb, for the props. */
  readonly objectId: string | null;
  readonly verb: InteractionVerb | null;
  /**
   * What they are up to, as the household AI decided it. Read by the floor
   * marks, which need an answer for a raccoon whose verb has no mark of its
   * own, and by the reason line, which says why this goal won.
   */
  readonly goal: GoalId | null;
  /** The face the moment puts on him (`cueExpression`): surprised, guilty, or null for his own. */
  readonly expression: Expression | null;
}

/**
 * A roommate the player is standing with, and what may be done about it.
 *
 * Lesson 8 of the experience references: the choices live beside the pair,
 * in the world, not in a sheet. The offers are worked out in the simulation
 * — `pairOffers` in `packages/sim` — so the chip stack holds no rule of its
 * own and a dimmed chip always has a real condition behind it.
 */
export interface PairView {
  readonly id: CharacterId;
  readonly name: string;
  readonly x: number;
  readonly z: number;
  readonly offers: readonly PairOffer[];
}

/**
 * Somebody standing in front of the player, waiting for an answer.
 *
 * The offers come with it rather than being worked out by the screen: what
 * a player can afford is a rule, and rules live in `packages/sim`.
 */
export interface ConfrontationView {
  readonly def: ConfrontationDef;
  readonly offers: readonly ChoiceOffer[];
  /** What is outstanding, for the paper in the landlord's hand. */
  readonly owedMinor: number;
}

/** The last answer the flat gave to a use-this intent. */
export interface ItemUse {
  readonly itemId: string;
  readonly ok: boolean;
  /** Why not, when it was refused. Empty when it worked. */
  readonly reason: string;
  /** When it happened, so the same answer twice still reads as two. */
  readonly at: number;
}

export interface RoomAir {
  readonly room: string;
  readonly tempC: number;
  readonly feltC: number;
  readonly band: ComfortBand;
}

/** A quest that has just finished or been missed, and when (performance ms). */
export interface QuestEvent {
  readonly kind: 'done' | 'missed';
  readonly title: string;
  /** The quest's own done line, or the missed line. */
  readonly line: string;
  readonly at: number;
  /** How long the moment holds, when not the card's own default: the debug hook's stills. */
  readonly holdMs?: number;
}

export interface GameState {
  readonly clock: SimClock;
  readonly phase: DayPhase;
  readonly needs: Needs;
  readonly meters: Readonly<Record<HudMeterKey, number>>;
  readonly household: HouseholdState;
  /** The landlord's side of the lease, so the city can tell where he is. */
  readonly landlord: LandlordState;
  /** Every device in the home and what it is set to. */
  readonly devices: readonly DeviceState[];
  /** A fan or an AC of this room is within his reach. */
  readonly deviceNear: boolean;
  /** Each room's air, how it feels with the people and the fans in it, and the word. */
  readonly climate: readonly RoomAir[];
  /** The room the player is standing in, by id, or null in a doorway. */
  readonly roomId: string | null;
  /** The room the player is standing in, or null in a doorway. */
  readonly roomName: string | null;
  readonly nearby: readonly Interactable[];
  /**
   * Things a few steps away but out of arm's reach, nearest first.
   *
   * A player standing in the middle of the room used to be offered nothing
   * but whatever was under his nose: the fridge four metres off was silent,
   * and the game never told him to walk over. These are offered under the
   * ones in reach, and tapping one walks him there and does the thing when
   * he arrives — one tap, not a tap and a refusal.
   */
  readonly within: readonly Interactable[];
  /** Roommates within saying-hello distance who have not been met yet. */
  readonly greetable: readonly CharacterId[];
  readonly action: RunningAction | null;
  /** What he picked up and is walking about with (`TAKEN_ALONG`). */
  readonly inHand: HandTool | null;
  /** The walk up to an action, while one is in progress. */
  readonly approach: ApproachView | null;
  readonly actionEvent: ActionEvent | null;
  readonly bubbles: readonly Bubble[];
  readonly pendingEvent: EventInstance | null;
  /** What the last choice did, shown under the event until dismissed. */
  readonly eventOutcome: string | null;
  /** The person at the door, or null when nobody is. */
  readonly confrontation: ConfrontationView | null;
  /** What the answer did, shown in their place until it is dismissed. */
  readonly confrontOutcome: string | null;
  /** Why an answer was refused, shown under the line. Null when it was not. */
  readonly confrontRefusal: string | null;
  /** Rent outstanding, in minor units. Nought when the lease is settled. */
  readonly rentOwedMinor: number;
  readonly quest: QuestDef | null;
  readonly questProgress: number;
  /** The open quest's number and its target, for "2 of 3". Numbers, so a push that changes nothing re-renders nothing. */
  readonly questValue: number;
  readonly questTarget: number;
  /**
   * The last quest that finished or was missed, so the card can mark it:
   * a finished quest leaves the card the moment it is done, and without
   * this the win had nobody to see it (UI-275, UI-276).
   */
  readonly questEvent: QuestEvent | null;
  readonly daysUntilRent: number;
  readonly roommates: readonly Roommate[];
  /** The three of them in the world, so the scene can put them in it. */
  readonly agents: readonly AgentView[];
  readonly emote: { readonly mark: EmoteMark; readonly at: number } | null;
  /**
   * The mark a roommate answered with, over their own head.
   *
   * `emote` is the player's own. This is anybody else's, and it is raised
   * only by something that really happened to them: today, an approach they
   * answered. The reaction layer draws both.
   */
  readonly reaction: {
    readonly actorId: string;
    readonly mark: EmoteMark;
    readonly at: number;
  } | null;
  /** The roommate within chip reach, with their offers. Null when alone. */
  readonly pair: PairView | null;
  /** The flat's answer to the last item the player tried to use. */
  readonly itemUse: ItemUse | null;
  /** The roommate he last spoke to, and when (`performance.now()`): the lens turns to them. */
  readonly spokeTo: { readonly id: CharacterId; readonly at: number } | null;
  /** The small idle motion the player's own raccoon is in the middle of. */
  readonly gesture: Gesture | null;
  /** The face a game event has put on the player's own raccoon, or null for his own. */
  readonly expression: Expression | null;
  /**
   * What the comedy layer has already said, and when.
   *
   * It lives here rather than in the flat's own state because the flat is
   * thrown away whenever a screen opens — `HEAVY` in `Router.tsx` — and a
   * sense of humour that forgot itself every time somebody looked in the
   * Larder would not be the memory the founder asked for. Nothing draws
   * it; `localGame.ts` writes it and the engine in `packages/sim` reads it.
   */
  readonly humour: readonly HumourMemory[];
  /**
   * The place the comedy layer last saw the player in, so coming home can
   * be told apart from closing a screen. Null before it has ever looked.
   */
  readonly humourPlace: string | null;
}

export interface GameStore extends GameState {
  readonly patch: (next: Partial<GameState>) => void;
}

const EMPTY_NEEDS: Needs = { hunger: 0, energy: 0, hygiene: 0, social: 0, sanity: 0 };

const INITIAL_GAME_STATE: GameState = {
  clock: { day: 1, minuteOfDay: 0 },
  phase: 'morning',
  needs: EMPTY_NEEDS,
  meters: { health: 0, hunger: 0, sanity: 0 },
  household: {
    balance: 0,
    cleanliness: 0,
    rentPaidThroughDay: 0,
    choresDone: 0,
    lateFeesMinor: 0,
    rentMinor: ECONOMY.rentAmount,
  },
  landlord: createLandlord(),
  devices: [],
  deviceNear: false,
  climate: [],
  roomId: null,
  roomName: null,
  nearby: [],
  within: [],
  greetable: [],
  action: null,
  inHand: null,
  approach: null,
  actionEvent: null,
  bubbles: [],
  pendingEvent: null,
  eventOutcome: null,
  confrontation: null,
  confrontOutcome: null,
  confrontRefusal: null,
  rentOwedMinor: 0,
  quest: null,
  questProgress: 0,
  questValue: 0,
  questTarget: 0,
  questEvent: null,
  daysUntilRent: 0,
  roommates: [],
  agents: [],
  emote: null,
  reaction: null,
  pair: null,
  itemUse: null,
  spokeTo: null,
  gesture: null,
  expression: null,
  humour: [],
  humourPlace: null,
};

export const useGameStore = create<GameStore>((set) => ({
  ...INITIAL_GAME_STATE,
  patch: (next) => {
    set((before) => keepUnchanged(before, next));
  },
}));
