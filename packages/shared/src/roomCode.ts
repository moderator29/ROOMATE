/**
 * Room codes.
 *
 * Four letters, spoken down a phone or typed by a thumb, so the alphabet is
 * curated rather than A-Z:
 *
 * - **Consonants only.** With no vowels a code cannot accidentally spell a
 *   word, rude or otherwise, in any language that needs them.
 * - **No look-alikes.** I, O and Q are out (1/l, 0, and O), and so are the
 *   vowels that would have carried them.
 * - **Y is out**: it reads as a vowel in too many languages for a global game.
 *
 * That leaves 19 letters and 19^4 = 130,321 codes, which is far more than a
 * the game needs and short enough to read aloud. A small deny list removes the
 * handful of consonant skeletons that still read as something unpleasant.
 */

export const ROOM_CODE_ALPHABET = 'BCDFGHJKLMNPRSTVWXZ';
export const ROOM_CODE_LENGTH = 4;

/**
 * Consonant skeletons that read as profanity or slurs without their vowels.
 * A code containing any of these is thrown away and another one minted.
 */
const DENIED_FRAGMENTS: readonly string[] = [
  'FCK',
  'FK',
  'SHT',
  'CNT',
  'DCK',
  'CCK',
  'PSS',
  'TWT',
  'WNK',
  'SLT',
  'NGR',
  'NGG',
  'FGT',
  'JZZ',
  'KKK',
  'PRN',
  'RPE',
  'TTS',
  'BTCH',
  'BCH',
  'HTLR',
  'NZ',
];

/** True when the code is four letters from the alphabet and reads as nothing. */
export function isUsableRoomCode(code: string): boolean {
  if (code.length !== ROOM_CODE_LENGTH) return false;
  for (const letter of code) {
    if (!ROOM_CODE_ALPHABET.includes(letter)) return false;
  }
  if (DENIED_FRAGMENTS.some((fragment) => code.includes(fragment))) return false;
  // BBBB reads as a mistake rather than a code.
  if (new Set(code).size === 1) return false;
  return true;
}

/**
 * Mint a code with the random source given, so the server can use crypto and a
 * test can use a seeded source. `random` returns a number in [0, 1).
 */
export function mintRoomCode(random: () => number): string {
  for (let attempt = 0; attempt < 64; attempt += 1) {
    let code = '';
    for (let i = 0; i < ROOM_CODE_LENGTH; i += 1) {
      const index = Math.min(
        ROOM_CODE_ALPHABET.length - 1,
        Math.floor(random() * ROOM_CODE_ALPHABET.length),
      );
      code += ROOM_CODE_ALPHABET[index];
    }
    if (isUsableRoomCode(code)) return code;
  }
  // Every attempt landed on a denied code, which needs a broken random source.
  throw new Error('Could not mint a room code');
}

/** What the player typed, cleaned up: upper case, letters only, four long. */
export function normaliseRoomCode(input: string): string {
  return input
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, ROOM_CODE_LENGTH);
}
