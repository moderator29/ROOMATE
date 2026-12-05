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
  BUILD_RANGE,
  DEFAULT_BUILD,
  DEFAULT_CHARACTER_ID,
  DEFAULT_PERSONALITY_ID,
  PERSONALITIES,
  t,
  type CharacterBuild,
  type CharacterId,
  type PersonalityId,
} from '@roomate/content';
import { WELCOME_STEP_IDS, type WelcomeStepId } from './welcomeSteps.ts';

const STORAGE_KEY = 'roomate.profile.v2';

export const GRAPHICS_QUALITIES = ['auto', 'high', 'low'] as const;
export type GraphicsQuality = (typeof GRAPHICS_QUALITIES)[number];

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

const settingsSchema = z.object({
  soundVolume: z.number().min(0).max(1),
  musicVolume: z.number().min(0).max(1),
  muted: z.boolean(),
  quality: z.enum(GRAPHICS_QUALITIES),
  reducedMotion: z.boolean(),
});
export type Settings = z.infer<typeof settingsSchema>;

const statsSchema = z.object({
  daysSurvived: z.number().int().nonnegative(),
  choresDone: z.number().int().nonnegative(),
  rentPaid: z.number().int().nonnegative(),
  snacksStolen: z.number().int().nonnegative(),
});
export type PlayerStats = z.infer<typeof statsSchema>;

const welcomeSchema = z.object({
  /** Step ids the player has cleared, in no particular order. */
  done: z.array(z.enum(WELCOME_STEP_IDS)),
  /** True once the player has asked for the tour to stop. */
  skipped: z.boolean(),
});
export type WelcomeProgress = z.infer<typeof welcomeSchema>;

const WELCOME_FRESH: WelcomeProgress = { done: [], skipped: false };

const buildSchema = z.object({
  height: z.number().min(BUILD_RANGE.height.min).max(BUILD_RANGE.height.max),
  girth: z.number().min(BUILD_RANGE.girth.min).max(BUILD_RANGE.girth.max),
});

const persistedSchema = z.object({
  name: z.string(),
  characterId: characterIdSchema,
  personality: personalityIdSchema,
  /** False until the player has been through character creation once. */
  created: z.boolean(),
  /** Balance in minor units. 100 minor units is one Coin. */
  coinsMinor: z.number().int().nonnegative(),
  level: z.number().int().min(1),
  xp: z.number().int().nonnegative(),
  settings: settingsSchema,
  stats: statsSchema,
  /** Defaulted so a profile written before the welcome journey still loads. */
  welcome: welcomeSchema.default(WELCOME_FRESH),
  /** The player's own height and build, seeded from the character they pick. */
  build: buildSchema.default(DEFAULT_BUILD),
});
export type PersistedProfile = z.infer<typeof persistedSchema>;

/** XP needed to clear a level. Flat for now; the curve lands with progression. */
export const XP_PER_LEVEL = 1000;

const DEFAULTS: PersistedProfile = {
  name: '',
  characterId: DEFAULT_CHARACTER_ID,
  personality: DEFAULT_PERSONALITY_ID,
  created: false,
  coinsMinor: 0,
  level: 1,
  xp: 0,
  settings: {
    soundVolume: 0.8,
    musicVolume: 0.5,
    muted: false,
    quality: 'auto',
    reducedMotion: false,
  },
  stats: { daysSurvived: 0, choresDone: 0, rentPaid: 0, snacksStolen: 0 },
  welcome: WELCOME_FRESH,
  build: DEFAULT_BUILD,
};

function read(): PersistedProfile {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    // Private browsing on iOS can refuse storage entirely. Play on anyway.
    return DEFAULTS;
  }
  if (raw === null) return DEFAULTS;
  try {
    const parsed: unknown = JSON.parse(raw);
    const result = persistedSchema.safeParse(parsed);
    return result.success ? result.data : DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}

function write(profile: PersistedProfile): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Storage full or blocked. The session still works; it just will not
    // survive a reload, which is better than losing the game to an exception.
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
    build: store.build,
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
