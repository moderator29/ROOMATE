/**
 * Needs tuning. Five meters, 0 to 100, and higher is always better: a hunger
 * of 100 is a full raccoon, a hunger of 5 is one about to raid the fridge.
 * One direction for all five keeps every bar, threshold and complaint honest.
 *
 * The rules that use these live in `packages/sim/src/needs`.
 */

export type NeedKey = 'hunger' | 'energy' | 'hygiene' | 'social' | 'sanity';

export const NEED_KEYS: readonly NeedKey[] = ['hunger', 'energy', 'hygiene', 'social', 'sanity'];

export const NEEDS = {
  /** Where a raccoon starts the demo: fed, rested, a little starved of company. */
  start: { hunger: 82, energy: 76, hygiene: 70, social: 58, sanity: 80 },
  /**
   * Points lost per sim hour with nothing done about it. Chosen so a single
   * sim day pushes every meter into complaint range and hunger into trouble:
   * hunger empties in about 18 hours, energy wants a night's sleep, and
   * sanity only sags on its own.
   */
  decayPerHour: { hunger: 5.5, energy: 4, hygiene: 3.2, social: 2.6, sanity: 1.8 },
  /** Below this the raccoon complains. Below `criticalBelow` it costs you. */
  complainBelow: 25,
  criticalBelow: 10,
  /**
   * Every need in the critical band drags sanity down by this much per sim
   * hour on top of its own decay. A hungry, filthy raccoon loses its mind
   * faster than a merely hungry one.
   */
  sanityPenaltyPerCriticalNeed: 3,
  /** Meters never leave this range, whatever an interaction promises. */
  min: 0,
  max: 100,
} as const;

/**
 * The sound a meter makes when it crosses a line.
 *
 * One figure, `needLow`, played at pitch for the complaint band and lower
 * for the critical one, so the two crossings are told apart by ear without a
 * second sound to learn. A fifth down, roughly: lower than that and it reads
 * as a different instrument rather than the same alarm getting worse.
 */
export const NEED_ALERT = {
  /** Playback rate for the critical crossing, against 1 for the complaint one. */
  criticalRate: 0.74,
} as const;

/** One line a raccoon says when a meter drops into the complaint band. */
export const NEED_COMPLAINT: Readonly<Record<NeedKey, string>> = {
  hunger: 'My stomach is writing a strongly worded letter.',
  energy: 'I could sleep standing up. I may already be.',
  hygiene: 'I can smell myself. That is never a good sign.',
  social: 'I have started explaining my day to the fridge.',
  sanity: 'The wallpaper is making excellent points today.',
};

/** What it reads as on screen when a meter goes critical. */
export const NEED_CRITICAL: Readonly<Record<NeedKey, string>> = {
  hunger: 'Starving. Anything in the fridge counts as food now.',
  energy: 'Running on nothing. The sofa is winning.',
  hygiene: 'Properly grim. Even the plant moved away.',
  social: 'Lonely enough to answer a cold call.',
  sanity: 'Fraying. The flat is getting louder than it is.',
};

/** Label and bar colour token for each meter. One word each: it is a chip. */
export const NEED_DISPLAY: Readonly<
  Record<NeedKey, { readonly label: string; readonly token: string }>
> = {
  hunger: { label: 'Food', token: '--c-accent' },
  energy: { label: 'Energy', token: '--c-gold' },
  hygiene: { label: 'Clean', token: '--c-jade' },
  social: { label: 'Social', token: '--c-violet' },
  sanity: { label: 'Sanity', token: '--c-coral' },
};

/**
 * What the player sees. The founder's HUD board shows three meters — Health,
 * Hunger, Sanity — so the five needs are folded into three for display while
 * the full five keep driving the simulation and the wider game.
 *
 * Health is the average of energy and hygiene: a raccoon that sleeps and
 * washes is a healthy one. Hunger and Sanity pass straight through. Social
 * does not get a bar of its own on the board; it shows up as speech bubbles
 * and in the roommate panel, and it still drags on sanity when it runs dry.
 */
export type HudMeterKey = 'health' | 'hunger' | 'sanity';

export const HUD_METER_KEYS: readonly HudMeterKey[] = ['health', 'hunger', 'sanity'];

export interface HudMeterDef {
  readonly key: HudMeterKey;
  readonly label: string;
  /** The needs averaged to make it. One entry means it is that need. */
  readonly from: readonly NeedKey[];
}

/*
 * No colour here on purpose. A meter's colour belongs to the bar that draws
 * it: `NeedBar` keys its fill off the meter's own name, so Health is coral,
 * Hunger gold and Sanity blue on screen. This file used to declare a second
 * scheme — jade, gold, violet — that nothing read and that disagreed with
 * what ships, which is worse than no scheme at all.
 */
export const HUD_METERS: readonly HudMeterDef[] = [
  { key: 'health', label: 'Health', from: ['energy', 'hygiene'] },
  { key: 'hunger', label: 'Hunger', from: ['hunger'] },
  { key: 'sanity', label: 'Sanity', from: ['sanity'] },
];
