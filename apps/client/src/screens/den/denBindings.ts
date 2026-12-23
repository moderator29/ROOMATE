/**
 * What each row of `DEN` is wired to.
 *
 * `DEN` says what the settings tree is; this says what each row does. They
 * are kept apart on purpose: the tree is content and may be reordered,
 * reworded or extended without touching a screen, and the screen renders
 * whatever it is handed. Nothing here draws anything.
 *
 * Three maps and a rule:
 *
 * - `SWITCH_KEYS` and `CHOICE_BINDINGS` tie a row to a field of the profile's
 *   settings, with the row's option ids translated to the stored value.
 * - `TARGETS` ties an `open` row to a screen or a sheet.
 * - `NOT_YET` names the rows nothing can answer for yet, and who owns the
 *   screen that will. A row in none of these fails `denBindings.test.ts`,
 *   so a row cannot be added to the tree and quietly ignored, and a row
 *   nothing can do is never drawn for a player to press.
 */

import {
  DEN,
  STICK_FEELS,
  STICK_LOOKS,
  STICK_MODES,
  STICK_SIZES,
  type DenRow,
} from '@roomate/content';
import type { Route } from '../../state/router.ts';
import { canSendCoin } from '../../state/sendCoin.ts';
import {
  GRAPHICS_QUALITIES,
  REACH_CHOICES,
  STICK_SIDES,
  TEXT_SIZES,
  type Settings,
} from '../../state/profile.ts';

/** The sheets the Den opens over itself, rather than a whole screen. */
export const DEN_SHEETS = ['handle', 'blurb', 'safety', 'credits'] as const;
export type DenSheet = (typeof DEN_SHEETS)[number];

export type DenTarget =
  | { readonly kind: 'route'; readonly route: Route }
  | { readonly kind: 'sheet'; readonly sheet: DenSheet };

/** Switch rows, by the settings field each one holds. */
export const SWITCH_KEYS = {
  music: 'music',
  sound: 'sound',
  haptics: 'haptics',
  reducedMotion: 'reducedMotion',
  nameplates: 'nameplates',
  lightsOut: 'lightsOut',
  nosyHints: 'nosyHints',
  nosyPlace: 'nosyPlace',
  nosyMoney: 'nosyMoney',
  nosyWork: 'nosyWork',
  nosyHistory: 'nosyHistory',
} as const satisfies Readonly<Record<string, keyof Settings>>;

export type SwitchRowId = keyof typeof SWITCH_KEYS;

export function switchKeyFor(id: string): keyof Settings | undefined {
  return id in SWITCH_KEYS ? SWITCH_KEYS[id as SwitchRowId] : undefined;
}

/**
 * A choice row, bound to one settings field.
 *
 * `values` maps the row's option ids, in the order `DEN` lists them, to the
 * values the store keeps, for drawing the current answer. `apply` writes
 * one: it is spelled out per row rather than cast, so the compiler checks
 * that a row can only write a value its field accepts — which is the bug
 * that lost a player's text size when the two spellings drifted apart.
 */
export interface ChoiceBinding {
  readonly key: keyof Settings;
  readonly values: Readonly<Record<string, string>>;
  readonly apply: (set: SetSetting, optionId: string) => void;
}

/** The store's own setter, as the rows are handed it. */
export type SetSetting = <K extends keyof Settings>(key: K, value: Settings[K]) => void;

/** The option ids of a row, as a map to themselves. */
function same<T extends string>(ids: readonly T[]): Readonly<Record<string, string>> {
  return Object.fromEntries(ids.map((id) => [id, id]));
}

export const CHOICE_BINDINGS: Readonly<Record<string, ChoiceBinding>> = {
  textSize: {
    key: 'textSize',
    values: same(TEXT_SIZES),
    apply: (set, id) => {
      const value = TEXT_SIZES.find((size) => size === id);
      if (value !== undefined) set('textSize', value);
    },
  },
  stickSide: {
    key: 'stickSide',
    values: same(STICK_SIDES),
    apply: (set, id) => {
      const value = STICK_SIDES.find((side) => side === id);
      if (value !== undefined) set('stickSide', value);
    },
  },
  stickMode: {
    key: 'stickMode',
    values: same(STICK_MODES),
    apply: (set, id) => {
      const value = STICK_MODES.find((one) => one === id);
      if (value !== undefined) set('stickMode', value);
    },
  },
  stickSize: {
    key: 'stickSize',
    values: same(STICK_SIZES),
    apply: (set, id) => {
      const value = STICK_SIZES.find((one) => one === id);
      if (value !== undefined) set('stickSize', value);
    },
  },
  stickFeel: {
    key: 'stickFeel',
    values: same(STICK_FEELS),
    apply: (set, id) => {
      const value = STICK_FEELS.find((one) => one === id);
      if (value !== undefined) set('stickFeel', value);
    },
  },
  stickLook: {
    key: 'stickLook',
    values: same(STICK_LOOKS),
    apply: (set, id) => {
      const value = STICK_LOOKS.find((one) => one === id);
      if (value !== undefined) set('stickLook', value);
    },
  },
  quality: {
    key: 'quality',
    values: same(GRAPHICS_QUALITIES),
    apply: (set, id) => {
      const value = GRAPHICS_QUALITIES.find((quality) => quality === id);
      if (value !== undefined) set('quality', value);
    },
  },
  whoCanSend: {
    key: 'whoCanSend',
    values: same(REACH_CHOICES),
    apply: (set, id) => {
      const value = REACH_CHOICES.find((reach) => reach === id);
      if (value !== undefined) set('whoCanSend', value);
    },
  },
  whoCanAsk: {
    key: 'whoCanAsk',
    values: same(REACH_CHOICES),
    apply: (set, id) => {
      const value = REACH_CHOICES.find((reach) => reach === id);
      if (value !== undefined) set('whoCanAsk', value);
    },
  },
};

/** The option id a stored value came from, for drawing the picker. */
export function optionIdFor(binding: ChoiceBinding, stored: string): string | undefined {
  return Object.keys(binding.values).find((id) => binding.values[id] === stored);
}

/** Where an `open` row goes, by the `goes` name the tree gives it. */
export const TARGETS: Readonly<Record<string, DenTarget>> = {
  handle: { kind: 'sheet', sheet: 'handle' },
  blurb: { kind: 'sheet', sheet: 'blurb' },
  safety: { kind: 'sheet', sheet: 'safety' },
  credits: { kind: 'sheet', sheet: 'credits' },
  wardrobe: { kind: 'route', route: 'wardrobe' },
  mileposts: { kind: 'route', route: 'mileposts' },
  spin: { kind: 'route', route: 'spin' },
  /*
   * The money screens. These sat in `NOT_YET` as "the money lane's screen"
   * while that lane landed in the same tree, so the Den quietly removed four
   * rows that led somewhere the whole time.
   */
  jar: { kind: 'route', route: 'jar' },
  trail: { kind: 'route', route: 'trail' },
  stash: { kind: 'route', route: 'stash' },
  papers: { kind: 'route', route: 'papers' },
};

export function targetFor(goes: string | undefined): DenTarget | undefined {
  return goes === undefined ? undefined : TARGETS[goes];
}

/** `do` rows, each one a thing that happens once. */
export const DO_ROW_IDS = ['hints', 'wipe'] as const;
export type DoRowId = (typeof DO_ROW_IDS)[number];

export function isDoRow(id: string): id is DoRowId {
  return (DO_ROW_IDS as readonly string[]).includes(id);
}

/**
 * A `read` row states a fact, and `reads` says which. The row carries the
 * name; this is the list the Den can answer, so a row asking for one it
 * cannot answer is caught by the test rather than drawn with a blank beside
 * it.
 */
export const READABLE = ['version', 'handle', 'daysPlayed', 'level'] as const;
export type Readable = (typeof READABLE)[number];

export function isReadable(reads: string | undefined): reads is Readable {
  return reads !== undefined && (READABLE as readonly string[]).includes(reads);
}

/**
 * Rows the Den does not draw yet, and why.
 *
 * Not filler and not a promise on screen: a row in here is left out of the
 * rendered tree entirely, so nothing a player can press fails to answer.
 * The reason is for us, and the test keeps this list honest — a row that
 * gains a screen must leave this map in the same change.
 */
export const NOT_YET: Readonly<Record<string, string>> = {
  standing: 'Standing work arrives with the lane that makes a raccoon earn.',
  blocked: 'Blocking arrives with the send flow that can block somebody.',
  'den-book': 'Nobody came before yet. The den book arrives with lineage.',
  whatsNew: 'There is no shipped version to have changed since.',
  signOut: 'There are no accounts to sign out of yet.',
  nosySmarter:
    'Smarter answers need a language-model key on the server. Lane 24 wires it when the key exists.',
  nosyClear:
    "The history lives in Lane 24's sheet and is cleared there, so it lands with the sheet.",
};

/**
 * Sections drawn only while the thing they set is in the game.
 *
 * Nosy's switches are real settings from the day they are stored, but a
 * player who has never met Nosy has nothing to switch: the section appears
 * when Lane 24 fills the HUD's `nosy` slot.
 */
export interface DenPresence {
  readonly nosy: boolean;
}

const ONLY_WITH: Readonly<Record<string, keyof DenPresence>> = { nosy: 'nosy' };

/** Settings about who may send or ask: nothing to set while nobody can. */
const SENDING_ROWS: ReadonlySet<string> = new Set(['whoCanSend', 'whoCanAsk']);

/** Whether this row can be drawn for a player today. */
export function isWired(row: DenRow): boolean {
  if (row.id in NOT_YET) return false;
  if (SENDING_ROWS.has(row.id) && !canSendCoin()) return false;
  switch (row.kind) {
    case 'switch':
      return switchKeyFor(row.id) !== undefined;
    case 'choice':
      return row.id in CHOICE_BINDINGS;
    case 'open':
      return targetFor(row.goes) !== undefined;
    case 'do':
      return isDoRow(row.id);
    case 'read':
      return isReadable(row.reads);
  }
}

/** The tree as the Den draws it: every section that has a row left in it. */
export function wiredDen(present: DenPresence): readonly {
  readonly id: string;
  readonly title: string;
  readonly note?: string;
  readonly rows: readonly DenRow[];
}[] {
  return DEN.map((section) => ({
    id: section.id,
    title: section.title,
    ...(section.note === undefined ? {} : { note: section.note }),
    rows: section.rows.filter(isWired),
  })).filter((section) => {
    const needs = ONLY_WITH[section.id];
    return section.rows.length > 0 && (needs === undefined || present[needs]);
  });
}
