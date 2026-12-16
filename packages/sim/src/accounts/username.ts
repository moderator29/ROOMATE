/**
 * Usernames: what makes one acceptable, the key that makes "Pebble" and
 * "pebble" the same name, and the free names offered when one is taken.
 *
 * Pure and deterministic. Randomness for suggestions comes in as `pick`, so
 * the server hands in a crypto source and a test hands in a fixed one. The
 * lists are data in `@roomate/content` (`accounts/usernames.ts`).
 */

import {
  BLOCKED_USERNAME_PARTS,
  BLOCKED_USERNAME_WORDS,
  RESERVED_USERNAMES,
  RESERVED_USERNAME_PARTS,
  USERNAME_FALLBACK_BASES,
  USERNAME_RULES,
  USERNAME_SUGGESTION_WORDS,
} from '@roomate/content';

/** Why a name cannot be had, in the order a player should fix them. */
export type UsernameProblem =
  'short' | 'long' | 'chars' | 'dots' | 'letter' | 'reserved' | 'blocked';

/** Every problem, for schemas that carry one over the wire. */
export const USERNAME_PROBLEMS: readonly UsernameProblem[] = [
  'short',
  'long',
  'chars',
  'dots',
  'letter',
  'reserved',
  'blocked',
];

/** The one form two names are compared in: trimmed and lower case. */
export function usernameKey(name: string): string {
  return name.trim().toLowerCase();
}

const LOOK_ALIKES: Readonly<Record<string, string>> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '8': 'b',
  '9': 'g',
};

/** Lower case, look-alike digits read as letters, separators gone. */
function folded(name: string): string {
  let out = '';
  for (const ch of usernameKey(name)) {
    if (ch === '_' || ch === '.') continue;
    out += LOOK_ALIKES[ch] ?? ch;
  }
  return out;
}

/** The pieces between separators and digits, each folded. */
function pieces(name: string): readonly string[] {
  return usernameKey(name)
    .split(/[_.0-9]+/)
    .filter((piece) => piece !== '');
}

function isBlocked(name: string): boolean {
  const whole = folded(name);
  if (BLOCKED_USERNAME_PARTS.some((part) => whole.includes(part))) return true;
  const words = new Set([whole, ...pieces(name)]);
  return BLOCKED_USERNAME_WORDS.some((word) => words.has(word));
}

function isReserved(name: string): boolean {
  const key = usernameKey(name);
  if (RESERVED_USERNAMES.includes(key)) return true;
  const whole = folded(name);
  if (RESERVED_USERNAMES.includes(whole)) return true;
  return RESERVED_USERNAME_PARTS.some((part) => whole.includes(part));
}

/** The first thing wrong with a name, or null when it may be had. */
export function usernameProblem(raw: string): UsernameProblem | null {
  const name = raw.trim();
  if (name.length < USERNAME_RULES.min) return 'short';
  if (name.length > USERNAME_RULES.max) return 'long';
  if (!USERNAME_RULES.allowed.test(name)) return 'chars';
  if (name.startsWith('.') || name.endsWith('.') || name.includes('..')) return 'dots';
  if (!/[A-Za-z]/.test(name)) return 'letter';
  if (isBlocked(name)) return 'blocked';
  if (isReserved(name)) return 'reserved';
  return null;
}

/**
 * What a typed name can be built on: allowed characters only, dots tidied,
 * short enough to leave room for a suffix. Empty when nothing usable is left
 * or the name is unkind, so suggestions never echo a blocked word back.
 */
export function suggestionBase(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/[^A-Za-z0-9_.]/g, '')
    .replace(/\.{2,}/g, '.')
    .replace(/^\.+|\.+$/g, '')
    .slice(0, USERNAME_RULES.max - 4)
    .replace(/\.+$/, '');
  if (cleaned.length < 2 || isBlocked(cleaned)) return '';
  return cleaned;
}

/** Returns an integer from 0 to `n - 1`. */
export type RandomIndex = (n: number) => number;

/**
 * Candidate names, in the order they should be offered, all valid and all
 * different by key. The caller asks which are free and keeps the first few.
 *
 * Built the way the big apps do it: the name with a number, with an
 * underscore, with one of the game's words; and when the name is unusable,
 * one of the game's own names with a number instead.
 */
export function usernameCandidates(raw: string, pick: RandomIndex, count = 12): readonly string[] {
  const typed = suggestionBase(raw);
  const base =
    typed !== '' && !isReserved(typed)
      ? typed
      : (USERNAME_FALLBACK_BASES[pick(USERNAME_FALLBACK_BASES.length)] ?? 'raccoon');
  const words = USERNAME_SUGGESTION_WORDS;
  const number = (digits: number): string => {
    const floor = 10 ** (digits - 1);
    return String(floor + pick(9 * floor));
  };
  const word = (): string => words[pick(words.length)] ?? 'den';

  const shapes: readonly (() => string)[] = [
    () => `${base}${number(2)}`,
    () => `${base}_${word()}`,
    () => `${base}.${number(2)}`,
    () => `${word()}.${base}`,
    () => `${base}_${number(3)}`,
    () => `the.${base}`,
    () => `${base}${number(3)}`,
    () => `${base}.${word()}`,
    () => `${base}_`,
    () => `its.${base}`,
    () => `${base}${number(4)}`,
    () => `${base}_${word()}${number(1)}`,
  ];

  const out: string[] = [];
  const seen = new Set<string>([usernameKey(raw)]);
  for (let round = 0; round < 3 && out.length < count; round += 1) {
    for (const shape of shapes) {
      if (out.length >= count) break;
      const name = shape();
      const key = usernameKey(name);
      if (seen.has(key) || usernameProblem(name) !== null) continue;
      seen.add(key);
      out.push(name);
    }
  }
  return out;
}
