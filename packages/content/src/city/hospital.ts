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
 * - **Apartment reference 04**, the target: green to a pale rail, pale
 *   floor, chunky low-poly masses, flat matte colour, soft even daylight. A
 *   ward in another material language would read as another game the moment
 *   the door shut behind the player.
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

import { coins } from '../money.js';
import { PALETTE, PROPS } from '../palette.js';
import type { NeedKey } from '../needs.js';
import type { InteriorDef, InteriorObjectDef, WallDef } from '../apartment/types.js';
import type { KeeperLook } from './keepers.js';
import { LIFE } from '../life/tuning.js';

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
 * - **Seen now is 140**: about half a day's work, for a bed in a quarter of
 *   an hour. **Waiting your turn is free** and costs one to two and a half
 *   sim hours on a plastic bench instead — time or coins, the player picks.
 * - **A treatment is an hour** in a bed and puts back about two fifths of a
 *   Health bar: a run-down raccoon walks out fine, a fine one is sent home.
 * - **Collapsing bills 560**, which is `LIFE.price.carried` — the same
 *   figure as being carried into the Mend during an illness, because it is
 *   the same thing happening. A bill bigger than the purse is split the way
 *   the illness bill is: the flat finds the rest and it is shown, never
 *   forgiven quietly.
 */
export const MEND = {
  tiers: [
    {
      id: 'seen-now',
      label: 'Seen now',
      line: 'Pay at the desk and a bed is yours shortly.',
      priceMinor: coins(140),
      waitMinutes: { min: 10, max: 20 },
    },
    {
      id: 'wait-your-turn',
      label: 'Wait your turn',
      line: 'Free. Take a seat. Bring a book. Bring two.',
      priceMinor: 0,
      waitMinutes: { min: 60, max: 150 },
    },
  ] as const satisfies readonly CareTierDef[],

  treatment: {
    /** Sim minutes in a bed once you are seen. */
    minutes: 60,
    /** What a bed, a drip and a wash put back, per sim hour of treatment. */
    gainPerHour: { energy: 36, hygiene: 30, sanity: 8 } as Partial<Record<NeedKey, number>>,
    /**
     * At or above this Health the desk sends you home: nothing to treat.
     * Health is the HUD's own meter, the average of energy and hygiene.
     */
    wellAbove: 80,
  },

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
  treating: 'In a bed, wired up, getting better.',
  done: 'All done. You may go home now.',
  leaveWarn: 'Leave now and you lose your place.',
  refusal: {
    'unknown-tier': 'That is not a way to be seen here.',
    'already-in': 'You are already on the list. Sit down.',
    'well-enough': 'Nothing wrong with you. Go home, annoy somebody else.',
    short: 'Not enough coins for that. The bench is free.',
    'unknown-medicine': 'Never heard of it. Try the shelf.',
    'taken-today': 'You had one today. Come back tomorrow.',
    shut: 'Pharmacy is shut. The desk is open all night.',
  },
  bill: {
    title: 'The bill',
    treatment: 'Treatment at the Mend',
    medicine: 'From the pharmacy',
    collapse: 'Carried in to the Mend',
    paid: 'Paid from your purse',
    covered: 'Covered by the flat',
    free: 'Nothing to pay. The bench was free.',
    woke: 'You went down. You came round in a bed here.',
  },
} as const;

export type MendRefusalId = keyof typeof MEND_COPY.refusal;

/**
 * The sound lane's hook. The ward's own room tone is theirs to make; this is
 * the key it should answer to, and the place it plays in.
 */
export const MEND_AMBIENCE = { key: 'mend-ward', place: 'the-mend' } as const;

/* ---------------------------------------------------------------- interior */

/** The plan, in metres. */
const WIDTH = 16;
const DEPTH = 12;
/** Where the wall between the front room and the ward stands. */
const DIVIDE_X = 9;
/** The ward's doorway in that wall, its centre measured from the north end. */
const WARD_DOOR_AT = 9.4;
/** Where the door is in the south wall, measured from its west end. */
const DOOR_AT = 4.6;

/**
 * North and west are full height so the fixed south-east camera sees them
 * behind the room; south and east are low and get cut to a lip, exactly as
 * the flat, the grocer and the venue on the square do. The door is in the
 * low south wall, where the camera can see a raccoon arrive through it.
 */
const WALLS: readonly WallDef[] = [
  { id: 'mend-north', from: [0, 0], to: [WIDTH, 0], kind: 'exterior', thickness: 0.2 },
  { id: 'mend-west', from: [0, 0], to: [0, DEPTH], kind: 'exterior', thickness: 0.2 },
  {
    id: 'mend-south',
    from: [0, DEPTH],
    to: [WIDTH, DEPTH],
    kind: 'low',
    thickness: 0.2,
    openings: [{ at: DOOR_AT, width: 1.8 }],
  },
  { id: 'mend-east', from: [WIDTH, 0], to: [WIDTH, DEPTH], kind: 'low', thickness: 0.2 },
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
    kind: 'exterior',
    thickness: 0.18,
    openings: [{ at: WARD_DOOR_AT, width: 1.6 }],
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
    x: 7.4,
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
    x: 12.7,
    z: 0.14,
    width: 0.6,
    depth: 0.06,
    height: 0.6,
    elevation: 1.85,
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
  })),
  DOOR,
];

/** The Mend, assembled. Data, like every other interior in the game. */
export const THE_MEND: InteriorDef = {
  id: 'the-mend',
  name: 'The Mend',
  width: WIDTH,
  depth: DEPTH,
  cellSize: 0.25,
  rooms: ROOMS,
  walls: WALLS,
  objects: OBJECTS,
  /* Just inside the door, looking into the room. */
  spawnPoints: [{ x: DOOR_AT, z: DEPTH - 1.6 }],
};

/** Where a raccoon who went down wakes up: standing beside the first bed. */
export const MEND_WAKE_SPOT = { x: 10.5, z: 3.1, facing: 0 } as const;
