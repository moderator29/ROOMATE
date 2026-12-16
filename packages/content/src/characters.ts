/**
 * The cast: the raccoons a player can be, and the ones they meet.
 *
 * Names are role names until the founder supplies real ones; they live here so
 * that renaming the cast is a one-file change. Every visual field is taken
 * from an image he approved — the T-poses in docs/refs/characters/ and
 * docs/refs/characters/roster/, and the fifteen crops `pnpm roster:crop` cuts
 * out of his three roster sheets. Nothing here is invented: `furColour` is the
 * median of the tail, which is the one patch of fur no outfit ever covers, and
 * `accentColour` is the lit part of the garment that names the character.
 */

import type { Footwear } from './footwear.js';
import { CHARACTER_SIZE } from './size.js';

export type CharacterId =
  // The flat, modelled and playable today.
  | 'boss'
  | 'billpayer'
  | 'freeloader'
  // The fourth flatmate, ruled in on 14 December (`docs/design/COMEDY.md` §2).
  | 'bosslady'
  // The flatmates he drew on sheet 3: people you can be, once modelled.
  | 'cryptodegen'
  | 'nightowl'
  | 'gymbro'
  // The working city: people you meet behind a counter or at a door.
  | 'landlord'
  | 'rider'
  | 'shopkeeper'
  | 'cook'
  | 'server'
  | 'caretaker'
  | 'meterreader'
  | 'nurse'
  // The city he drew on sheet 2: people you pass, and may one day be.
  | 'student'
  | 'influencer'
  | 'musician'
  | 'techbro'
  | 'banker';

/**
 * How a raccoon is built.
 *
 * Both numbers multiply the model contract's 1.1 m raccoon: `height` scales
 * it up and down, `girth` scales width and depth. The scene applies them as
 * `scale.set(girth, height, girth)` on the character's wrapper, so a value of
 * 1 is the raccoon exactly as it was generated.
 *
 * Tuning, not magic numbers: the range is deliberately narrow so that no
 * raccoon reads as a different species, however a player sets the sliders.
 */
export interface CharacterBuild {
  readonly height: number;
  readonly girth: number;
  /**
   * A young person: `height` is then read against `CHARACTER_SIZE.young`
   * rather than the adult range, and the rig gives the body a child's
   * proportions (`CHARACTER_SIZE.youngBones`). Absent means an adult.
   */
  readonly young?: boolean | undefined;
}

/** What a player may set a build to, and the step a slider moves in. */
export const BUILD_RANGE = {
  height: { min: CHARACTER_SIZE.adult.min, max: CHARACTER_SIZE.adult.max, step: 0.01 },
  girth: { min: 0.88, max: 1.16, step: 0.01 },
} as const;

/** The build a character is drawn with before a player edits it. */
export const DEFAULT_BUILD: CharacterBuild = { height: 1, girth: 1 };

/** Keeps a stored or hand-edited build inside the range above. */
export function clampBuild(build: CharacterBuild): CharacterBuild {
  const clamp = (value: number, min: number, max: number): number =>
    Math.min(max, Math.max(min, value));
  const girth = clamp(build.girth, BUILD_RANGE.girth.min, BUILD_RANGE.girth.max);
  if (build.young === true) {
    const { min, max } = CHARACTER_SIZE.young;
    return { height: clamp(build.height, min, max), girth, young: true };
  }
  return { height: clamp(build.height, BUILD_RANGE.height.min, BUILD_RANGE.height.max), girth };
}

export interface CharacterDef {
  readonly id: CharacterId;
  /** Shown in the picker and on nameplates. */
  readonly name: string;
  /** One short line for the picker card. Twelve words or fewer. */
  readonly tagline: string;
  /**
   * Path under apps/client/public, or null while the model is not yet made.
   * A raccoon with no model of their own is drawn on `STAND_IN_MODEL`.
   */
  readonly model: string | null;
  /** The body's tint, sampled from the approved image, for cards and markers. */
  readonly furColour: string;
  /** Accent used on the picker card, sampled from the character's outfit. */
  readonly accentColour: string;
  /**
   * Whether a player may choose to *be* this raccoon, rather than meet them.
   * A keeper, a nurse or a meter reader is somebody you talk to, not somebody
   * you are. A character only reaches the picker once `model` is set too, so
   * flagging one playable before its GLB exists is safe and says the intent.
   */
  readonly playable: boolean;
  /** The character's own height and build, before the player edits them. */
  readonly build: CharacterBuild;
  /**
   * Whether the approved art already has glasses or shades on his face.
   * Worn eyewear cannot sit over eyewear that is part of the mesh — it ends
   * up on his forehead — so the creator never offers it to him.
   */
  readonly ownEyewear: boolean;
  /**
   * What the approved art has on his feet, checked by eye against the
   * rendered body portraits (`apps/client/public/assets/portraits/<id>-body.png`).
   * What is worn over it wins; this is what shows when nothing is.
   */
  readonly ownFootwear: Footwear;
}

/**
 * The body a raccoon with no model of their own wears until one is made.
 * Never a capsule: a stand-in on screen is still one of our raccoons
 * (FL-01, 15 December).
 */
export const STAND_IN_MODEL = '/assets/raccoon/billpayer.glb';

/** The soft shadow on the floor while a raccoon's model loads (`ArrivingShadow`). */
export const CHARACTER_ARRIVING = {
  /** Metres: about the width of a standing raccoon's feet and tail. */
  radius: 0.42,
  opacity: 0.3,
} as const;

/**
 * The soft dark under a staged raccoon's feet (`DirectedStage`). At 3am no
 * lamp in the flat casts a shadow, and without one a raccoon planted on the
 * floor read as hanging in the air in the founder's stills (16 December).
 */
export const STAGE_CONTACT_SHADOW = {
  /** Metres: a little wider than his stance, so the feet sit inside it. */
  radius: 0.34,
  /* Summed over the stacked discs at the centre: the night floor is dark wood. */
  opacity: 1.2,
} as const;

/**
 * Roommates who come home a little after the player does.
 *
 * The Boss Lady is out organising when a new player first walks in. Her
 * model is not asked for until the flat is up, the player's own raccoon has
 * loaded and the page has gone quiet; then her soft shadow is on the floor
 * where her day has put her and she fades up onto it, the same arrival every
 * raccoon on a slow phone gets (`ArrivingShadow`). It keeps her file off the
 * first screen (the 8 MB first-load budget, CLAUDE.md section 9) without a
 * capsule or a lower-detail body ever standing in for her.
 */
export const LATE_HOME: {
  readonly ids: readonly CharacterId[];
  /** Seconds after the flat is up and idle before her model is asked for. */
  readonly afterSeconds: number;
} = {
  ids: ['bosslady'],
  afterSeconds: 12,
};

export const CHARACTERS: readonly CharacterDef[] = [
  {
    id: 'boss',
    name: 'The Boss',
    tagline: 'Runs the flat. Pays for none of it.',
    model: '/assets/raccoon/boss.glb',
    furColour: '#6b4330',
    accentColour: '#d9a227',
    playable: true,
    // The Boss carries himself bigger than everyone else in the flat.
    build: { height: 1.05, girth: 1.08 },
    ownEyewear: true,
    ownFootwear: 'none',
  },
  {
    id: 'billpayer',
    name: 'The Bill-Payer',
    tagline: 'Keeps the lights on. Keeps the receipts.',
    model: '/assets/raccoon/billpayer.glb',
    furColour: '#8c8189',
    accentColour: '#2f3a56',
    playable: true,
    // Lean and upright: the one who stands straight at the rent meeting.
    build: { height: 1.04, girth: 0.93 },
    /*
     * He wears black frames in his own art — see his portrait. This said
     * false, so every pair of glasses the shop sold him was drawn on his
     * brow above the ones he already had.
     */
    ownEyewear: true,
    ownFootwear: 'shoes',
  },
  {
    id: 'freeloader',
    name: 'The Freeloader',
    tagline: 'Eats your food. Calls it sharing.',
    model: '/assets/raccoon/freeloader.glb',
    furColour: '#8a5a37',
    accentColour: '#f0a92b',
    playable: true,
    // Shorter and heavier, which is what living off other people's food does.
    build: { height: 0.94, girth: 1.1 },
    ownEyewear: true,
    ownFootwear: 'sandals',
  },
  {
    /*
     * The Boss Lady moves into Flat 3B and the Boss stays: two self-appointed
     * heads of one flat (DECISIONS, 14 December). No sheet is approved yet,
     * so there is no model of her own: World dresses her from our raccoon
     * body with the wardrobe (glasses on a chain, cardigan, clipboard,
     * whistle) until the founder approves one. Not playable until then.
     */
    id: 'bosslady',
    name: 'The Boss Lady',
    tagline: 'Runs the whole flat. Nobody appointed her.',
    model: '/assets/raccoon/bosslady.glb',
    furColour: '#7f6a62',
    accentColour: '#6b3f8f',
    playable: false,
    build: { height: 1.02, girth: 1 },
    /* Her reading glasses on a chain are part of her: nothing worn goes over them. */
    ownEyewear: true,
    ownFootwear: 'none',
  },
  {
    id: 'landlord',
    name: 'The Landlord',
    tagline: 'Knocks on rent day. Never on any other.',
    model: '/assets/raccoon/landlord.glb',
    furColour: '#7d7a78',
    accentColour: '#8d3b34',
    playable: false,
    build: { height: 1.02, girth: 1.02 },
    /* Gold aviators, in his own art. Same correction as the Bill-Payer. */
    ownEyewear: true,
    ownFootwear: 'shoes',
  },
  {
    id: 'cryptodegen',
    name: 'The Crypto Degen',
    tagline: 'Up all night. Down every morning.',
    model: '/assets/raccoon/cryptodegen.glb',
    furColour: '#584342',
    accentColour: '#4ba14c',
    playable: true,
    // Wiry and restless: a tracksuit with nobody much inside it.
    build: { height: 0.99, girth: 0.97 },
    ownEyewear: true,
    ownFootwear: 'sandals',
  },
  {
    id: 'nightowl',
    name: 'The Night Owl',
    tagline: 'Awake at four. Useless at ten.',
    model: '/assets/raccoon/nightowl.glb',
    furColour: '#997e81',
    accentColour: '#363252',
    playable: true,
    // Short and soft, folded into a hoodie two sizes too big.
    build: { height: 0.94, girth: 1.03 },
    ownEyewear: true,
    ownFootwear: 'slippers',
  },
  {
    id: 'gymbro',
    name: 'The Gym Bro',
    tagline: 'Lifts the sofa. Never the dishes.',
    model: '/assets/raccoon/gymbro.glb',
    furColour: '#8e4326',
    accentColour: '#db5c41',
    playable: true,
    // The broadest shoulders in the building, and he knows it.
    build: { height: 1.04, girth: 1.16 },
    ownEyewear: true,
    ownFootwear: 'shoes',
  },
  {
    id: 'rider',
    name: 'The Delivery Rider',
    tagline: 'Always two minutes away. Always.',
    model: '/assets/raccoon/rider.glb',
    furColour: '#bf5523',
    accentColour: '#50b844',
    playable: true,
    // Light and quick, built for a saddle and a stairwell.
    build: { height: 0.96, girth: 0.95 },
    ownEyewear: false,
    ownFootwear: 'shoes',
  },
  {
    id: 'shopkeeper',
    name: 'The Shopkeeper',
    tagline: 'Knows your order. Knows your tab.',
    model: '/assets/raccoon/shopkeeper.glb',
    furColour: '#6e5a65',
    accentColour: '#eec8a4',
    playable: true,
    // Round and planted, the shape of forty years behind a counter.
    build: { height: 0.95, girth: 1.12 },
    ownEyewear: true,
    ownFootwear: 'none',
  },
  {
    id: 'cook',
    name: 'The Cook',
    tagline: 'Feeds the street. Tastes everything first.',
    model: '/assets/raccoon/cook.glb',
    furColour: '#825137',
    accentColour: '#fd8116',
    playable: true,
    build: { height: 0.98, girth: 1.08 },
    ownEyewear: true,
    ownFootwear: 'none',
  },
  {
    id: 'server',
    name: 'The Server',
    tagline: 'Remembers every face. Forgets no bill.',
    model: '/assets/raccoon/server.glb',
    furColour: '#8e7a7d',
    accentColour: '#e48819',
    playable: true,
    // Neat and narrow, the better to slip between tables.
    build: { height: 1.0, girth: 0.93 },
    ownEyewear: true,
    ownFootwear: 'none',
  },
  {
    id: 'caretaker',
    name: 'The Caretaker',
    tagline: 'Fixes the lift. Eventually.',
    model: '/assets/raccoon/caretaker.glb',
    furColour: '#89451f',
    accentColour: '#7b4871',
    playable: true,
    build: { height: 0.99, girth: 1.04 },
    ownEyewear: true,
    ownFootwear: 'none',
  },
  {
    id: 'meterreader',
    name: 'The Meter Man',
    tagline: 'Comes for the numbers. Stays for the gossip.',
    model: '/assets/raccoon/meterreader.glb',
    furColour: '#8f6765',
    accentColour: '#3d4fa8',
    playable: true,
    build: { height: 0.98, girth: 1.05 },
    ownEyewear: false,
    ownFootwear: 'shoes',
  },
  {
    id: 'nurse',
    name: 'The Night Nurse',
    tagline: 'Off a double shift. Still kinder than you.',
    model: '/assets/raccoon/nurse.glb',
    furColour: '#b0826a',
    accentColour: '#549397',
    playable: true,
    // Slight and upright, awake on nothing but tea.
    build: { height: 1.0, girth: 0.94 },
    ownEyewear: true,
    ownFootwear: 'shoes',
  },
  {
    id: 'student',
    name: 'The Student',
    tagline: 'Owes three essays and half the rent.',
    model: '/assets/raccoon/student.glb',
    furColour: '#8b6c6c',
    accentColour: '#29463d',
    playable: true,
    // The slightest frame in the cast.
    build: { height: 0.92, girth: 0.89 },
    ownEyewear: true,
    ownFootwear: 'shoes',
  },
  {
    id: 'influencer',
    name: 'The Influencer',
    tagline: 'Films the flat. Cleans none of it.',
    model: '/assets/raccoon/influencer.glb',
    furColour: '#cc9c82',
    accentColour: '#fd85b7',
    playable: true,
    build: { height: 0.91, girth: 0.95 },
    ownEyewear: true,
    ownFootwear: 'shoes',
  },
  {
    id: 'musician',
    name: 'The Musician',
    tagline: 'Practises at midnight. Apologises at noon.',
    model: '/assets/raccoon/musician.glb',
    furColour: '#875740',
    accentColour: '#f44e4f',
    playable: true,
    build: { height: 1.0, girth: 0.99 },
    ownEyewear: true,
    ownFootwear: 'shoes',
  },
  {
    id: 'techbro',
    name: 'The Tech Bro',
    tagline: 'Has an app for the bins. It does not work.',
    model: '/assets/raccoon/techbro.glb',
    furColour: '#9e807e',
    accentColour: '#ae9593',
    playable: true,
    build: { height: 1.0, girth: 1.02 },
    ownEyewear: true,
    ownFootwear: 'shoes',
  },
  {
    id: 'banker',
    name: 'The Banker',
    tagline: 'Counts your coins. Lends you none.',
    model: '/assets/raccoon/banker.glb',
    furColour: '#75575a',
    accentColour: '#2d273b',
    playable: true,
    // Tall and squared off, the only raccoon who irons.
    build: { height: 1.04, girth: 1.0 },
    ownEyewear: true,
    ownFootwear: 'shoes',
  },
] as const;

/**
 * The ids a player may be. Kept in step by hand with `characterIdSchema` in
 * `@roomate/shared`, which is what crosses the wire; `characters.test.ts`
 * fails if the two lists drift apart.
 */
export type PlayableCharacterId =
  | 'boss'
  | 'billpayer'
  | 'freeloader'
  | 'cryptodegen'
  | 'nightowl'
  | 'gymbro'
  | 'cook'
  | 'meterreader'
  | 'server'
  | 'rider'
  | 'caretaker'
  | 'shopkeeper'
  | 'nurse'
  | 'student'
  | 'influencer'
  | 'musician'
  | 'techbro'
  | 'banker';

/** A character a player can actually be, and so is guaranteed to have a model. */
export interface PlayableCharacter extends CharacterDef {
  readonly id: PlayableCharacterId;
  readonly model: string;
}

const PLAYABLE_IDS: readonly PlayableCharacterId[] = [
  'boss',
  'billpayer',
  'freeloader',
  'cryptodegen',
  'nightowl',
  'gymbro',
  'cook',
  'meterreader',
  'server',
  'rider',
  'caretaker',
  'shopkeeper',
  'nurse',
  'student',
  'influencer',
  'musician',
  'techbro',
  'banker',
];

/** Every id this file marks playable, for the test that guards the drift. */
export const PLAYABLE_CHARACTER_IDS = PLAYABLE_IDS;

function isPlayableCharacter(character: CharacterDef): character is PlayableCharacter {
  return (
    character.playable &&
    character.model !== null &&
    PLAYABLE_IDS.includes(character.id as PlayableCharacterId)
  );
}

const [firstPlayableCharacter, ...otherPlayableCharacters] = CHARACTERS.filter(isPlayableCharacter);

if (!firstPlayableCharacter) {
  throw new Error('No character is playable: none has both the flag and a model file.');
}

/**
 * Typed non-empty, so callers can take the first entry as a fallback without a
 * null check.
 *
 * This is the creator's cast, and it is data: a raccoon joins it the moment
 * his `model` path above points at a GLB that exists. The founder's answer to
 * three choices was "I have told you and send you more characters!!!", so the
 * nine who are modelled are all choosable, and the ten still being made will
 * appear here as their files land, with no screen to change. A raccoon with no
 * model never reaches the picker: a greyed-out tile for a character nobody can
 * be is the sort of unfinished filler CLAUDE.md forbids.
 */
export const PLAYABLE_CHARACTERS: readonly [PlayableCharacter, ...PlayableCharacter[]] = [
  firstPlayableCharacter,
  ...otherPlayableCharacters,
];

/** The pick a player gets before they choose anything. */
export const DEFAULT_CHARACTER_ID: PlayableCharacterId = 'boss';

export function getCharacter(id: CharacterId): CharacterDef {
  const found = CHARACTERS.find((c) => c.id === id);
  if (!found) throw new Error(`Unknown character: ${id}`);
  return found;
}
