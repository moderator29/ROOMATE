/**
 * The player's own data: who they are, what they own, how the game is set up
 * for them, and the numbers the Stats screen reads.
 *
 * Everything here is local-first. The server stays the authority on anything
 * that happens inside the flat; this store only remembers the choices a player
 * made in the shell so the app comes back the way they left it.
 *
 * Persistence is hand-rolled rather than middleware so the shape coming back
 * out of localStorage is validated by zod before it is trusted. A profile
 * written by an older build, or edited by hand, is discarded rather than
 * crashing the boot.
 */

import { create } from 'zustand';
import { notePurse } from './purseNotes.ts';
import { z } from 'zod';
import { characterIdSchema, type CharacterId } from '@roomate/shared';
import {
  AUDIO_MIX,
  BARE,
  clampBuild,
  DEFAULT_BUILD,
  CHARACTERS,
  DEFAULT_CHARACTER_ID,
  DEFAULT_PERSONALITY_ID,
  PERSONALITIES,
  CAMERA_VIEW_ORDER,
  DEFAULT_CAMERA_VIEW,
  PURSE,
  WEAR_SLOTS,
  t,
  slotFor,
  unequip,
  type CameraViewId,
  type CharacterBuild,
  type Outfit,
  type PersonalityId,
  type WearSlot,
} from '@roomate/content';
import {
  addXp,
  isUsername,
  levelFor,
  normaliseUsername,
  touchStreak,
  type Streak,
} from '@roomate/sim';
import { WELCOME_STEP_IDS, type WelcomeStepId } from './welcomeSteps.ts';
import { reportSaveIssue } from './saveHealth.ts';

const STORAGE_KEY = 'roomate.profile.v2';

/** Low to high, then auto. The order the segmented control draws them in. */
export const GRAPHICS_QUALITIES = ['low', 'medium', 'high', 'auto'] as const;
export type GraphicsQuality = (typeof GRAPHICS_QUALITIES)[number];

/** Three steps of root font size. Every token is in rem, so this scales all. */
export const TEXT_SIZES = ['regular', 'large', 'larger'] as const;
export type TextSize = (typeof TEXT_SIZES)[number];

/** Which bottom corner the thumb stick sits in. */
export const STICK_SIDES = ['left', 'right'] as const;

/**
 * Which way the player holds the phone.
 *
 * Landscape is the default and the way the game is built; upright is an
 * opt-in the founder asked for on 2026-12-08, reachable from the rotate
 * card itself as well as from Settings. It does not lay a screen out — the
 * stylesheets answer the viewport, not this — it decides whether a phone
 * held upright is asked to turn or simply played.
 */
export const ORIENTATIONS = ['landscape', 'portrait'] as const;
export type OrientationChoice = (typeof ORIENTATIONS)[number];

/** Who may reach the player about coins. Same three on both Den rows. */
export const REACH_CHOICES = ['anyone', 'friends', 'nobody'] as const;
export type ReachChoice = (typeof REACH_CHOICES)[number];

/** The line about the player in the Den. Twelve words fit in this. */
export const BLURB_MAX = 70;

/** The player's chosen name. Stricter than the wire schema, deliberately. */
export const DISPLAY_NAME_MIN = 2;
export const DISPLAY_NAME_MAX = 14;
const DISPLAY_NAME_PATTERN = /^[\p{L}\p{N} ]+$/u;

export const displayNameSchema = z
  .string()
  .trim()
  .min(DISPLAY_NAME_MIN)
  .max(DISPLAY_NAME_MAX)
  .regex(DISPLAY_NAME_PATTERN);

/**
 * `CAMERA_VIEW_ORDER` is a readonly array, and zod's enum wants a tuple with
 * a first element. Same shape as the personality enum below it.
 */
const [firstCameraView, ...otherCameraViews] = CAMERA_VIEW_ORDER;
if (firstCameraView === undefined) throw new Error('No camera views are defined.');
const CAMERA_VIEW_ORDER_TUPLE: readonly [CameraViewId, ...CameraViewId[]] = [
  firstCameraView,
  ...otherCameraViews,
];

const personalityIds = PERSONALITIES.map((p) => p.id);
const [firstPersonality, ...otherPersonalities] = personalityIds;
if (firstPersonality === undefined) throw new Error('No personalities are defined.');
const personalityIdSchema: z.ZodType<PersonalityId> = z.enum([
  firstPersonality,
  ...otherPersonalities,
]);

/**
 * Every field carries its own fallback.
 *
 * A profile is a save file: one bad number in it — an old build, a value
 * edited by hand, a field this version has never heard of — must cost the
 * player that field and nothing else. Validating the object as a whole threw
 * away a named raccoon with coins in its purse over a single stale setting,
 * which is the worst answer available.
 */
const settingsSchema = z
  .object({
    /** Scales the other two. One knob for "turn the game down". */
    masterVolume: z.number().min(0).max(1).catch(0.9),
    soundVolume: z.number().min(0).max(1).catch(0.8),
    musicVolume: z.number().min(0).max(1).catch(0.5),
    /** The city's beds and life (SOUND.md §4): its own bus, not the music's. */
    ambienceVolume: z.number().min(0).max(1).catch(AUDIO_MIX.defaults.ambience),
    /** Other players' voice notes and live voice. */
    voiceVolume: z.number().min(0).max(1).catch(AUDIO_MIX.defaults.voice),
    muted: z.boolean().catch(false),
    quality: z.enum(GRAPHICS_QUALITIES).catch('auto'),
    reducedMotion: z.boolean().catch(false),
    /** A short buzz on a press, where the browser offers one. */
    haptics: z.boolean().catch(true),
    textSize: z.enum(TEXT_SIZES).catch('regular'),
    /** Which bottom corner the thumb stick sits in. */
    stickSide: z.enum(STICK_SIDES).catch('left'),
    /** Sideways or upright. Sideways is the game; upright is allowed. */
    orientation: z.enum(ORIENTATIONS).catch('landscape'),
    /** The named camera view, over the one ladder in `packages/content`. */
    cameraView: z.enum(CAMERA_VIEW_ORDER_TUPLE).catch(DEFAULT_CAMERA_VIEW),
    highContrast: z.boolean().catch(false),
    /** The two audio switches behind the volumes. Off means silent, not quiet. */
    music: z.boolean().catch(true),
    sound: z.boolean().catch(true),
    /** Names over the heads of everyone else in the flat. */
    nameplates: z.boolean().catch(true),
    /** Whether the Lights Out card lands at the end of a sim day. */
    lightsOut: z.boolean().catch(true),
    /** The evening notice when today's streak day is not kept yet. */
    streakReminder: z.boolean().catch(true),
    whoCanSend: z.enum(REACH_CHOICES).catch('anyone'),
    whoCanAsk: z.enum(REACH_CHOICES).catch('friends'),
    /*
     * What Nosy, the helper, may read (`docs/design/COPILOT.md` §8). The
     * defaults are that document's; Lane 24's copilot reads them.
     */
    nosyHints: z.boolean().catch(true),
    nosyPlace: z.boolean().catch(true),
    nosyMoney: z.boolean().catch(true),
    nosyWork: z.boolean().catch(true),
    nosySmarter: z.boolean().catch(false),
    nosyHistory: z.boolean().catch(true),
  })
  .catch({
    masterVolume: 0.9,
    soundVolume: 0.8,
    musicVolume: 0.5,
    ambienceVolume: AUDIO_MIX.defaults.ambience,
    voiceVolume: AUDIO_MIX.defaults.voice,
    muted: false,
    quality: 'auto',
    reducedMotion: false,
    haptics: true,
    textSize: 'regular',
    stickSide: 'left',
    orientation: 'landscape',
    cameraView: DEFAULT_CAMERA_VIEW,
    highContrast: false,
    music: true,
    sound: true,
    nameplates: true,
    lightsOut: true,
    streakReminder: true,
    whoCanSend: 'anyone',
    whoCanAsk: 'friends',
    nosyHints: true,
    nosyPlace: true,
    nosyMoney: true,
    nosyWork: true,
    nosySmarter: false,
    nosyHistory: true,
  });
export type Settings = z.infer<typeof settingsSchema>;

const countSchema = z.number().int().nonnegative().catch(0);

/**
 * What the player owns, item id to how many. Missing means none.
 *
 * Derived, not stored. The register of what is owned is the line-based
 * inventory in `state/things.ts`, where a thing has a place as well as a
 * count — that is what lets a bought lamp stand in a corner. This record is
 * the shape the shop's badge, the wardrobe, the Den's counters and the
 * achievements have always read, so the things store writes it here on every
 * movement and nothing above has to change. It is never written to disk: it
 * is recomputed from the lines, so the two cannot drift.
 */
export type Owned = Readonly<Record<string, number>>;

const statsSchema = z
  .object({
    daysSurvived: countSchema,
    choresDone: countSchema,
    rentPaid: countSchema,
    snacksStolen: countSchema,
    /**
     * Every coin earned, ever, in minor units: wages, chore pay, story
     * rewards. Never refunds or coins taken back out of the Stash. A lifetime
     * total, so the Stats tile can only go up.
     */
    coinsEarnedMinor: countSchema,
  })
  .catch({ daysSurvived: 0, choresDone: 0, rentPaid: 0, snacksStolen: 0, coinsEarnedMinor: 0 });
export type PlayerStats = z.infer<typeof statsSchema>;

/**
 * What the raccoon has on.
 *
 * A slot the build no longer has, or an item that is no longer sold, costs
 * the player that slot and nothing else — the same rule every other field in
 * this save file keeps.
 */
const outfitSchema: z.ZodType<Outfit> = z
  .partialRecord(z.enum(WEAR_SLOTS as [WearSlot, ...WearSlot[]]), z.string())
  .catch({});

const welcomeSchema = z
  .object({
    /** Step ids the player has cleared, in no particular order. */
    done: z.array(z.enum(WELCOME_STEP_IDS)).catch([]),
    /** True once the player has asked for the tour to stop. */
    skipped: z.boolean().catch(false),
  })
  .catch({ done: [], skipped: false });
export type WelcomeProgress = z.infer<typeof welcomeSchema>;

const WELCOME_FRESH: WelcomeProgress = { done: [], skipped: false };

/*
 * Clamped rather than thrown away: the range narrowed on 14 December
 * (`CHARACTER_SIZE`), and a player who had picked Tall under the old range
 * keeps the tallest build there is now rather than being reset to Average.
 */
const buildSchema = z
  .object({
    height: z.number().finite().catch(DEFAULT_BUILD.height),
    girth: z.number().finite().catch(DEFAULT_BUILD.girth),
    young: z.boolean().optional().catch(undefined),
  })
  .transform((build): CharacterBuild => clampBuild(build))
  .catch(DEFAULT_BUILD);

/**
 * Nights in, as the sim keeps it. The shape is `Streak` in
 * `packages/sim/src/profile/progress.ts`; this is the save-file copy of it,
 * validated like every other field so one bad number costs the streak alone.
 */
const streakSchema = z
  .object({
    days: z.number().int().nonnegative().catch(0),
    best: z.number().int().nonnegative().catch(0),
    lastDay: z.number().int().min(-1).catch(-1),
  })
  .catch({ days: 0, best: 0, lastDay: -1 });

const FRESH_STREAK: Streak = { days: 0, best: 0, lastDay: -1 };

/**
 * The Milepost counters the rest of the profile does not already hold.
 *
 * A record rather than named fields: `MILEPOST_METRICS` is content, and a
 * new Milepost should need a number added to a bag, never a save-file
 * migration. Anything unknown is read as nought by `road()`.
 */
const countersSchema = z.record(z.string(), z.number().nonnegative()).catch({});
export type Counters = z.infer<typeof countersSchema>;

const persistedSchema = z.object({
  name: z.string().catch(''),
  characterId: characterIdSchema.catch(DEFAULT_CHARACTER_ID),
  personality: personalityIdSchema.catch(DEFAULT_PERSONALITY_ID),
  /** False until the player has been through character creation once. */
  created: z.boolean().catch(false),
  /** Balance in minor units. 100 minor units is one Coin. */
  coinsMinor: z.number().int().nonnegative().catch(PURSE.start),
  /**
   * Experience, and only experience.
   *
   * A level is not stored: `levelFor` in `packages/sim` works it out from
   * this number, so there is one progression curve in the game instead of
   * two that can disagree. A save written before that decision carries a
   * `level` field; it is ignored, and the level it named is recomputed from
   * the experience beside it. See docs/DECISIONS.md, 2026-12-06.
   */
  xp: z.number().int().nonnegative().catch(0),
  settings: settingsSchema,
  stats: statsSchema,
  /** Defaulted so a profile written before the welcome journey still loads. */
  welcome: welcomeSchema.default(WELCOME_FRESH),
  /** True once the in-flat control tips have been seen through. */
  coached: z.boolean().default(false),
  /** The player's own height and build, seeded from the character they pick. */
  build: buildSchema.default(DEFAULT_BUILD),
  /** What they are wearing, by slot. Defaulted so an older save still loads. */
  outfit: outfitSchema.default(BARE),
  /**
   * The handle other players send coins to. Lowercase, and the wallet's
   * rules decide what is acceptable: `isUsername` in `packages/sim`.
   */
  handle: z.string().catch('').default(''),
  /** The line under the name in the Den. Twelve words, the player's own. */
  blurb: z.string().catch('').default(''),
  /** Nights in: the run of sim days played in a row. */
  streak: streakSchema.default(FRESH_STREAK),
  /** The counters the Mileposts read, beyond the ones `stats` already keeps. */
  counters: countersSchema.default({}),
  /** The last sim day whose Lights Out card was shown. Nought means none. */
  lightsOutDay: z.number().int().nonnegative().catch(0).default(0),
});
export type PersistedProfile = z.infer<typeof persistedSchema>;

const DEFAULTS: PersistedProfile = {
  name: '',
  characterId: DEFAULT_CHARACTER_ID,
  personality: DEFAULT_PERSONALITY_ID,
  created: false,
  coinsMinor: PURSE.start,
  xp: 0,
  settings: {
    masterVolume: 0.9,
    soundVolume: 0.8,
    musicVolume: 0.5,
    ambienceVolume: AUDIO_MIX.defaults.ambience,
    voiceVolume: AUDIO_MIX.defaults.voice,
    muted: false,
    quality: 'auto',
    reducedMotion: false,
    haptics: true,
    textSize: 'regular',
    stickSide: 'left',
    orientation: 'landscape',
    cameraView: DEFAULT_CAMERA_VIEW,
    highContrast: false,
    music: true,
    sound: true,
    nameplates: true,
    lightsOut: true,
    streakReminder: true,
    whoCanSend: 'anyone',
    whoCanAsk: 'friends',
    nosyHints: true,
    nosyPlace: true,
    nosyMoney: true,
    nosyWork: true,
    nosySmarter: false,
    nosyHistory: true,
  },
  stats: { daysSurvived: 0, choresDone: 0, rentPaid: 0, snacksStolen: 0, coinsEarnedMinor: 0 },
  welcome: WELCOME_FRESH,
  coached: false,
  build: DEFAULT_BUILD,
  outfit: BARE,
  handle: '',
  blurb: '',
  streak: FRESH_STREAK,
  counters: {},
  lightsOutDay: 0,
};

/**
 * Read one stored profile. Exported so the save-file rules are testable
 * without a browser: a field that cannot be trusted falls back on its own,
 * and the rest of the save survives.
 */
export function parseProfile(stored: unknown): PersistedProfile {
  const result = persistedSchema.safeParse(stored);
  return result.success ? result.data : DEFAULTS;
}

/** Set for this tab only when the player chose to play upright. */
const UPRIGHT_KEY = 'roomate.upright.session';

/**
 * "Play upright" lasts one session (DECISIONS, 14 December night): it is a
 * way out for a player who cannot turn the phone right now, not a setting
 * to keep. A reload in the same tab keeps it; the next visit asks to be
 * turned again.
 */
export function sessionOrientation(
  stored: Settings['orientation'],
  uprightThisSession: boolean,
): Settings['orientation'] {
  return stored === 'portrait' && !uprightThisSession ? 'landscape' : stored;
}

function uprightThisSession(): boolean {
  try {
    return window.sessionStorage.getItem(UPRIGHT_KEY) === '1';
  } catch {
    return false;
  }
}

function rememberUpright(upright: boolean): void {
  try {
    if (upright) window.sessionStorage.setItem(UPRIGHT_KEY, '1');
    else window.sessionStorage.removeItem(UPRIGHT_KEY);
  } catch {
    // Without session storage the choice simply ends with the page.
  }
}

function readForSession(): PersistedProfile {
  const profile = read();
  const orientation = sessionOrientation(profile.settings.orientation, uprightThisSession());
  return orientation === profile.settings.orientation
    ? profile
    : { ...profile, settings: { ...profile.settings, orientation } };
}

function read(): PersistedProfile {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    // Private browsing on iOS can refuse storage entirely. Play on anyway,
    // and say so: a session that will not survive a reload is worth knowing
    // about before the player spends an hour in it.
    reportSaveIssue('blocked');
    return DEFAULTS;
  }
  if (raw === null) return DEFAULTS;
  try {
    const parsed: unknown = JSON.parse(raw);
    return parseProfile(parsed);
  } catch {
    // There was a save and it cannot be read. Starting fresh is the only
    // thing to do, but doing it quietly would look like theft.
    reportSaveIssue('unreadable');
    return DEFAULTS;
  }
}

function write(profile: PersistedProfile): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Storage full or blocked. The session still works; it just will not
    // survive a reload, which is better than losing the game to an exception.
    reportSaveIssue('blocked');
  }
}

export interface ProfileStore extends PersistedProfile {
  readonly setIdentity: (identity: {
    name: string;
    characterId: CharacterId;
    personality: PersonalityId;
    build: CharacterBuild;
  }) => void;
  /**
   * Start playing without filling anything in.
   *
   * Play used to lead to a slideshow, an account prompt and a four-step
   * creator before the raccoon could take a step, so the first thing a new
   * player did was fill in a form. Play now opens the flat, and this is what
   * makes that legal: the raccoon on the title screen, under its own name,
   * written down as the player's. The creator is still one tap away, from
   * the title screen and from the Den, and changes everything this set.
   *
   * Does nothing for a player who has already made one, so it is safe to
   * call on the way into the flat every single time.
   */
  readonly beginAsDefault: () => void;
  readonly setSetting: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  /** `note` names the movement on the Trail (`state/purseNotes.ts`); left out, it joins the lump line. */
  readonly addCoins: (amountMinor: number, note?: string) => void;
  /** What is owned, by item id: a mirror of the lines in `state/things.ts`. */
  readonly owned: Owned;
  /** Called by the things store whenever a line moves. Nothing else may call it. */
  readonly setOwned: (owned: Owned) => void;
  /**
   * Records what the raccoon has on, by slot. Anything already in that slot
   * comes off: a raccoon has one head.
   *
   * Whether the player owns the thing is `state/things.ts`'s question, and it
   * is asked there before this is called — the outfit is what the scene reads
   * to hang a model, and it must be able to say "the cap, on the head"
   * without also being the register of what is owned.
   */
  readonly wear: (itemId: string) => void;
  /** Takes whatever is in a slot off. */
  readonly takeOff: (slot: WearSlot) => void;
  /** Adds to the lifetime counters the stats screen reads. */
  readonly addStats: (delta: Partial<PlayerStats>) => void;
  /** Adds to the counters the Mileposts read. Unknown names are allowed. */
  readonly addCounters: (delta: Readonly<Record<string, number>>) => void;
  /**
   * Awards experience, and says whether it crossed a level.
   *
   * The curve is the sim's: `addXp` and `levelFor` in
   * `packages/sim/src/profile/progress.ts`. The level is never stored, so
   * the answer here is the only chance to celebrate it once.
   */
  readonly addXp: (amount: number) => boolean;
  /**
   * Sets the handle other players send coins to.
   *
   * Returns false and changes nothing when the wallet would not accept it,
   * so the sheet shows one refusal and the save never holds a handle a
   * transfer could not reach.
   */
  readonly setHandle: (handle: string) => boolean;
  /** Sets the line under the name in the Den. */
  readonly setBlurb: (blurb: string) => void;
  /**
   * Marks a sim day played. Safe to call twice on the same day: the second
   * call changes nothing, which is what lets a screen call it on mount.
   */
  readonly touchDay: (day: number) => void;
  /** Remembers that this sim day's Lights Out card has been read. */
  readonly markLightsOut: (day: number) => void;
  /** Remembers whether the in-flat control tips have been seen. */
  readonly setCoached: (value: boolean) => void;
  /** Marks one welcome step cleared. Clearing the same step twice is harmless. */
  readonly completeWelcomeStep: (id: WelcomeStepId) => void;
  readonly skipWelcome: () => void;
  readonly resetWelcome: () => void;
  readonly reset: () => void;
}

export const useProfile = create<ProfileStore>((set, get) => ({
  ...readForSession(),

  setIdentity: (identity) => {
    set({ ...identity, created: true });
    write(snapshot(get()));
  },

  beginAsDefault: () => {
    if (get().created) return;
    const character = CHARACTERS.find((one) => one.id === get().characterId);
    if (character === undefined) return;
    /* His own build too: the player's rig is drawn at the profile's build. */
    set({ name: character.name, build: clampBuild(character.build), created: true });
    write(snapshot(get()));
  },

  setSetting: (key, value) => {
    if (key === 'orientation') rememberUpright(value === 'portrait');
    set({ settings: { ...get().settings, [key]: value } });
    write(snapshot(get()));
  },

  addCoins: (amountMinor, note) => {
    if (note !== undefined) notePurse(Math.round(amountMinor), note);
    set({ coinsMinor: Math.max(0, Math.round(get().coinsMinor + amountMinor)) });
    write(snapshot(get()));
  },

  owned: {},

  setOwned: (owned) => {
    set({ owned });
  },

  /*
   * `slotFor` rather than `equip`, and that is the whole bug.
   *
   * `equip` reads `WEARABLES`, which is the corner shop's seven wearables
   * and nothing else. Every garment in the game — thirty-seven of them, in
   * `packages/content/src/catalogue/wardrobe.ts` — declares its slot on its
   * own catalogue line instead, so `equip` shrugged at all of them and this
   * returned the outfit unchanged. Meanwhile the scene dresses the raccoon
   * from `outfitFrom(things)`, which uses `slotFor` and knows about both
   * lists: so a player could put a jumper on, see his raccoon wearing it,
   * and have every screen that reads this outfit insist he was bare.
   *
   * `slotFor` is the seam that answers for both lists. One head, one hat:
   * whatever was in the slot comes off, which is what `equip` did too.
   */
  wear: (itemId) => {
    const slot = slotFor(itemId);
    if (slot === undefined || get().outfit[slot] === itemId) return;
    set({ outfit: { ...get().outfit, [slot]: itemId } });
    write(snapshot(get()));
  },

  takeOff: (slot) => {
    const next = unequip(get().outfit, slot);
    if (next === get().outfit) return;
    set({ outfit: next });
    write(snapshot(get()));
  },

  addStats: (delta) => {
    const stats = get().stats;
    set({
      stats: {
        daysSurvived: stats.daysSurvived + (delta.daysSurvived ?? 0),
        choresDone: stats.choresDone + (delta.choresDone ?? 0),
        rentPaid: stats.rentPaid + (delta.rentPaid ?? 0),
        snacksStolen: stats.snacksStolen + (delta.snacksStolen ?? 0),
        coinsEarnedMinor: stats.coinsEarnedMinor + Math.max(0, delta.coinsEarnedMinor ?? 0),
      },
    });
    write(snapshot(get()));
  },

  addCounters: (delta) => {
    const counters = { ...get().counters };
    for (const [key, amount] of Object.entries(delta)) {
      if (!Number.isFinite(amount) || amount <= 0) continue;
      counters[key] = (counters[key] ?? 0) + amount;
    }
    set({ counters });
    write(snapshot(get()));
  },

  addXp: (amount) => {
    const xp = get().xp;
    const change = addXp({ xp, shownLevel: levelFor(xp) }, amount);
    if (change.progress.xp === xp) return false;
    set({ xp: change.progress.xp });
    write(snapshot(get()));
    return change.levelledTo !== undefined;
  },

  setHandle: (handle) => {
    if (!isUsername(handle)) return false;
    set({ handle: normaliseUsername(handle) });
    write(snapshot(get()));
    return true;
  },

  setBlurb: (blurb) => {
    set({ blurb: blurb.trim().slice(0, BLURB_MAX) });
    write(snapshot(get()));
  },

  touchDay: (day) => {
    const { streak } = touchStreak(get().streak, day);
    if (streak === get().streak) return;
    set({ streak });
    write(snapshot(get()));
  },

  markLightsOut: (day) => {
    if (get().lightsOutDay === day) return;
    set({ lightsOutDay: day });
    write(snapshot(get()));
  },

  setCoached: (value) => {
    set({ coached: value });
    write(snapshot(get()));
  },

  completeWelcomeStep: (id) => {
    const { done, skipped } = get().welcome;
    if (done.includes(id)) return;
    set({ welcome: { done: [...done, id], skipped } });
    write(snapshot(get()));
  },

  skipWelcome: () => {
    set({ welcome: { ...get().welcome, skipped: true } });
    write(snapshot(get()));
  },

  resetWelcome: () => {
    set({ welcome: WELCOME_FRESH });
    write(snapshot(get()));
  },

  reset: () => {
    set({ ...DEFAULTS });
    write(DEFAULTS);
  },
}));

function snapshot(store: ProfileStore): PersistedProfile {
  return {
    name: store.name,
    characterId: store.characterId,
    personality: store.personality,
    created: store.created,
    coinsMinor: store.coinsMinor,
    xp: store.xp,
    settings: store.settings,
    stats: store.stats,
    welcome: store.welcome,
    coached: store.coached,
    build: store.build,
    outfit: store.outfit,
    handle: store.handle,
    blurb: store.blurb,
    streak: store.streak,
    counters: store.counters,
    lightsOutDay: store.lightsOutDay,
  };
}

/** What the name field should say when a name is not acceptable, or null. */
export function displayNameError(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) return t('create.name.error.empty');
  if (trimmed.length < DISPLAY_NAME_MIN) return t('create.name.error.short');
  if (trimmed.length > DISPLAY_NAME_MAX) return t('create.name.error.long');
  if (!DISPLAY_NAME_PATTERN.test(trimmed)) return t('create.name.error.characters');
  return null;
}
