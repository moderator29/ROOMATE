/**
 * The shape of a bit (`docs/design/COMEDY.md` §3) and of the stage
 * directions it plays as (`docs/design/COMEDY-BEATS.md`).
 *
 * A bit is data. It never names an actor: it names roles, and the engine in
 * `packages/sim/src/comedy/` casts them from whoever is really in the flat.
 * Its beats are stage directions, not prose, so World stages them and
 * Screens presents them from the same list.
 */

import type { ObjectKind } from '../apartment/types.js';
import type { CharacterId } from '../characters.js';
import type { NeedKey } from '../needs.js';

export type BitFamily =
  | 'kitchen'
  | 'dog'
  | 'street'
  | 'chores'
  | 'clash'
  | 'weather'
  | 'social'
  | 'work'
  | 'trouble'
  | 'sport'
  | 'sick'
  | 'travel'
  | 'random';

/** The parts a bit is cast into. Never hard-wired to a character. */
export const BIT_ROLES = ['culprit', 'owner', 'witness', 'authority', 'bystander'] as const;
export type BitRole = (typeof BIT_ROLES)[number];

/** Who a beat is about: a cast role, or, in a reaction, the one reacting. */
export type ActorRef = BitRole | 'self';

/** What just happened, at the grain a personality reacts to. */
export type ComedyMoment =
  | 'food-stolen'
  | 'mess'
  | 'noise'
  | 'caught'
  | 'lie'
  | 'argument'
  | 'occupation'
  | 'mystery'
  | 'meeting'
  | 'gossip'
  | 'bill';

/** The five ways out for the one caught: honest, funny, sneaky, physical, generous. */
export type CulpritChoice = 'own-it' | 'excuse' | 'blame' | 'run' | 'amends';
/** The five, turned round, for the one wronged or watching. */
export type VictimChoice = 'confront' | 'film' | 'snitch' | 'join-in' | 'let-go';
export type ChoiceKind = CulpritChoice | VictimChoice;

export const CULPRIT_CHOICES: readonly CulpritChoice[] = [
  'own-it',
  'excuse',
  'blame',
  'run',
  'amends',
];
export const VICTIM_CHOICES: readonly VictimChoice[] = [
  'confront',
  'film',
  'snitch',
  'join-in',
  'let-go',
];

export type ComedyMark =
  | 'sweat'
  | 'stress'
  | 'idea'
  | 'question'
  | 'exclaim'
  | 'stars'
  | 'smoke'
  | 'zzz'
  | 'anger'
  | 'heart'
  | 'music';

export type ComedyFace =
  'wide' | 'guilty' | 'chewing' | 'shock' | 'smug' | 'sleepy' | 'cross' | 'happy';

export type ComedyGesture =
  | 'shrug'
  | 'point'
  | 'facepalm'
  | 'slow-clap'
  | 'argue'
  | 'film'
  | 'phone-call'
  | 'chew'
  | 'sniff'
  | 'yawn'
  | 'stretch'
  | 'tap-foot'
  | 'cross-arms'
  | 'whistle'
  | 'clipboard'
  | 'blow-whistle'
  | 'waft';

/** World's Wave 1 props. A prop placed stays until a beat removes it. */
export type ComedyProp =
  | 'sauce-face'
  | 'milk-carton'
  | 'pizza-box'
  | 'last-slice'
  | 'smoke'
  | 'burnt-toast'
  | 'remote'
  | 'sock-pile'
  | 'fridge-lock'
  | 'rota'
  | 'thermostat-sign'
  | 'bin-bag'
  | 'phone'
  | 'takeaway-bag'
  | 'mystery-sandwich'
  | 'camera'
  | 'towel'
  | 'pillow'
  | 'cake'
  | 'delivery-bag';

export type ComedySting = 'catch' | 'fall' | 'reveal' | 'trombone' | 'alarm';

export type Pace = 'sneak' | 'walk' | 'run';
export type Tone = 'calm' | 'loud' | 'whisper' | 'sing';
export type UseVerb = 'open' | 'close' | 'switch' | 'sit' | 'lie' | 'cook' | 'knock' | 'search';

/** A place, as data writes it: a role is somebody to go to. */
export type SpotDef =
  | { readonly kind: 'object'; readonly objectKind: ObjectKind }
  | { readonly kind: 'objectId'; readonly id: string }
  | { readonly kind: 'role'; readonly role: ActorRef }
  | { readonly kind: 'room'; readonly room: string }
  | { readonly kind: 'door' };

/** A place, as the client receives it: a role has become an actor id. */
export type Spot =
  | { readonly kind: 'object'; readonly objectKind: ObjectKind }
  | { readonly kind: 'objectId'; readonly id: string }
  | { readonly kind: 'actor'; readonly id: string }
  | { readonly kind: 'room'; readonly room: string }
  | { readonly kind: 'door' };

/** A consequence chip. It never carries a figure. */
export type RippleChip =
  | { readonly kind: 'need'; readonly need: NeedKey; readonly up: boolean }
  | { readonly kind: 'bond'; readonly withId: string; readonly up: boolean }
  | { readonly kind: 'patience'; readonly up: boolean }
  | { readonly kind: 'nickname'; readonly name: string }
  | { readonly kind: 'scar'; readonly scar: FlatScar }
  | { readonly kind: 'receipt'; readonly buyableId: string };

/**
 * One beat as data. `with: true` starts it with the beat before it. `ms`
 * overrides the beat's usual length. A `say` carries one line per level of
 * escalation: the second time the line is sharper.
 */
type Timed = { readonly with?: boolean; readonly ms?: number };
export type BitBeat = Timed &
  (
    | { readonly beat: 'move'; readonly who: ActorRef; readonly to: SpotDef; readonly pace: Pace }
    | { readonly beat: 'enter'; readonly who: ActorRef; readonly from: SpotDef }
    | {
        readonly beat: 'exit';
        readonly who: ActorRef;
        readonly to: SpotDef;
        readonly quick?: boolean;
      }
    | { readonly beat: 'look'; readonly who: ActorRef; readonly at: SpotDef }
    | {
        readonly beat: 'use';
        readonly who: ActorRef;
        readonly objectKind: ObjectKind;
        readonly verb: UseVerb;
      }
    | { readonly beat: 'eat'; readonly who: ActorRef; readonly item: ComedyProp }
    | { readonly beat: 'freeze'; readonly who: ActorRef }
    | { readonly beat: 'hide'; readonly who: ActorRef; readonly item: ComedyProp }
    | {
        readonly beat: 'gesture';
        readonly who: ActorRef;
        readonly gesture: ComedyGesture;
        readonly at?: SpotDef;
      }
    | {
        readonly beat: 'say';
        readonly who: ActorRef;
        readonly lines: readonly string[];
        readonly tone?: Tone;
      }
    | { readonly beat: 'emote'; readonly who: ActorRef; readonly mark: ComedyMark }
    | { readonly beat: 'face'; readonly who: ActorRef; readonly face: ComedyFace }
    | { readonly beat: 'slip'; readonly who: ActorRef }
    | { readonly beat: 'fall'; readonly who: ActorRef; readonly onto?: SpotDef }
    | { readonly beat: 'getUp'; readonly who: ActorRef; readonly casual: boolean }
    | { readonly beat: 'chase'; readonly who: ActorRef; readonly after: ActorRef }
    | {
        readonly beat: 'prop';
        readonly action: 'place' | 'remove';
        readonly prop: ComedyProp;
        readonly at: SpotDef;
      }
    | { readonly beat: 'catchCam'; readonly on: ActorRef }
    | { readonly beat: 'sting'; readonly sting: ComedySting }
    | { readonly beat: 'wait' }
  );

/** One beat as the client receives it. See `docs/design/COMEDY-BEATS.md`. */
type At = { readonly atMs: number; readonly ms: number };
export type StageDirection = At &
  (
    | { readonly beat: 'move'; readonly who: string; readonly to: Spot; readonly pace: Pace }
    | { readonly beat: 'enter'; readonly who: string; readonly from: Spot }
    | { readonly beat: 'exit'; readonly who: string; readonly to: Spot; readonly quick: boolean }
    | { readonly beat: 'look'; readonly who: string; readonly at: Spot }
    | {
        readonly beat: 'use';
        readonly who: string;
        readonly objectKind: ObjectKind;
        readonly verb: UseVerb;
      }
    | { readonly beat: 'eat'; readonly who: string; readonly item: ComedyProp }
    | { readonly beat: 'freeze'; readonly who: string }
    | { readonly beat: 'hide'; readonly who: string; readonly item: ComedyProp }
    | {
        readonly beat: 'gesture';
        readonly who: string;
        readonly gesture: ComedyGesture;
        readonly at?: Spot;
      }
    | { readonly beat: 'say'; readonly who: string; readonly line: string; readonly tone: Tone }
    | { readonly beat: 'emote'; readonly who: string; readonly mark: ComedyMark }
    | { readonly beat: 'face'; readonly who: string; readonly face: ComedyFace }
    | { readonly beat: 'slip'; readonly who: string }
    | { readonly beat: 'fall'; readonly who: string; readonly onto?: Spot }
    | { readonly beat: 'getUp'; readonly who: string; readonly casual: boolean }
    | { readonly beat: 'chase'; readonly who: string; readonly after: string }
    | {
        readonly beat: 'prop';
        readonly action: 'place' | 'remove';
        readonly prop: ComedyProp;
        readonly at: Spot;
      }
    | { readonly beat: 'catchCam'; readonly on: string }
    | { readonly beat: 'sting'; readonly sting: ComedySting }
    | { readonly beat: 'wait' }
    | { readonly beat: 'choice'; readonly chooserId: string }
    | { readonly beat: 'chip'; readonly who: string; readonly chip: RippleChip }
  );

/** The marks a bit can leave on the flat itself. They stay for days. */
export const FLAT_SCARS = [
  'fridge-lock',
  'fridge-camera',
  'rota-on-wall',
  'forms-on-fridge',
  'thermostat-sign',
  'smoke-stain',
  'bathroom-timer',
  'remote-on-a-string',
] as const;
export type FlatScar = (typeof FLAT_SCARS)[number];

export interface NeedRipple {
  readonly who: ActorRef;
  readonly deltas: Partial<Record<NeedKey, number>>;
}

/** How `who` now feels about `toward`. */
export interface BondRipple {
  readonly who: ActorRef;
  readonly toward: ActorRef;
  readonly warmth?: number;
  readonly trust?: number;
}

/** What an answer does to the real game. No field here is a sum of money. */
export interface RippleDef {
  readonly needs?: readonly NeedRipple[];
  readonly bonds?: readonly BondRipple[];
  /** A grudge `who` holds about `about`, on the real grievance list. */
  readonly grudge?: { readonly who: ActorRef; readonly about: ActorRef };
  /** A good moment `who` keeps about `about`, on the real fondness list. */
  readonly fond?: { readonly who: ActorRef; readonly about: ActorRef };
  readonly cleanliness?: number;
  /** The landlord's patience, in points of a hundred. */
  readonly patience?: number;
  /**
   * A real purchase, through the real purse, by `who`. The price is the
   * catalogue's and is never written here. A refused purchase moves nothing.
   */
  readonly buy?: { readonly who: ActorRef; readonly buyableId: string };
  /** A real recipe cooked from the real larder by `who`. */
  readonly cook?: { readonly who: ActorRef; readonly recipeId: string };
  readonly scar?: FlatScar;
  readonly clearScar?: FlatScar;
  readonly nickname?: { readonly who: ActorRef; readonly name: string };
}

/** What a choice plays as, and what it leaves. */
export interface OutcomeDef {
  readonly beats: readonly BitBeat[];
  readonly ripple: RippleDef;
}

export interface ChoiceDef {
  readonly kind: ChoiceKind;
  /** The button. Twelve words or fewer, no figure. */
  readonly label: string;
  /**
   * An excuse or a blame is rolled against the room: `landed` or `flopped`
   * plays. Every other answer plays `landed`.
   */
  readonly landed: OutcomeDef;
  readonly flopped?: OutcomeDef;
}

/** Who can be cast in a role, and how well each character fits it. */
export interface RoleDef {
  readonly role: BitRole;
  /** Asleep roles are cast from the sleeping: the snorer, the wrong bed's owner. */
  readonly state: 'awake' | 'asleep' | 'any';
  /** Fit per character. Unlisted characters fit at `COMEDY_TUNING.defaultFit`; zero never. */
  readonly fit?: Readonly<Partial<Record<CharacterId, number>>>;
  /** A role that may stay empty: the bit still plays without it. */
  readonly optional?: boolean;
}

/** Facts about the flat a bit can ask for. The engine's scene answers each. */
export type FlatFact =
  | 'labelled-food'
  | 'pizza-in'
  | 'milk-in'
  | 'chores-due'
  | 'bin-full'
  | 'cold-out'
  | 'tv-on'
  | 'delivery-due'
  /** A lock bought for the fridge is on it (`FlatFitting`). */
  | 'fridge-locked';

/** Something a bit bought that stays fitted to the flat until it is taken off. */
export const FLAT_FITTINGS = ['fridge-lock'] as const;
export type FlatFitting = (typeof FLAT_FITTINGS)[number];

export interface BitWhen {
  /** Hours of the day, wrapping past midnight when `to` is smaller. */
  readonly hours?: { readonly from: number; readonly to: number };
  /** A need the culprit is low on: hungry at three in the morning. */
  readonly culpritLow?: { readonly need: NeedKey; readonly below: number };
  readonly cleanlinessBelow?: number;
  readonly facts?: readonly FlatFact[];
  /** A scar that must not be up yet: no fridge raid once the fridge is locked. */
  readonly withoutScar?: FlatScar;
  /** Facts that must not hold: no raid on a fridge that is locked. */
  readonly withoutFacts?: readonly FlatFact[];
}

/** Something that comes back on a later day. */
export interface CallbackDef {
  /** Days after the bit. One is the next morning. */
  readonly afterDays: number;
  /** Only when that was the answer. Left out, whatever it was. */
  readonly when?: ChoiceKind;
  readonly who: BitRole;
  readonly beats: readonly BitBeat[];
}

export interface BitDef {
  readonly id: string;
  /** For the episode card: "The Milk Situation". Never a real show's name. */
  readonly title: string;
  readonly family: BitFamily;
  /** The founder's scenario numbers it comes from. */
  readonly scenarios: readonly number[];
  /** What the room reacts to once it is answered. */
  readonly moment: ComedyMoment;
  readonly roles: readonly RoleDef[];
  readonly when: BitWhen;
  /** The want and the catch. Ends where the choice is put. */
  readonly setup: readonly BitBeat[];
  /** Whose choice it is. */
  readonly chooser: BitRole;
  readonly choices: readonly ChoiceDef[];
  /** Comes back later: a nickname at breakfast, the lock still on. */
  readonly callbacks: readonly CallbackDef[];
  /** Days before it can fire again in the same flat. */
  readonly cooldownDays: number;
  /** How readily the director picks it among the eligible. */
  readonly weight: number;
  /** Everybody in it has their own lines already, so nobody reacts on top of them. */
  readonly alreadySaid?: true;
}

/** How one personality meets a moment: its beats and what it leaves. */
export interface ReactionDef {
  readonly beats: readonly BitBeat[];
  readonly ripple?: RippleDef;
}

/** A character's reactions, by moment, with an answer-specific one where it matters. */
export interface ReactionEntry {
  readonly base: ReactionDef;
  readonly byChoice?: Readonly<Partial<Record<ChoiceKind, ReactionDef>>>;
}

export type ReactionTable = Readonly<Partial<Record<ComedyMoment, ReactionEntry>>>;
