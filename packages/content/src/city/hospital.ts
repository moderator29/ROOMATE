/**
 * The Mend: the hospital on the Row, as data.
 *
 * Everything a player can do there and everything it costs lives in this
 * file — the two ways of being seen, the pharmacy shelf, what waking up in
 * a bed after a collapse bills — and `packages/sim/src/hospital` reads it
 * without owning a number. The interior is data too, laid out the way the
 * grocer and the venue on the square are, so the Mend costs no downloaded
 * bytes and merges into the same handful of draw calls a room of the flat
 * does.
 *
 * What the art is matching, as `CLAUDE.md` §5 asks:
 * - **`docs/ART-DIRECTION.md`, the locked look:** polished stylised
 *   realism. Real proportions and real object shapes with clean, softened
 *   forms, real materials kept tidy, a bright and warm palette, soft warm
 *   light. It replaces the older chunky, low-poly, flat-matte brief this
 *   file used to follow. A ward in another material language would read as
 *   another game the moment the door shut behind the player.
 * - **Apartment reference 04** for the layout and colour of the walls only:
 *   green to a pale rail, a pale floor and soft daylight.
 * - **Reference 05's green tiled room** for the ward floor and the cool
 *   light of the treatment bay: tile, not boards, where people are washed
 *   and mended.
 * - **The roster nurse, `docs/refs/characters/roster/crop-nurse.png`**, for
 *   the raccoon behind the desk: tan fur, teal scrubs, dark round glasses, a
 *   stethoscope and a badge. Proportion and colour only — the figure is built
 *   out of the prop kit, never traced.
 * - **The founder's clinic kit, `docs/refs/sheets/2026-12-09-clinic-kit.png`**,
 *   for every piece of furniture and kit in the building — all nineteen
 *   cells are used. Silhouette and proportion only: the sheet is a glossy
 *   render in a blue we do not own, its emblem is a protected cross, its
 *   sign is a baked word and its bin carries a real hazard symbol, and none
 *   of those four is reproduced.
 *
 * **Country-neutral, on purpose and in detail.** No real hospital, health
 * system, insurer or brand is named. There is no cross anywhere: the red
 * cross on white is a protected emblem, so the Mend's mark is a heart of
 * our own on a rounded tile, in the game's coral. Cost of care is a real and
 * loaded difference between countries, so it is expressed here as a game
 * number with no commentary — one dear-and-quick way, one free-and-slow way
 * — which is the honest shape `docs/global/12-WORLD-AREAS.md` §15 asks for.
 * Nothing here gives medical advice: a sachet is a sachet.
 *
 * Humour never touches money. Every line may joke; every price, bill and
 * balance reads exact, out of `formatCoinsFull`.
 */

import { frontWindows } from '../interior/frontWindows.js';
import { coins } from '../money.js';
import { PALETTE, PROPS } from '../palette.js';
import type { NeedKey } from '../needs.js';
import type { InteriorDef, InteriorObjectDef, WallDef, WallFinish } from '../apartment/types.js';
import type { KeeperLook } from './keepers.js';
import type { PlaceCrowdDef, VisitorDef } from './people.js';
import type { CharacterId } from '../characters.js';
import type { Outfit } from '../wearables.js';
import { LIFE } from '../life/tuning.js';
import { INTERIOR_KIT } from '../interior/kit.js';
import { cutToSize } from '../furniture/cutToSize.js';

/* ------------------------------------------------------------------ colour */

/**
 * The Mend's own colours: the nurse's scrubs, the ward curtains, the mint of
 * a treatment bay and the coral of the heart. Everything else in the building
 * is `PALETTE` and `PROPS`, so the Mend belongs to the same game as the flat
 * upstairs; these few are declared once, here, and the prop test fails on
 * any colour that is in none of the three.
 */
export const MEND_COLOURS = {
  /** Scrubs: the roster nurse's teal, a shade deeper than the flat's jade. */
  scrubs: '#3f8f88',
  scrubsDeep: '#2f6f6a',
  /** Tan fur and the darker mask, from the same roster card. */
  furTan: '#c9ab8c',
  furMask: '#5a4536',
  /** The treatment curtains, washed-out mint. */
  curtain: '#a9cfc4',
  /** A pale mint for the bay's furniture, so the ward reads cooler than the front. */
  mint: '#d7e8df',
  /** The mark: a coral heart, never a cross. */
  heart: '#e0533f',
  /**
   * The clinical walls: a wipe-clean pale sage below a bumper rail, a
   * cleaner white above, and a teal wayfinding stripe at eye height. Not the
   * flat's green panelling: a ward is a different room.
   */
  wallLower: '#dfe9e4',
  wallUpper: '#f2f4ef',
  wallTrim: '#c8d3cd',
  /** Facade and roof, both already on the Row's own lists. */
  facade: '#cfd6cc',
  roof: '#4e6470',
} as const;

/**
 * The Mend's street front, in metres against the raccoon's 1.1 m.
 *
 * A teal canopy over the door on two posts, a coral heart on a pale roundel
 * beside the door and a second heart on a blade at the kerb. No cross and no
 * words: the heart is the whole sign, the way a cafe's cup is.
 *
 * **Everything is under three metres, and that is the whole design.** The
 * street camera stands seven metres back and pitched 27 degrees down
 * (`CAMERA.distanceLandscape`, `CAMERA.pitchLandscape`), so the top of a
 * phone held sideways cuts the world off at about three metres above the
 * paving at the distance a shopfront is read from. A canopy at three metres
 * and a roundel at four — which is where a real hospital would put them —
 * are simply not in the picture, and what is left is blank wall. So the
 * canopy drops to a raccoon's own doorway height and the marks come down to
 * his eye line.
 */
export const MEND_FRONT = {
  /** The canopy's underside height, its reach out from the wall and its width. */
  canopyAt: 2.1,
  canopyReach: 1.9,
  canopyWidth: 7.2,
  canopyThick: 0.3,
  /**
   * The valance: how far the canopy's front edge drops, and how proud of
   * it the band hangs. A canopy with nothing under its front edge reads as
   * a shelf; the drop is what makes it a shopfront, and it is the one
   * surface of the front at the height a phone held sideways looks at.
   */
  valanceDrop: 0.6,
  valanceProud: 0.06,
  /** A slight fall towards the road, so it reads as a canopy and not a shelf. */
  canopyTilt: -0.08,
  /** The posts stand this far in from the canopy's front corners. */
  postInset: 0.3,
  postThick: 0.2,
  /**
   * The roundel on the canopy's fascia, over the door: how far across, and
   * the heart on it.
   *
   * It was on the wall above the door to begin with, which is where a real
   * hospital puts it and the one place this camera cannot see: under a
   * canopy low enough to be in frame there is no wall left, and from the
   * road the canopy's own edge cuts it in half. On the fascia it is the
   * same mark, in the same place, and it is never hidden by the thing
   * standing in front of it.
   */
  roundel: 0.56,
  /** The heart's width; its lobes and point are measured from it. */
  heart: 0.4,
  /**
   * The blade at the kerb: a post with the heart on both faces, standing
   * across the pavement so a raccoon walking the Row sees it face on. The
   * roundel is for somebody at the door; this is for somebody going past.
   */
  bladePost: 1.1,
  bladeAt: 1.7,
  blade: 1.2,
  bladeHeart: 0.78,
  /**
   * Out from the wall, and along it past the canopy's end.
   *
   * The pavement on the Row is 2.4 m wide and the building stands a little
   * back from the kerb, so 2.3 m out is the last place a post can stand
   * with both feet on the paving: at 3 m it was in the gutter, where a
   * vehicle drives through it.
   */
  bladeOut: 2.3,
  bladePast: 0.6,
  standAlong: 2.0,
  standOut: 2.4,
  /**
   * The paving the Mend's own front is drawn into, which the district's
   * rolled trees, lamps, benches, bins and parked cars keep off: this far
   * along the frontage, this far out from the wall.
   *
   * Wide enough for the canopy and the blade past its end, deep enough to
   * take in the kerb the blade stands at and the gutter a car parks in.
   */
  clear: { width: 13.6, depth: 6.2 },
} as const;

/* ------------------------------------------------------------------ tuning */

/** One way of being seen at the desk. */
export interface CareTierDef {
  readonly id: CareTierId;
  /** Two or three words. It is a button. */
  readonly label: string;
  /** Twelve words or fewer. */
  readonly line: string;
  /** What it costs at the desk, in minor units. Zero is free. */
  readonly priceMinor: number;
  /** How long until a bed is yours, in sim minutes, as an inclusive range. */
  readonly waitMinutes: { readonly min: number; readonly max: number };
}

export type CareTierId = 'seen-now' | 'wait-your-turn';

/** One thing off the pharmacy shelf. */
export interface MedicineDef {
  readonly id: string;
  readonly name: string;
  /** Twelve words or fewer. */
  readonly line: string;
  readonly priceMinor: number;
  /** What one dose does, taken there and then at the counter. */
  readonly needDeltas: Partial<Record<NeedKey, number>>;
}

/**
 * Every number the hospital's rules read.
 *
 * Priced against the economy that already exists, the way `LIFE` is: rent is
 * 1,200 Coins a week, a worked day is worth about 264 and the weekly surplus
 * after rent about 645.
 *
 * - **Seen now is 140 at the desk**: about half a day's work, and a bed in a
 *   few minutes. **Waiting your turn has no desk fee** and costs a long sit
 *   on a plastic bench instead — time or coins, the player picks.
 * - **Both pay for what the doctor hands over.** A treatment ends with one
 *   thing off the pharmacy shelf, chosen for whatever is lowest, at the
 *   shelf's own price. It is on the bill from the moment the desk quotes it,
 *   so the bill paid on the way out is the bill read on the way in. On the
 *   free list a purse that cannot cover it gets no prescription rather than
 *   a refusal: the bench is never refused for money.
 * - **The clock is the game's**, a sim minute every real second and a half
 *   (`CLOCK.secondsPerSimHour`). A visit is therefore minutes, not hours: the
 *   quick way is about ten real seconds on the bench and the free way about
 *   a minute, and a treatment is a little over twenty seconds in the bed.
 *   Faster than life, as the founder asked, and still a visit.
 * - **Collapsing bills 560**, which is `LIFE.price.carried` — the same
 *   figure as being carried into the Mend during an illness, because it is
 *   the same thing happening.
 */
export const MEND = {
  tiers: [
    {
      id: 'seen-now',
      label: 'Seen now',
      line: 'Pay at the desk and a bed is yours shortly.',
      priceMinor: coins(140),
      waitMinutes: { min: 5, max: 8 },
    },
    {
      id: 'wait-your-turn',
      label: 'Wait your turn',
      line: 'No desk fee. Take a seat. Bring a book.',
      priceMinor: 0,
      waitMinutes: { min: 24, max: 40 },
    },
  ] as const satisfies readonly CareTierDef[],

  treatment: {
    /** Sim minutes in a bed once you lie down. */
    minutes: 15,
    /** What a bed, a drip and a wash put back over the whole treatment. */
    gain: { energy: 36, hygiene: 30, sanity: 8 } as Partial<Record<NeedKey, number>>,
    /**
     * At or above this Health the desk sends you home: nothing to treat.
     * Health is the HUD's own meter, the average of energy and hygiene.
     */
    wellAbove: 80,
    /**
     * Sim minutes a called patient has to get to the bed before the nurse
     * gives it to the next name. Long enough to walk the ward twice.
     */
    holdBedMinutes: 30,
  },

  /**
   * What the doctor hands over at the end, by whichever need is lowest.
   * Every id is on the pharmacy shelf, so the bill line is the shelf price.
   */
  prescription: {
    energy: 'sleep-drops',
    hygiene: 'medicated-wash',
    sanity: 'calming-tea',
    hunger: 'vitamin-tin',
    social: 'calming-tea',
  } as Readonly<Record<NeedKey, string>>,

  collapse: {
    /** At or below this Health a raccoon goes down, wherever they are. */
    atHealth: 4,
    /** What the Mend bills for the bed you woke up in. */
    billMinor: LIFE.price.carried,
    /** Where the needs are lifted to, at least, when you come round. */
    wakeFloor: { energy: 46, hygiene: 46, hunger: 30, sanity: 30 } as Partial<
      Record<NeedKey, number>
    >,
  },

  pharmacy: {
    /** The pharmacy keeps shop hours; the desk never shuts. Minutes of the day. */
    opens: 8 * 60,
    closes: 22 * 60,
    /** One dose of each thing per sim day. The pharmacist keeps count. */
    dosesPerDay: 1,
  },

  /** The seed the waiting list rolls from, before a save has its own. */
  seed: 'the-mend',
} as const;

/**
 * The pharmacy shelf. Small prices, small effects, one dose a day each, so it
 * tops a raccoon up and never replaces sleeping, washing and eating.
 *
 * The fever sachet is the illness chapter's remedy at the illness chapter's
 * price: the same sachet, sold from a real counter.
 */
export const MEDICINES: readonly MedicineDef[] = [
  {
    id: 'fever-sachet',
    name: 'Fever sachet',
    line: 'Fizzes, tastes of regret, works by lunch.',
    priceMinor: LIFE.price.remedy,
    needDeltas: { energy: 8, sanity: 8 },
  },
  {
    id: 'sleep-drops',
    name: 'Sleep drops',
    line: 'Two drops, one yawn, a surprisingly good nap.',
    priceMinor: coins(35),
    needDeltas: { energy: 16 },
  },
  {
    id: 'medicated-wash',
    name: 'Medicated wash',
    line: 'Smells like a swimming pool. Works like one.',
    priceMinor: coins(28),
    needDeltas: { hygiene: 20 },
  },
  {
    id: 'vitamin-tin',
    name: 'Vitamin tin',
    line: 'Chalky, orange, and technically a meal.',
    priceMinor: coins(45),
    needDeltas: { energy: 6, hunger: 8, sanity: 4 },
  },
  {
    id: 'calming-tea',
    name: 'Calming tea',
    line: 'Tastes of hay. Somehow it helps.',
    priceMinor: coins(22),
    needDeltas: { sanity: 12 },
  },
  {
    id: 'thermometer',
    name: 'Thermometer',
    line: 'Tells you what you already suspected.',
    priceMinor: coins(18),
    needDeltas: { sanity: 5 },
  },
  {
    id: 'first-aid-case',
    name: 'First-aid case',
    line: 'Everything for a small disaster. Keep it in the flat.',
    priceMinor: coins(85),
    needDeltas: { sanity: 10, energy: 4 },
  },
  {
    id: 'plaster-tin',
    name: 'Tin of plasters',
    line: 'For the cuts. And for the pride.',
    priceMinor: coins(12),
    needDeltas: { sanity: 4 },
  },
];

export function careTier(id: string): CareTierDef | undefined {
  return MEND.tiers.find((tier) => tier.id === id);
}

export function medicineById(id: string): MedicineDef | undefined {
  return MEDICINES.find((medicine) => medicine.id === id);
}

/* ------------------------------------------------------------------- staff */

/** Somebody who works at the Mend: a name, a look and what they say. */
export interface MendStaffDef {
  readonly id: string;
  /** One word. It goes on the panel above what they say. */
  readonly name: string;
  /** What they do, in two or three words. */
  readonly role: string;
  /** The interior object they stand as, so the prop builder can paint them. */
  readonly objectId: string;
  readonly look: KeeperLook & { readonly mask: string };
  readonly lines: {
    readonly greeting: readonly [string, string, string];
    readonly farewell: readonly [string, string, string];
  };
}

/**
 * The desk and the counter.
 *
 * Wren is the roster nurse: tan fur, teal scrubs, the glasses. Odo keeps the
 * pharmacy in a cardigan the colour of the flat's own wood, which is how the
 * two read apart at phone size. Both are raccoons standing behind furniture,
 * built from the prop kit; the crowd outside is where the city's other kinds
 * of people live.
 */
export const MEND_STAFF = {
  nurse: {
    id: 'wren',
    name: 'Wren',
    role: 'Nurse on the desk',
    objectId: 'mend-nurse',
    look: {
      fur: MEND_COLOURS.furTan,
      mask: MEND_COLOURS.furMask,
      outfit: MEND_COLOURS.scrubs,
      trim: PROPS.applianceWhite,
    },
    lines: {
      greeting: [
        'Name, symptoms, and please stop dripping on the floor.',
        'You look awful. That is a professional opinion.',
        'Take a seat or take a bed. One of them costs.',
      ],
      farewell: [
        'Drink water. Sleep. Stop doing whatever that was.',
        'Off you go. Try not to come back.',
        'Mind the step. We have enough customers.',
      ],
    },
  },
  pharmacist: {
    id: 'odo',
    name: 'Odo',
    role: 'Pharmacy counter',
    objectId: 'mend-pharmacist',
    look: {
      fur: '#8d7f72',
      mask: PROPS.charcoal,
      outfit: PALETTE.woodWarm,
      trim: PROPS.paper,
    },
    lines: {
      greeting: [
        'Read the label. Then read it again.',
        'One of each a day. I keep count.',
        'Nothing here tastes nice. That is how it works.',
      ],
      farewell: [
        'With water. Not with fizzy pop.',
        'Back tomorrow if it has not worked.',
        'Shake it first. No, more than that.',
      ],
    },
  },
} as const satisfies Readonly<Record<string, MendStaffDef>>;

/** The member of staff standing as this interior object, if any. */
export function mendStaffAt(objectId: string): MendStaffDef | undefined {
  return Object.values(MEND_STAFF).find((staff) => staff.objectId === objectId);
}

/* ------------------------------------------------------------------ people */

/** One stop on somebody's rounds: where they stand, which way, for how long. */
export interface RoundStop {
  readonly x: number;
  readonly z: number;
  /** Degrees, 0 is +Z, the way they face while stopped. */
  readonly facing: number;
  /** Real seconds stood here. Nought is a corner they walk round. */
  readonly pause: number;
  /** Whether they are doing something with their paws while stopped. */
  readonly busy: boolean;
}

/** Somebody who walks the ward, on a loop. */
export interface RoundsDef {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  /** The cast model that plays them. */
  readonly model: CharacterId;
  /** Drawn at this build instead of the model's own, so two of one model never read as one. */
  readonly build?: { readonly height: number; readonly girth: number };
  /** Metres a second while walking: an unhurried ward pace. */
  readonly pace: number;
  /** In order, and back to the first. Every leg is a straight line clear of furniture. */
  readonly stops: readonly RoundStop[];
  /** The work costume over their own look, when the rota puts them on shift (Lane 22). */
  readonly worn?: Outfit;
}

/**
 * The doctor and the ward nurse, on their rounds.
 *
 * Every leg was walked out on the plan: the aisle between the bed feet and
 * the exam screen is clear, the trolley and the bin stand off it, and the
 * one corner that would have clipped the exam bed has a stop of its own. The
 * doctor is the cast's bill-payer in his white shirt and lanyard, which is
 * how a consultant dresses on a ward; the ward nurse is the roster nurse,
 * a size down from Wren at the desk so the two never read as one raccoon.
 */
export const MEND_ROUNDS = {
  doctor: {
    id: 'lark',
    name: 'Dr Lark',
    role: 'Doctor on the ward',
    model: 'billpayer',
    pace: 0.95,
    stops: [
      { x: 12.4, z: 9.55, facing: 134, pause: 7, busy: true },
      { x: 11.4, z: 7.4, facing: 180, pause: 0, busy: false },
      { x: 11.4, z: 5.9, facing: 180, pause: 0, busy: false },
      { x: 12.7, z: 3.3, facing: 180, pause: 5, busy: true },
      { x: 14.9, z: 3.3, facing: 180, pause: 5, busy: true },
      { x: 11.4, z: 5.9, facing: 0, pause: 0, busy: false },
      { x: 11.4, z: 7.4, facing: 0, pause: 0, busy: false },
    ],
  },
  nurse: {
    id: 'pip',
    name: 'Pip',
    role: 'Ward nurse',
    model: 'nurse',
    build: { height: 0.93, girth: 0.95 },
    pace: 1.1,
    stops: [
      { x: 14.0, z: 3.4, facing: 180, pause: 4, busy: true },
      { x: 14.72, z: 5.6, facing: 90, pause: 3, busy: true },
      { x: 14.72, z: 9.25, facing: 225, pause: 5, busy: true },
      { x: 11.6, z: 9.9, facing: 270, pause: 0, busy: false },
      { x: 11.2, z: 5.9, facing: 180, pause: 0, busy: false },
      { x: 10.4, z: 5.45, facing: 180, pause: 4, busy: true },
    ],
  },
  /*
   * Reception's own nurse, on the floor rather than behind the desk: the
   * head of the queue, round past the side bench, behind the back row, a
   * word with whoever is in the wheelchair, and back. A size up from Wren
   * and Pip, so the three nurses are three raccoons.
   */
  lobby: {
    id: 'sol',
    name: 'Sol',
    role: 'Nurse on reception',
    model: 'nurse',
    build: { height: 1.06, girth: 1.06 },
    pace: 1.0,
    stops: [
      { x: 6.75, z: 2.9, facing: 250, pause: 5, busy: true },
      { x: 7.0, z: 4.9, facing: 0, pause: 0, busy: false },
      { x: 7.05, z: 7.85, facing: 0, pause: 0, busy: false },
      { x: 5.6, z: 8.1, facing: 180, pause: 4, busy: true },
      { x: 3.2, z: 7.9, facing: 270, pause: 0, busy: false },
      { x: 2.55, z: 5.45, facing: 226, pause: 6, busy: true },
      { x: 2.85, z: 2.85, facing: 90, pause: 0, busy: false },
    ],
  },
} as const satisfies Readonly<Record<string, RoundsDef>>;

/**
 * Where the doctor goes when the player is the one in bed one: the foot of
 * it on the open side, looking at the pillow. Straight across the aisle from
 * any stop on the rounds above.
 */
export const MEND_ATTEND = { x: 11.15, z: 2.95, facing: 207 } as const;

/**
 * The Mend's patients. The ones being treated are in their beds and on the
 * exam couch; the ones waiting take a free bench seat before standing, as
 * every visitor does (`world/people/`), leaving a seat between strangers
 * where they can. The last to arrive stands by the window, never at the desk.
 */
export const MEND_VISITORS: readonly VisitorDef[] = [
  { id: 'patient-bed-2', model: 'banker', seats: ['mend-bed-2'] },
  { id: 'patient-bed-3', model: 'cook', seats: ['mend-bed-3'] },
  { id: 'patient-exam', model: 'meterreader', seats: ['mend-exam-bed'] },
  { id: 'patient-wheelchair', model: 'techbro', seats: ['mend-wheelchair'] },
  {
    id: 'patient-prescription',
    model: 'influencer',
    seats: [],
    stand: { x: 2.75, z: 7.5, facing: 270 },
    busy: true,
  },
  {
    id: 'patient-second-opinion',
    model: 'musician',
    seats: [],
    stand: { x: 2.75, z: 8.6, facing: 270 },
    busy: false,
  },
  ...(
    [
      ['patient-1', 'student'],
      ['patient-2', 'musician'],
      ['patient-3', 'caretaker'],
      ['patient-4', 'shopkeeper'],
      ['patient-5', 'rider'],
    ] as const
  ).map(([id, model]): VisitorDef => ({
    id,
    model,
    seats: ['mend-bench-front', 'mend-bench-back', 'mend-bench-side'],
    stand: { x: 1.3, z: 8.6, facing: 90 },
  })),
];

/* -------------------------------------------------------------------- copy */

/**
 * What the Mend says. Short, plain, and dry where it fits; twelve words or
 * fewer a line, which `hospital.test.ts` holds.
 *
 * The hospital's words live beside its rules rather than in `copy.ts`, the
 * way the lift's shut-floor lines live in `building/lift.ts`: they are facts
 * about this building and have to stay true when it changes.
 */
export const MEND_COPY = {
  deskTitle: 'The Mend',
  deskPrompt: 'Front desk',
  pharmacyTitle: 'Pharmacy',
  pharmacyPrompt: 'Pharmacy counter',
  health: 'Health',
  waiting: 'On the list. Your name gets called soon.',
  called: 'Bed one is yours. Through to the ward.',
  treating: 'In a bed, wired up, getting better.',
  inBedDoor: 'Not before the drip is done. It will not be long.',
  done: 'All done. Settle up at the desk.',
  paidUp: 'Paid in full. You may go home now.',
  leaveWarn: 'Leave now and you lose your place.',
  leftList: 'You walked out. Your place went to somebody else.',
  lostBed: 'You took too long. Back on the list.',
  billWaits: 'Your bill waits at the desk. It is in your Jar.',
  payAtDesk: 'Pay at the front desk',
  paidSplit: 'Paid. {yours} from you, {flat} from the flat.',
  quote: 'What you will pay on the way out',
  join: 'Join the list',
  lieDown: 'Lie down',
  sitDown: 'Sit down',
  standUp: 'Stand up',
  payBill: 'Pay the bill',
  kicker: {
    waiting: 'Waiting',
    called: 'Called',
    treating: 'Being seen',
    discharged: 'Discharged',
  },
  refusal: {
    'unknown-tier': 'That is not a way to be seen here.',
    'already-in': 'You are already on the list. Sit down.',
    'bill-open': 'Your last bill is still open. Pay it first.',
    'well-enough': 'Nothing wrong with you. Go home, annoy somebody else.',
    short: 'Not enough coins for that. The bench is free.',
    'unknown-medicine': 'Never heard of it. Try the shelf.',
    'taken-today': 'You had one today. Come back tomorrow.',
    shut: 'Pharmacy is shut. The desk is open all night.',
    'not-called': 'Not your turn yet. Sit tight.',
    'nothing-owed': 'You owe nothing. Lovely.',
  },
  bill: {
    title: 'The bill',
    treatment: 'Treatment at the Mend',
    deskFee: 'Seen now, at the desk',
    bed: 'Bed, drip and a wash',
    medicine: 'From the pharmacy',
    collapse: 'Carried in to the Mend',
    paid: 'Paid from your coins',
    covered: 'Covered by the flat',
    free: 'Nothing to pay. The bench was free.',
    woke: 'You went down. You came round in a bed here.',
    total: 'Total',
  },
} as const;

export type MendRefusalId = keyof typeof MEND_COPY.refusal;

/**
 * The sound lane's hook. The ward's own room tone is theirs to make; this is
 * the key it should answer to, and the place it plays in.
 */
export const MEND_AMBIENCE = { key: 'mend-ward', place: 'the-mend' } as const;

/**
 * The Mend's sound, in real seconds. The monitor bips at a resting heart's
 * pace; the chime calls a number about twice a minute, the first one soon
 * after a player walks in so they hear what it is for; somebody talks or a
 * trolley goes by every little while.
 */
export const MEND_SOUND = {
  beepEvery: 1.6,
  chimeFirst: 6,
  chimeEvery: [24, 40] as const,
  murmurEvery: [9, 18] as const,
} as const;

/* ---------------------------------------------------------------- interior */

/** The plan, in metres. */
const WIDTH = 16;
const DEPTH = 12;
/** Where the wall between the front room and the ward stands. */
const DIVIDE_X = 9;
/** A ward window's sill: over the bed heads, under the head of the kit's glazing. */
const WARD_SILL = 1.2;
/** The ward's doorway in that wall, its centre measured from the north end. */
const WARD_DOOR_AT = 3.6;
/** Where the door is in the south wall, measured from its west end. */
const DOOR_AT = 4.6;

/** Four walls to the ceiling, the way in through the south one. */
const WALLS: readonly WallDef[] = [
  { id: 'mend-north', from: [0, 0], to: [WIDTH, 0], kind: 'exterior', thickness: 0.2 },
  { id: 'mend-west', from: [0, 0], to: [0, DEPTH], kind: 'exterior', thickness: 0.2 },
  {
    id: 'mend-south',
    from: [0, DEPTH],
    to: [WIDTH, DEPTH],
    kind: 'exterior',
    thickness: 0.2,
    openings: [{ at: DOOR_AT, width: 1.8 }],
  },
  { id: 'mend-east', from: [WIDTH, 0], to: [WIDTH, DEPTH], kind: 'exterior', thickness: 0.2 },
  /*
   * The ward's own wall: full height, wall to wall, with a doorway off the
   * waiting room. A ward is a room you go into, not a pen you look over
   * (the quality bar's full-height walls, 14 December). It runs north to
   * south, so the south-east camera sees down it, never through it.
   */
  {
    id: 'mend-divide',
    from: [DIVIDE_X, 0],
    to: [DIVIDE_X, DEPTH],
    kind: 'partition',
    thickness: 0.18,
    openings: [{ at: WARD_DOOR_AT, width: 1.4 }],
  },
];

const ROOMS = [
  {
    id: 'mend-front',
    name: 'Reception',
    x: [0, DIVIDE_X],
    z: [0, DEPTH],
    floor: 'tile',
    warmth: 'warm',
  } as const,
  {
    id: 'mend-ward',
    name: 'The ward',
    x: [DIVIDE_X, WIDTH],
    z: [0, DEPTH],
    floor: 'tile',
    warmth: 'cool',
  } as const,
];

type MendRoom = 'mend-front' | 'mend-ward';

interface Piece {
  readonly id: string;
  readonly kind: InteriorObjectDef['kind'];
  readonly room: MendRoom;
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  readonly rotation?: number;
  readonly elevation?: number;
  readonly solid?: boolean;
  readonly interactAt?: InteriorObjectDef['interactAt'];
  readonly restAt?: InteriorObjectDef['restAt'];
  readonly powered?: boolean;
}

/** Seat height of a waiting bench: the moulded seat's top, as the builder draws it. */
const BENCH_SEAT_Y = 0.48;
/** The top of a ward mattress. */
const MATTRESS_Y = 0.56;

/**
 * One sitting anchor per moulded seat of a bench, in the order the builder
 * draws them, turned with the bench. The builder spaces seats evenly along
 * its width at one per 0.62 m, which is the rule repeated here so a seat
 * and the place a raccoon sits on it are the same place.
 */
function benchSeats(
  x: number,
  z: number,
  width: number,
  rotation: number,
): NonNullable<InteriorObjectDef['restAt']> {
  const seats = Math.max(1, Math.round(width / 0.62));
  const pitch = width / seats;
  const angle = (rotation * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return Array.from({ length: seats }, (_, i) => {
    const local = -width / 2 + pitch * (i + 0.5);
    return {
      x: Math.round((x + local * cos) * 1000) / 1000,
      z: Math.round((z - local * sin) * 1000) / 1000,
      surfaceY: BENCH_SEAT_Y,
      facing: rotation,
      pose: 'sit' as const,
    };
  });
}

/** Lying in a ward bed: head on the pillow at the wall, feet towards the aisle. */
function bedRest(x: number, z: number, depth: number): NonNullable<InteriorObjectDef['restAt']> {
  return [
    { x, z: z - depth / 2 + 0.3, surfaceY: MATTRESS_Y, facing: 0, pose: 'lie', pillowM: 0.08 },
  ];
}

/** The desk's object id, which the reach test and the portal tests look for. */
export const MEND_DESK_ID = 'mend-desk';
/** The pharmacy counter's object id. */
export const MEND_PHARMACY_ID = 'mend-pharmacy';
/** The door back out to the Row. */
export const MEND_DOOR_ID = 'mend-door-street';
/** The bed a treatment is given in, and a collapsed raccoon wakes beside. */
export const MEND_BED_ID = 'mend-bed-1';

/**
 * What stands in the Mend.
 *
 * Every cell of the founder's clinic kit
 * (`docs/refs/sheets/2026-12-09-clinic-kit.png`) is somewhere in here, with
 * the four changes `docs/refs/sheets/00-SHEET-REVIEW.md` requires: no cross
 * on anything (the heart instead), no baked word over the door, no symbol on
 * the bin, no digits on the thermometer.
 *
 * The front desk runs along the north wall where the camera looks straight
 * at it, with the nurse behind it, the heart over her head and the
 * sanitiser beside it. The waiting seats face the desk across the middle of
 * the front room, the part of the floor a player walks through, with the
 * wheelchair parked by them. The pharmacy is a counter against the west
 * wall, the glass medicine cabinets behind the pharmacist and the small
 * stock — pills, a thermometer, a first-aid case — on its top. The ward is
 * behind its own wall: three beds head-to-wall with a curtain screen
 * between each, a drip stand and a cabinet at each, and in front of them the
 * exam bay — the exam bed, its stool, the monitor cart, the supply trolley
 * with the syringe and the stethoscope on it, the scales and the bin.
 */
const PIECES: readonly Piece[] = [
  // --- The front desk, the nurse behind it, the mark over her head ---
  {
    id: MEND_DESK_ID,
    kind: 'reception-desk',
    room: 'mend-front',
    x: 4.4,
    z: 1.9,
    width: 3.2,
    depth: 0.9,
    height: 1.05,
    solid: true,
    // The raccoon's side of the desk, clear of it with room for a big coat of fur.
    interactAt: { x: 4.4, z: 3.55, facing: 180 },
  },
  {
    id: MEND_STAFF.nurse.objectId,
    kind: 'staff',
    room: 'mend-front',
    x: 4.0,
    z: 0.95,
    width: 0.62,
    depth: 0.5,
    height: 1.42,
    solid: true,
  },
  {
    id: 'mend-emblem-desk',
    kind: 'mend-emblem',
    room: 'mend-front',
    x: 4.4,
    z: 0.14,
    width: 0.9,
    depth: 0.08,
    height: 0.9,
    elevation: 1.62,
  },
  {
    id: 'mend-sanitiser',
    kind: 'sanitiser',
    room: 'mend-front',
    x: 6.5,
    z: 0.16,
    width: 0.22,
    depth: 0.14,
    height: 0.36,
    elevation: 1.05,
  },
  {
    id: 'mend-clock',
    kind: 'clock',
    room: 'mend-front',
    x: 8.6,
    z: 0.12,
    width: 0.4,
    depth: 0.05,
    height: 0.4,
    elevation: 1.9,
  },
  {
    id: 'mend-pinboard',
    kind: 'pinboard',
    room: 'mend-front',
    x: 1.7,
    z: 0.12,
    width: 1.0,
    depth: 0.04,
    height: 0.7,
    elevation: 1.3,
  },
  {
    id: 'mend-plant-desk',
    kind: 'plant',
    room: 'mend-front',
    x: 8.3,
    z: 0.7,
    width: 0.6,
    depth: 0.6,
    height: 1.1,
  },

  // --- Waiting: rows of joined seats facing the desk, a low table, the wheelchair ---
  {
    id: 'mend-bench-front',
    kind: 'waiting-bench',
    room: 'mend-front',
    x: 4.9,
    z: 5.3,
    width: 2.7,
    depth: 0.62,
    height: 0.84,
    rotation: 180,
    solid: true,

    restAt: benchSeats(4.9, 5.3, 2.7, 180),
  },
  {
    id: 'mend-bench-back',
    kind: 'waiting-bench',
    room: 'mend-front',
    x: 4.9,
    z: 7.0,
    width: 2.7,
    depth: 0.62,
    height: 0.84,
    rotation: 180,
    solid: true,

    restAt: benchSeats(4.9, 7.0, 2.7, 180),
  },
  {
    id: 'mend-bench-side',
    kind: 'waiting-bench',
    room: 'mend-front',
    x: 8.1,
    z: 6.2,
    width: 1.8,
    depth: 0.62,
    height: 0.84,
    rotation: 270,
    solid: true,

    restAt: benchSeats(8.1, 6.2, 1.8, 270),
  },
  {
    id: 'mend-table',
    kind: 'coffee-table',
    room: 'mend-front',
    x: 6.9,
    z: 8.8,
    width: 0.9,
    depth: 0.6,
    height: 0.42,
    solid: true,
  },
  {
    id: 'mend-magazines',
    kind: 'books',
    room: 'mend-front',
    x: 6.85,
    z: 8.8,
    width: 0.34,
    depth: 0.26,
    height: 0.12,
    elevation: 0.42,
  },
  {
    id: 'mend-wheelchair',
    kind: 'wheelchair',
    room: 'mend-front',
    x: 1.5,
    z: 4.4,
    width: 0.66,
    depth: 0.95,
    height: 0.92,
    rotation: 150,
    solid: true,

    // In the sling, feet on the rests, facing the way the chair does.
    restAt: [{ x: 1.53, z: 4.45, surfaceY: 0.48, facing: 150, pose: 'sit' }],
  },
  {
    id: 'mend-cooler',
    kind: 'water-cooler',
    room: 'mend-front',
    x: 8.4,
    z: 10.9,
    width: 0.46,
    depth: 0.46,
    height: 1.35,
    solid: true,
  },
  {
    id: 'mend-plant-door',
    kind: 'plant',
    room: 'mend-front',
    x: 2.6,
    z: 11.2,
    width: 0.7,
    depth: 0.7,
    height: 1.2,
  },
  {
    id: 'mend-bin-front',
    kind: 'pedal-bin',
    room: 'mend-front',
    x: 0.5,
    z: 11.3,
    width: 0.4,
    depth: 0.36,
    height: 0.55,
    solid: true,
  },

  // --- The pharmacy, against the west wall, with its stock on top ---
  {
    id: MEND_PHARMACY_ID,
    kind: 'pharmacy-counter',
    room: 'mend-front',
    x: 1.55,
    z: 8.0,
    width: 2.6,
    depth: 0.8,
    height: 1.0,
    rotation: 90,
    solid: true,
    // A pace east of the counter, looking west across it.
    interactAt: { x: 2.85, z: 8.0, facing: 270 },
  },
  {
    id: MEND_STAFF.pharmacist.objectId,
    kind: 'staff',
    room: 'mend-front',
    x: 0.82,
    z: 8.4,
    width: 0.6,
    depth: 0.48,
    height: 1.36,
    rotation: 90,
    solid: true,
  },
  {
    id: 'mend-cabinet-a',
    kind: 'medicine-cabinet',
    room: 'mend-front',
    x: 0.28,
    z: 7.3,
    width: 1.1,
    depth: 0.4,
    height: 1.8,
    rotation: 90,
    solid: true,
  },
  {
    id: 'mend-cabinet-b',
    kind: 'medicine-cabinet',
    room: 'mend-front',
    x: 0.28,
    z: 8.5,
    width: 1.1,
    depth: 0.4,
    height: 1.8,
    rotation: 90,
    solid: true,
  },
  {
    id: 'mend-first-aid',
    kind: 'first-aid-case',
    room: 'mend-front',
    x: 1.6,
    z: 7.1,
    width: 0.42,
    depth: 0.2,
    height: 0.3,
    rotation: 90,
    elevation: 1.0,
  },
  {
    id: 'mend-pills-a',
    kind: 'pill-bottle',
    room: 'mend-front',
    x: 1.55,
    z: 8.9,
    width: 0.1,
    depth: 0.1,
    height: 0.16,
    elevation: 1.0,
  },
  {
    id: 'mend-pills-b',
    kind: 'pill-bottle',
    room: 'mend-front',
    x: 1.7,
    z: 9.05,
    width: 0.09,
    depth: 0.09,
    height: 0.13,
    elevation: 1.0,
  },
  {
    id: 'mend-thermometer',
    kind: 'thermometer',
    room: 'mend-front',
    x: 1.6,
    z: 7.75,
    width: 0.22,
    depth: 0.06,
    height: 0.03,
    rotation: 30,
    elevation: 1.0,
  },

  // --- The ward: three beds, a curtain screen between each, a stand and a cabinet each ---
  {
    id: MEND_BED_ID,
    kind: 'hospital-bed',
    room: 'mend-ward',
    x: 10.5,
    z: 1.45,
    width: 1.0,
    depth: 2.1,
    height: 0.62,
    solid: true,

    // The foot of the bed, on the aisle side, looking at the pillow.
    interactAt: { x: 10.5, z: 3.1, facing: 180 },
    restAt: bedRest(10.5, 1.45, 2.1),
  },
  {
    id: 'mend-bed-2',
    kind: 'hospital-bed',
    room: 'mend-ward',
    x: 12.7,
    z: 1.45,
    width: 1.0,
    depth: 2.1,
    height: 0.62,
    solid: true,

    restAt: bedRest(12.7, 1.45, 2.1),
  },
  {
    id: 'mend-bed-3',
    kind: 'hospital-bed',
    room: 'mend-ward',
    x: 14.9,
    z: 1.45,
    width: 1.0,
    depth: 2.1,
    height: 0.62,
    solid: true,

    restAt: bedRest(14.9, 1.45, 2.1),
  },
  {
    id: 'mend-curtain-1',
    kind: 'ward-curtain',
    room: 'mend-ward',
    x: 11.6,
    z: 1.5,
    width: 2.2,
    depth: 0.4,
    height: 1.9,
    rotation: 90,
  },
  {
    id: 'mend-curtain-2',
    kind: 'ward-curtain',
    room: 'mend-ward',
    x: 13.8,
    z: 1.5,
    width: 2.2,
    depth: 0.4,
    height: 1.9,
    rotation: 90,
  },
  {
    id: 'mend-drip-1',
    kind: 'drip-stand',
    room: 'mend-ward',
    x: 9.65,
    z: 0.75,
    width: 0.4,
    depth: 0.4,
    height: 1.8,
  },
  {
    id: 'mend-drip-3',
    kind: 'drip-stand',
    room: 'mend-ward',
    x: 15.6,
    z: 2.6,
    width: 0.4,
    depth: 0.4,
    height: 1.8,
  },
  {
    id: 'mend-cabinet-1',
    kind: 'bed-cabinet',
    room: 'mend-ward',
    x: 11.25,
    z: 0.45,
    width: 0.42,
    depth: 0.42,
    height: 0.62,
    solid: true,
  },
  {
    id: 'mend-cabinet-2',
    kind: 'bed-cabinet',
    room: 'mend-ward',
    x: 13.45,
    z: 0.45,
    width: 0.42,
    depth: 0.42,
    height: 0.62,
    solid: true,
  },
  {
    id: 'mend-cabinet-3',
    kind: 'bed-cabinet',
    room: 'mend-ward',
    x: 15.65,
    z: 0.45,
    width: 0.42,
    depth: 0.42,
    height: 0.62,
    solid: true,
  },
  {
    id: 'mend-emblem-ward',
    kind: 'mend-emblem',
    room: 'mend-ward',
    x: 9.12,
    z: 7.8,
    width: 0.6,
    depth: 0.06,
    height: 0.6,
    elevation: 1.85,
    rotation: 90,
  },

  // --- The exam bay, in front of the beds ---
  {
    id: 'mend-exam-bed',
    kind: 'exam-bed',
    room: 'mend-ward',
    x: 13.4,
    z: 8.4,
    width: 1.9,
    depth: 0.8,
    height: 0.72,
    solid: true,

    // Sat on the edge, legs over the side, facing the doctor's stool.
    restAt: [{ x: 13.0, z: 8.55, surfaceY: 0.69, facing: 0, pose: 'sit' }],
  },
  {
    id: 'mend-exam-stool',
    kind: 'exam-stool',
    room: 'mend-ward',
    x: 12.0,
    z: 9.4,
    width: 0.46,
    depth: 0.46,
    height: 0.55,
  },
  {
    id: 'mend-monitor',
    kind: 'monitor-cart',
    room: 'mend-ward',
    x: 15.3,
    z: 7.6,
    width: 0.62,
    depth: 0.5,
    height: 1.45,
    rotation: 270,
    solid: true,
  },
  {
    id: 'mend-screen-exam',
    kind: 'ward-curtain',
    room: 'mend-ward',
    x: 13.4,
    z: 6.7,
    width: 2.4,
    depth: 0.4,
    height: 1.9,
  },
  {
    id: 'mend-trolley',
    kind: 'supply-trolley',
    room: 'mend-ward',
    x: 10.4,
    z: 4.6,
    width: 0.9,
    depth: 0.55,
    height: 0.92,
    solid: true,
  },
  {
    id: 'mend-syringe',
    kind: 'syringe',
    room: 'mend-ward',
    x: 10.2,
    z: 4.55,
    width: 0.2,
    depth: 0.04,
    height: 0.04,
    rotation: 20,
    elevation: 0.92,
  },
  {
    id: 'mend-stethoscope',
    kind: 'stethoscope',
    room: 'mend-ward',
    x: 10.6,
    z: 4.65,
    width: 0.26,
    depth: 0.22,
    height: 0.04,
    elevation: 0.92,
  },
  {
    id: 'mend-pills-c',
    kind: 'pill-bottle',
    room: 'mend-ward',
    x: 10.75,
    z: 4.45,
    width: 0.09,
    depth: 0.09,
    height: 0.13,
    elevation: 0.92,
  },
  {
    id: 'mend-scales',
    kind: 'weighing-scales',
    room: 'mend-ward',
    x: 9.8,
    z: 9.9,
    width: 0.5,
    depth: 0.5,
    height: 1.25,
    rotation: 90,
    solid: true,
  },
  {
    id: 'mend-bin-ward',
    kind: 'pedal-bin',
    room: 'mend-ward',
    x: 15.5,
    z: 4.4,
    width: 0.4,
    depth: 0.36,
    height: 0.55,
    solid: true,
  },
  {
    id: 'mend-plant-ward',
    kind: 'plant',
    room: 'mend-ward',
    x: 15.4,
    z: 11.2,
    width: 0.7,
    depth: 0.7,
    height: 1.2,
  },
  // --- The small things a ward is never without ---
  {
    id: 'mend-sharps-wall',
    kind: 'sharps-bin',
    room: 'mend-ward',
    x: 9.16,
    z: 5.95,
    width: 0.26,
    depth: 0.16,
    height: 0.3,
    rotation: 90,
    elevation: 0.95,
  },
  {
    id: 'mend-sharps-trolley',
    kind: 'sharps-bin',
    room: 'mend-ward',
    x: 10.05,
    z: 4.72,
    width: 0.18,
    depth: 0.14,
    height: 0.22,
    elevation: 0.92,
  },
  {
    id: 'mend-gloves-wall',
    kind: 'glove-box',
    room: 'mend-ward',
    x: 9.14,
    z: 5.4,
    width: 0.26,
    depth: 0.12,
    height: 0.14,
    rotation: 90,
    elevation: 1.25,
  },
  {
    id: 'mend-gloves-cabinet',
    kind: 'glove-box',
    room: 'mend-ward',
    x: 13.45,
    z: 0.45,
    width: 0.24,
    depth: 0.12,
    height: 0.12,
    elevation: 0.62,
  },
  {
    id: 'mend-gloves-desk',
    kind: 'glove-box',
    room: 'mend-front',
    x: 3.1,
    z: 1.75,
    width: 0.24,
    depth: 0.12,
    height: 0.12,
    elevation: 1.05,
  },
  ...[10.5, 12.7, 14.9].map((x, i) => ({
    id: `mend-clipboard-${i + 1}`,
    kind: 'clipboard' as const,
    room: 'mend-ward' as const,
    x,
    z: 2.52,
    width: 0.24,
    depth: 0.03,
    height: 0.32,
    elevation: 0.5,
  })),
  {
    id: 'mend-clipboard-trolley',
    kind: 'clipboard',
    room: 'mend-ward',
    x: 10.7,
    z: 4.7,
    width: 0.22,
    depth: 0.03,
    height: 0.3,
    rotation: 180,
    elevation: 0.92,
  },
  {
    id: 'mend-poster-wash',
    kind: 'health-poster',
    room: 'mend-front',
    x: 2.95,
    z: 0.12,
    width: 0.62,
    depth: 0.03,
    height: 0.84,
    elevation: 1.15,
  },
  {
    id: 'mend-poster-rest',
    kind: 'health-poster',
    room: 'mend-front',
    x: 0.12,
    z: 3.0,
    width: 0.62,
    depth: 0.03,
    height: 0.84,
    rotation: 90,
    elevation: 1.15,
  },
  {
    id: 'mend-poster-ward',
    kind: 'health-poster',
    room: 'mend-ward',
    x: 9.12,
    z: 9.2,
    width: 0.5,
    depth: 0.03,
    height: 0.7,
    elevation: 1.3,
    rotation: 90,
  },
  {
    id: 'mend-vending',
    kind: 'vending-machine',
    room: 'mend-front',
    x: 8.45,
    z: 9.6,
    width: 0.9,
    depth: 0.8,
    height: 1.8,
    rotation: 270,
    solid: true,
  },
  {
    id: 'mend-sanitiser-ward',
    kind: 'sanitiser',
    room: 'mend-ward',
    x: 9.4,
    z: 0.14,
    width: 0.22,
    depth: 0.14,
    height: 0.36,
    elevation: 1.05,
  },
  {
    id: 'mend-gel-door',
    kind: 'gel-stand',
    room: 'mend-front',
    x: 3.4,
    z: 11.2,
    width: 0.3,
    depth: 0.3,
    height: 1.1,
  },
  {
    id: 'mend-clock-ward',
    kind: 'clock',
    room: 'mend-ward',
    x: 11.6,
    z: 0.12,
    width: 0.36,
    depth: 0.05,
    height: 0.36,
    elevation: 2.2,
  },
  // --- Order in the waiting room: a ticket, a lane, a board, the way to go ---
  {
    id: 'mend-ticket-machine',
    kind: 'ticket-machine',
    room: 'mend-front',
    x: 6.5,
    z: 4.45,
    width: 0.46,
    depth: 0.4,
    height: 1.25,
    solid: true,
  },
  ...[3.55, 5.25].map((x, i) => ({
    id: `mend-queue-lane-${i + 1}`,
    kind: 'queue-belt' as const,
    room: 'mend-front' as const,
    x,
    z: 3.85,
    width: 1.2,
    depth: 0.1,
    height: 0.86,
    rotation: 90,
  })),
  {
    id: 'mend-queue-board',
    kind: 'queue-display',
    room: 'mend-front',
    x: 5.65,
    z: 0.12,
    width: 0.72,
    depth: 0.06,
    height: 0.34,
    elevation: 1.62,
  },
  {
    /* At the gap in the half-wall, pointing through it to the beds. */
    id: 'mend-sign-ward',
    kind: 'wayfinding-sign',
    room: 'mend-front',
    x: 8.55,
    z: 7.75,
    width: 0.62,
    depth: 0.08,
    height: 1.75,
  },
  {
    /* In front of the pharmacy, pointing west at the counter. */
    id: 'mend-sign-pharmacy',
    kind: 'wayfinding-sign',
    room: 'mend-front',
    x: 3.05,
    z: 9.6,
    width: 0.62,
    depth: 0.08,
    height: 1.75,
    rotation: 180,
  },
  {
    /* By the door, for somebody leaving the ward: the way out is south. */
    id: 'mend-sign-exit',
    kind: 'wayfinding-sign',
    room: 'mend-ward',
    x: 10.2,
    z: 10.9,
    width: 0.62,
    depth: 0.08,
    height: 1.75,
    rotation: 180,
  },
  // --- The interior kit: windows over the beds, TVs that are on, light, cool air ---
  {
    id: 'mend-window-1',
    kind: 'glazing',
    room: 'mend-ward',
    x: 10.5,
    z: 0,
    width: 0.9,
    depth: 0.2,
    height: INTERIOR_KIT.glazing.head - WARD_SILL,
    elevation: WARD_SILL,
  },
  {
    id: 'mend-window-2',
    kind: 'glazing',
    room: 'mend-ward',
    x: 12.7,
    z: 0,
    width: 0.9,
    depth: 0.2,
    height: INTERIOR_KIT.glazing.head - WARD_SILL,
    elevation: WARD_SILL,
  },
  {
    id: 'mend-window-3',
    kind: 'glazing',
    room: 'mend-ward',
    x: 14.9,
    z: 0,
    width: 0.9,
    depth: 0.2,
    height: INTERIOR_KIT.glazing.head - WARD_SILL,
    elevation: WARD_SILL,
  },
  {
    id: 'mend-tv-1',
    kind: 'tv',
    room: 'mend-ward',
    x: 11.25,
    z: 0.16,
    width: 0.5,
    depth: 0.05,
    height: 0.36,
    elevation: 1.42,
    powered: true,
  },
  {
    id: 'mend-tv-2',
    kind: 'tv',
    room: 'mend-ward',
    x: 13.45,
    z: 0.16,
    width: 0.5,
    depth: 0.05,
    height: 0.36,
    elevation: 1.42,
    powered: true,
  },
  {
    id: 'mend-tv-3',
    kind: 'tv',
    room: 'mend-ward',
    x: 15.62,
    z: 0.16,
    width: 0.5,
    depth: 0.05,
    height: 0.36,
    elevation: 1.42,
    powered: true,
  },
  {
    id: 'mend-tv-waiting',
    kind: 'tv',
    room: 'mend-front',
    x: 7.25,
    z: 0.16,
    width: 1.1,
    depth: 0.06,
    height: 0.66,
    elevation: 1.5,
    powered: true,
  },
  {
    id: 'mend-light-1',
    kind: 'ceiling-light',
    room: 'mend-ward',
    x: 10.5,
    z: 1.5,
    width: 0.4,
    depth: 0.4,
    height: INTERIOR_KIT.ceilingLight.drop,
    elevation: INTERIOR_KIT.ceiling - INTERIOR_KIT.ceilingLight.drop,
  },
  {
    id: 'mend-light-2',
    kind: 'ceiling-light',
    room: 'mend-ward',
    x: 12.7,
    z: 1.5,
    width: 0.4,
    depth: 0.4,
    height: INTERIOR_KIT.ceilingLight.drop,
    elevation: INTERIOR_KIT.ceiling - INTERIOR_KIT.ceilingLight.drop,
  },
  {
    id: 'mend-light-3',
    kind: 'ceiling-light',
    room: 'mend-ward',
    x: 14.9,
    z: 1.5,
    width: 0.4,
    depth: 0.4,
    height: INTERIOR_KIT.ceilingLight.drop,
    elevation: INTERIOR_KIT.ceiling - INTERIOR_KIT.ceilingLight.drop,
  },
  {
    id: 'mend-light-4',
    kind: 'ceiling-light',
    room: 'mend-ward',
    x: 12.5,
    z: 5.2,
    width: 0.4,
    depth: 0.4,
    height: INTERIOR_KIT.ceilingLight.drop,
    elevation: INTERIOR_KIT.ceiling - INTERIOR_KIT.ceilingLight.drop,
  },
  {
    id: 'mend-light-5',
    kind: 'ceiling-light',
    room: 'mend-ward',
    x: 12.5,
    z: 9.8,
    width: 0.4,
    depth: 0.4,
    height: INTERIOR_KIT.ceilingLight.drop,
    elevation: INTERIOR_KIT.ceiling - INTERIOR_KIT.ceilingLight.drop,
  },
  {
    id: 'mend-light-6',
    kind: 'ceiling-light',
    room: 'mend-front',
    x: 2.6,
    z: 3.2,
    width: 0.4,
    depth: 0.4,
    height: INTERIOR_KIT.ceilingLight.drop,
    elevation: INTERIOR_KIT.ceiling - INTERIOR_KIT.ceilingLight.drop,
  },
  {
    id: 'mend-light-7',
    kind: 'ceiling-light',
    room: 'mend-front',
    x: 6.4,
    z: 3.2,
    width: 0.4,
    depth: 0.4,
    height: INTERIOR_KIT.ceilingLight.drop,
    elevation: INTERIOR_KIT.ceiling - INTERIOR_KIT.ceilingLight.drop,
  },
  {
    id: 'mend-light-8',
    kind: 'ceiling-light',
    room: 'mend-front',
    x: 2.6,
    z: 9.4,
    width: 0.4,
    depth: 0.4,
    height: INTERIOR_KIT.ceilingLight.drop,
    elevation: INTERIOR_KIT.ceiling - INTERIOR_KIT.ceilingLight.drop,
  },
  {
    id: 'mend-light-9',
    kind: 'ceiling-light',
    room: 'mend-front',
    x: 6.4,
    z: 9.4,
    width: 0.4,
    depth: 0.4,
    height: INTERIOR_KIT.ceilingLight.drop,
    elevation: INTERIOR_KIT.ceiling - INTERIOR_KIT.ceilingLight.drop,
  },
  {
    id: 'mend-aircon-ward',
    kind: 'air-con',
    room: 'mend-ward',
    x: 9.2,
    z: 10.4,
    width: 0.95,
    depth: 0.22,
    height: 0.3,
    rotation: 90,
    elevation: INTERIOR_KIT.ceiling - INTERIOR_KIT.airCon.belowCeiling - 0.3,
    powered: true,
  },
  {
    id: 'mend-aircon-front',
    kind: 'air-con',
    room: 'mend-front',
    x: 0.21,
    z: 5.2,
    width: 0.95,
    depth: 0.22,
    height: 0.3,
    rotation: 90,
    elevation: INTERIOR_KIT.ceiling - INTERIOR_KIT.airCon.belowCeiling - 0.3,
    powered: true,
  },
];

/**
 * The way back out. A door in the south wall, with somewhere to stand to use
 * it — the portal data hangs on this object by id, and the building tests
 * fail the build if it ever loses its interaction point.
 */
const DOOR: InteriorObjectDef = {
  id: MEND_DOOR_ID,
  kind: 'door',
  room: 'mend-front',
  x: DOOR_AT,
  z: DEPTH - 0.16,
  width: 0.12,
  depth: 1.75,
  height: 2.1,
  rotation: 90,
  solid: false,
  interactAt: { x: DOOR_AT, z: DEPTH - 1.3, facing: 0 },
};

const OBJECTS: readonly InteriorObjectDef[] = [
  ...PIECES.map((piece) => ({
    id: piece.id,
    kind: piece.kind,
    room: piece.room,
    x: piece.x,
    z: piece.z,
    width: piece.width,
    depth: piece.depth,
    height: piece.height,
    rotation: piece.rotation ?? 0,
    ...(piece.elevation === undefined ? {} : { elevation: piece.elevation }),
    solid: piece.solid ?? false,
    ...(piece.interactAt === undefined ? {} : { interactAt: piece.interactAt }),
    ...(piece.restAt === undefined ? {} : { restAt: piece.restAt }),
    ...(piece.powered === undefined ? {} : { powered: piece.powered }),
  })),
  /* Onto the street, in the wall he came in by. */
  ...frontWindows('mend', 'mend-front', { z: DEPTH }, [1.7, 7.0]),
  ...frontWindows('mend', 'mend-ward', { z: DEPTH }, [12.8]),
  DOOR,
];

/**
 * The Mend's walls: wipe-clean sheet to a bumper rail at trolley height, a
 * plain painted wall above, and the scrubs-teal stripe a patient follows to
 * the ward. No panel grooves: nothing a hospital wall has to be scrubbed out of.
 */
export const MEND_WALL_FINISH = {
  lower: MEND_COLOURS.wallLower,
  upper: MEND_COLOURS.wallUpper,
  trim: MEND_COLOURS.wallTrim,
  dado: 1.0,
  grooves: false,
  bumper: { at: 0.86, colour: MEND_COLOURS.scrubsDeep },
  stripe: { at: 1.42, height: 0.07, colour: MEND_COLOURS.scrubs },
} as const satisfies WallFinish;

/** The Mend, assembled. Data, like every other interior in the game. */
export const THE_MEND: InteriorDef = {
  id: 'the-mend',
  name: 'The Mend',
  finish: MEND_WALL_FINISH,
  /** The interior kit's clinic: pale walls, timber-look panel, seamless vinyl. */
  style: 'clinical',
  width: WIDTH,
  depth: DEPTH,
  cellSize: 0.25,
  rooms: ROOMS,
  walls: WALLS,
  objects: cutToSize(OBJECTS),
  /* Just inside the door, looking into the room. */
  spawnPoints: [{ x: DOOR_AT, z: DEPTH - 1.6 }],
};

/** Where a raccoon who went down wakes up: standing beside the first bed. */
export const MEND_WAKE_SPOT = { x: 10.5, z: 3.1, facing: 0 } as const;

/**
 * Everyone in the Mend, for `world/people/`. Pip, the ward nurse, is the one
 * who comes for a player whose name is called and walks them to bed one
 * (IDEAS.md R-23).
 */
export const MEND_CROWD: PlaceCrowdDef = {
  interior: THE_MEND,
  posted: [],
  walkers: Object.values(MEND_ROUNDS),
  visitors: MEND_VISITORS,
  escort: {
    walkerId: 'pip',
    pace: 1.05,
    waitBeyond: 2.2,
    routes: {
      /*
       * Between the side bench and the vending machine, round the end of the
       * half-wall, down the aisle, to the side of bed one.
       */
      bed: [
        { x: 7.6, z: 8.1 },
        { x: 9.8, z: 8.0 },
        { x: 11.3, z: 5.8 },
        { x: 11.3, z: 3.5 },
      ],
    },
  },
};
