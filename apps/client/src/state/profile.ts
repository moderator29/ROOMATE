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
import { z } from 'zod';
import { characterIdSchema } from '@roomate/shared';
import {
  BARE,
  BUILD_RANGE,
  DEFAULT_BUILD,
  DEFAULT_CHARACTER_ID,
  DEFAULT_PERSONALITY_ID,
  PERSONALITIES,
  PURSE,
  SHOP_ITEMS,
  WEAR_SLOTS,
  equip,
  t,
  unequip,
  type CharacterBuild,
  type CharacterId,
  type Outfit,
  type PersonalityId,
  type WearSlot,
} from '@roomate/content';
import { WELCOME_STEP_IDS, type WelcomeStepId } from './welcomeSteps.ts';
import { reportSaveIssue } from './saveHealth.ts';

const STORAGE_KEY = 'roomate.profile.v2';

/** Low to high, then auto. The order the segmented control draws them in. */
export const GRAPHICS_QUALITIES = ['low', 'medium', 'high', 'auto'] as const;
export type GraphicsQuality = (typeof GRAPHICS_QUALITIES)[number];

/** Three steps of root font size. Every token is in rem, so this scales all. */
export const TEXT_SIZES = ['regular', 'large', 'larger'] as const;
export type TextSize = (typeof TEXT_SIZES)[number];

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
    muted: z.boolean().catch(false),
    quality: z.enum(GRAPHICS_QUALITIES).catch('auto'),
    reducedMotion: z.boolean().catch(false),
    /** A short buzz on a press, where the browser offers one. */
    haptics: z.boolean().catch(true),
    textSize: z.enum(TEXT_SIZES).catch('regular'),
    /** Which bottom corner the thumb stick sits in. */
    stickSide: z.enum(['left', 'right']).catch('left'),
    highContrast: z.boolean().catch(false),
  })
  .catch({
    masterVolume: 0.9,
    soundVolume: 0.8,
    musicVolume: 0.5,
    muted: false,
    quality: 'auto',
    reducedMotion: false,
    haptics: true,
    textSize: 'regular',
    stickSide: 'left',
    highContrast: false,
  });
export type Settings = z.infer<typeof settingsSchema>;

const countSchema = z.number().int().nonnegative().catch(0);

const statsSchema = z
  .object({
    daysSurvived: countSchema,
    choresDone: countSchema,
    rentPaid: countSchema,
    snacksStolen: countSchema,
  })
  .catch({ daysSurvived: 0, choresDone: 0, rentPaid: 0, snacksStolen: 0 });
export type PlayerStats = z.infer<typeof statsSchema>;

/** What the player owns, item id to how many. Missing means none. */
const ownedSchema = z.record(z.string(), z.number().int().positive()).catch({});
export type Owned = z.infer<typeof ownedSchema>;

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

const buildSchema = z
  .object({
    height: z
      .number()
      .min(BUILD_RANGE.height.min)
      .max(BUILD_RANGE.height.max)
      .catch(DEFAULT_BUILD.height),
    girth: z
      .number()
      .min(BUILD_RANGE.girth.min)
      .max(BUILD_RANGE.girth.max)
      .catch(DEFAULT_BUILD.girth),
  })
  .catch(DEFAULT_BUILD);

const persistedSchema = z.object({
  name: z.string().catch(''),
  characterId: characterIdSchema.catch(DEFAULT_CHARACTER_ID),
  personality: personalityIdSchema.catch(DEFAULT_PERSONALITY_ID),
  /** False until the player has been through character creation once. */
  created: z.boolean().catch(false),
  /** Balance in minor units. 100 minor units is one Coin. */
  coinsMinor: z.number().int().nonnegative().catch(PURSE.start),
  level: z.number().int().min(1).catch(1),
  xp: z.number().int().nonnegative().catch(0),
  settings: settingsSchema,
  stats: statsSchema,
  /** Defaulted so a profile written before the welcome journey still loads. */
  welcome: welcomeSchema.default(WELCOME_FRESH),
  /** True once the in-flat control tips have been seen through. */
  coached: z.boolean().default(false),
  /** Everything bought from the corner shop, by item id. */
  owned: ownedSchema.default({}),
  /** The player's own height and build, seeded from the character they pick. */
  build: buildSchema.default(DEFAULT_BUILD),
  /** What they are wearing, by slot. Defaulted so an older save still loads. */
  outfit: outfitSchema.default(BARE),
});
export type PersistedProfile = z.infer<typeof persistedSchema>;

/** XP needed to clear a level. Flat for now; the curve lands with progression. */
export const XP_PER_LEVEL = 1000;

const DEFAULTS: PersistedProfile = {
  name: '',
  characterId: DEFAULT_CHARACTER_ID,
  personality: DEFAULT_PERSONALITY_ID,
  created: false,
  coinsMinor: PURSE.start,
  level: 1,
  xp: 0,
  settings: {
    masterVolume: 0.9,
    soundVolume: 0.8,
    musicVolume: 0.5,
    muted: false,
    quality: 'auto',
    reducedMotion: false,
    haptics: true,
    textSize: 'regular',
    stickSide: 'left',
    highContrast: false,
  },
  stats: { daysSurvived: 0, choresDone: 0, rentPaid: 0, snacksStolen: 0 },
  welcome: WELCOME_FRESH,
  coached: false,
  owned: {},
  build: DEFAULT_BUILD,
  outfit: BARE,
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
  readonly setSetting: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  readonly addCoins: (amountMinor: number) => void;
  /** Spends, and says whether it went through. The screen never does the maths. */
  readonly buy: (itemId: string) => boolean;
  /** Uses one up. Nothing happens if the player does not have it. */
  readonly consume: (itemId: string) => void;
  /**
   * Puts an owned wearable on. Anything already in that slot comes off, and
   * an item the player does not own, or cannot wear, changes nothing.
   */
  readonly wear: (itemId: string) => void;
  /** Takes whatever is in a slot off. */
  readonly takeOff: (slot: WearSlot) => void;
  /** Adds to the lifetime counters the stats screen reads. */
  readonly addStats: (delta: Partial<PlayerStats>) => void;
  /** Remembers whether the in-flat control tips have been seen. */
  readonly setCoached: (value: boolean) => void;
  /** Marks one welcome step cleared. Clearing the same step twice is harmless. */
  readonly completeWelcomeStep: (id: WelcomeStepId) => void;
  readonly skipWelcome: () => void;
  readonly resetWelcome: () => void;
  readonly reset: () => void;
}

export const useProfile = create<ProfileStore>((set, get) => ({
  ...read(),

  setIdentity: (identity) => {
    set({ ...identity, created: true });
    write(snapshot(get()));
  },

  setSetting: (key, value) => {
    set({ settings: { ...get().settings, [key]: value } });
    write(snapshot(get()));
  },

  addCoins: (amountMinor) => {
    set({ coinsMinor: Math.max(0, Math.round(get().coinsMinor + amountMinor)) });
    write(snapshot(get()));
  },

  buy: (itemId) => {
    const item = SHOP_ITEMS.find((candidate) => candidate.id === itemId);
    if (item === undefined) return false;
    const { coinsMinor, owned } = get();
    if (coinsMinor < item.price) return false;
    const held = owned[itemId] ?? 0;
    set({ coinsMinor: coinsMinor - item.price, owned: { ...owned, [itemId]: held + 1 } });
    write(snapshot(get()));
    return true;
  },

  consume: (itemId) => {
    const owned = get().owned;
    const held = owned[itemId] ?? 0;
    if (held <= 0) return;
    const next = { ...owned };
    if (held === 1) delete next[itemId];
    else next[itemId] = held - 1;
    set({ owned: next });
    write(snapshot(get()));
  },

  wear: (itemId) => {
    if ((get().owned[itemId] ?? 0) <= 0) return;
    const next = equip(get().outfit, itemId);
    if (next === get().outfit) return;
    set({ outfit: next });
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
      },
    });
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
    level: store.level,
    xp: store.xp,
    settings: store.settings,
    stats: store.stats,
    welcome: store.welcome,
    coached: store.coached,
    owned: store.owned,
    build: store.build,
    outfit: store.outfit,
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
