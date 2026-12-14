/**
 * People at work, as data: workplaces, the posts inside them, and the rota
 * that puts a person at a post on certain days at certain hours.
 *
 * The design is `docs/design/CAST-AT-WORK.md`. The rules that read these
 * shapes — who is where at a given minute, what they are wearing, whether a
 * post is covered — are pure and live in `packages/sim/src/atwork`.
 *
 * Hours are sim hours, 0 to 24, and may be fractional (8.5 is half past
 * eight). A window whose end is the smaller number runs past midnight, the
 * same rule the crowd's routines and the flatmates' bands keep.
 */

import type { CharacterBuild, CharacterId } from '../characters.js';
import type { CostumeId } from '../work/kit.js';
import type { Weekday } from '../nightlife/types.js';

/**
 * A stretch of the week something is open: on these weekdays, from this hour
 * to that one. A span belongs to the day it starts, so twenty-two to four on
 * a Friday is Friday's, and still open at two on Saturday morning.
 *
 * The week is Lane 13's `Weekday` (`nightlife/types.ts`): Monday is 0, and
 * move-in day is a Friday (`NIGHT_WEEK`). One week in the game, not two.
 */
export interface OpenSpan {
  readonly days: readonly Weekday[];
  readonly from: number;
  readonly to: number;
}

/** When something is open: every span it lists. Empty is never open. */
export type WorkHours = readonly OpenSpan[];

/** How a person is at their post. Never lying: lying is for patients and sleepers. */
export type Posture = 'stand' | 'sit' | 'walk';

/**
 * Where exactly a post is, in the workplace's own interior.
 *
 * Every kind is a proper anchor, never a point on a piece of furniture:
 *
 * - `staff-spot`: an interior object of kind `staff`, which the furniture
 *   rule keeps clear of everything else in the room.
 * - `seat`: a seat object and the index of one of its `restAt` anchors,
 *   which must be a `sit` anchor. Never a bed.
 * - `rounds`: a walked loop of stops, like the Mend's ward round.
 * - `venue-counter`: behind the counter of a venue in `city/venues.ts`,
 *   facing the spot a customer stands at to be served.
 * - `market-stall`: behind a stall on the Row (`city/market.ts`).
 * - `planned`: the room is not built yet. `needs` says what the building
 *   lane should leave room for, in plain words.
 */
export type PostAnchor =
  | { readonly kind: 'staff-spot'; readonly objectId: string }
  | { readonly kind: 'seat'; readonly objectId: string; readonly seat: number }
  | { readonly kind: 'rounds'; readonly roundsId: string }
  | { readonly kind: 'venue-counter'; readonly venueId: string }
  | { readonly kind: 'market-stall'; readonly stallId: string }
  | { readonly kind: 'planned'; readonly needs: string };

/** One place to work inside a workplace. */
export interface WorkPostDef {
  /** Unique within its workplace. */
  readonly id: string;
  /** Three words at most: it names a spot, not a job. */
  readonly label: string;
  readonly posture: Posture;
  readonly anchor: PostAnchor;
  /** What is done here. Picks the gesture and the props in the hands. */
  readonly duty: DutyId;
  /** How many may work this post at once. One when left out. */
  readonly capacity?: number;
  /** When this post is open, when it differs from the workplace. */
  readonly hours?: WorkHours;
  /** Never empty while it is open. The rota is checked for it. */
  readonly cover?: boolean;
}

/** What a workplace is, which the map, the sound and the crowd all read. */
export type WorkplaceKind =
  | 'clinic'
  | 'shop'
  | 'stall'
  | 'office'
  | 'home-desk'
  | 'site'
  | 'court'
  | 'venue'
  | 'building'
  | 'rounds'
  | 'studio'
  | 'school'
  | 'gym';

/** Which lane builds what is still missing. A lane number, nothing else. */
export interface BuiltBy {
  readonly structure?: number;
  readonly interior?: number;
}

export interface WorkplaceDef {
  readonly id: string;
  /** Its name as it is on the door. Invented, global, never a real brand. */
  readonly name: string;
  readonly kind: WorkplaceKind;
  /** The address, from `city/places.ts` or a planned address in a district. */
  readonly placeId: string;
  /** True when it stands in the game today and people can be drawn in it. */
  readonly built: boolean;
  /** Who builds what is missing. Left out when nothing is. */
  readonly buildBy?: BuiltBy;
  readonly hours: WorkHours;
  readonly posts: readonly WorkPostDef[];
  /** Where a worker on a break goes. A post id in `posts`. */
  readonly breakPostId?: string;
  /** What belongs in it, so the interior lane builds all of it. */
  readonly props: readonly string[];
}

/** A pause inside a shift, at the workplace, costume still on. */
export interface ShiftBreak {
  readonly from: number;
  readonly to: number;
}

/**
 * One line of a rota: this post, these weekdays, these hours.
 *
 * A shift belongs to the day it starts. Nineteen to seven on a Thursday is
 * Thursday's, and still running at three on Friday morning.
 */
export interface RotaShift {
  readonly workplaceId: string;
  readonly postId: string;
  readonly days: readonly Weekday[];
  readonly from: number;
  readonly to: number;
  /** What is worn over the character's own look. Null: their own look is the uniform. */
  readonly costume: CostumeId | null;
  /** A second job, beside the one they are known for. */
  readonly side?: boolean;
  readonly breaks?: readonly ShiftBreak[];
}

export interface WorkerDef {
  readonly id: string;
  /** What a chip above their head says. */
  readonly name: string;
  /** Four words at most: what they do. */
  readonly role: string;
  /** The approved model that plays them. */
  readonly model: CharacterId;
  /** Drawn at this build, so two staff on one model never read as one. */
  readonly build?: CharacterBuild;
  /** Set when this worker *is* a cast character, not just drawn by their model. */
  readonly castId?: CharacterId;
  readonly rota: readonly RotaShift[];
}

/**
 * What a duty is: the gesture the body plays and what is in its paws.
 *
 * The gesture names a clip the animation lane provides; a gesture with no
 * clip yet plays the busy idle, which is why every duty has one to fall
 * back to. The list of clips still to make is in `CAST-AT-WORK.md` §11.
 */
export type WorkGesture =
  | 'serve'
  | 'type'
  | 'write'
  | 'rounds'
  | 'carry'
  | 'shovel'
  | 'operate'
  | 'guard'
  | 'sweep'
  | 'inspect'
  | 'trade'
  | 'broadcast'
  | 'present'
  | 'call'
  | 'perform'
  | 'film'
  | 'read-meter'
  | 'cook'
  | 'coach'
  | 'study'
  | 'stack'
  | 'hand-out'
  | 'rest';

export type DutyId =
  | 'desk-front'
  | 'dispense'
  | 'ward-round'
  | 'floor-round'
  | 'doctor-round'
  | 'counter'
  | 'stall'
  | 'office-desk'
  | 'plans'
  | 'trading'
  | 'gate'
  | 'crane'
  | 'mixer'
  | 'scaffold'
  | 'barrow'
  | 'patrol'
  | 'bench'
  | 'clerk'
  | 'filing'
  | 'usher'
  | 'counsel'
  | 'door'
  | 'broadcast'
  | 'coach'
  | 'dispatch'
  | 'kitchen'
  | 'tables'
  | 'caretaking'
  | 'meters'
  | 'class'
  | 'shelves'
  | 'shoot'
  | 'stage'
  | 'busk'
  | 'odd-jobs'
  | 'flyers'
  | 'collect'
  | 'sweep-square'
  | 'break';

export interface DutyDef {
  readonly id: DutyId;
  readonly gesture: WorkGesture;
  /** What is in the paws while doing it. Plain words; the prop lane draws them. */
  readonly holds: readonly string[];
}
