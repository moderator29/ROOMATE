/**
 * The phrasebook: the quick lines one player may say to another.
 *
 * It was the only way to talk until 9 December 2026, when the founder
 * asked for typed messages and voice notes as well (`docs/DECISIONS.md`,
 * that date, records the floor that came with them). The phrasebook stays
 * as the quick lines in the chat sheet, and it is still the one channel no
 * setting turns off: it carries an id, never words, so nothing unkind can
 * travel on it, nothing personal can leak through it, and it needs no
 * translation.
 *
 * Ids go on the wire; the words never do. `packages/shared` holds the same
 * ids as a literal list, because the wire contract may not depend on content
 * data, and `social.test.ts` fails if the two ever drift apart.
 *
 * House style: twelve words or fewer, no emoji, no country, no currency
 * symbol, and nothing that reads as an instruction to leave the game.
 */

/** Which bundle a line belongs to, so the sheet can group them. */
export type PhraseGroupId = 'hello' | 'asking' | 'answering' | 'money' | 'parting';

export interface PhraseDef {
  readonly id: string;
  /** What the raccoon says, word for word. */
  readonly line: string;
  readonly group: PhraseGroupId;
}

export interface PhraseGroupDef {
  readonly id: PhraseGroupId;
  /** The heading over the group. Two words at most. */
  readonly title: string;
}

export const PHRASE_GROUPS: readonly PhraseGroupDef[] = [
  { id: 'hello', title: 'Hello' },
  { id: 'asking', title: 'Asking' },
  { id: 'answering', title: 'Answering' },
  { id: 'money', title: 'Money' },
  { id: 'parting', title: 'Parting' },
];

export const PHRASES: readonly PhraseDef[] = [
  { id: 'hi', line: 'Hello.', group: 'hello' },
  { id: 'new-here', line: 'I am new here.', group: 'hello' },
  { id: 'nice-flat', line: 'Good flat. Who cleans it?', group: 'hello' },

  { id: 'what-doing', line: 'What are you up to?', group: 'asking' },
  { id: 'need-hand', line: 'I could use a hand.', group: 'asking' },
  { id: 'where-work', line: 'Where do you find work?', group: 'asking' },
  { id: 'rent-day', line: 'Is your rent covered?', group: 'asking' },

  { id: 'yes', line: 'Yes.', group: 'answering' },
  { id: 'no', line: 'No.', group: 'answering' },
  { id: 'one-minute', line: 'Give me a minute.', group: 'answering' },
  { id: 'thanks', line: 'Thank you. Properly.', group: 'answering' },
  { id: 'no-worries', line: 'Any time.', group: 'answering' },

  { id: 'skint', line: 'I am completely skint.', group: 'money' },
  { id: 'can-spare', line: 'I can spare a bit.', group: 'money' },
  { id: 'paid-you-back', line: 'I will pay you back.', group: 'money' },

  { id: 'see-you', line: 'See you about.', group: 'parting' },
  { id: 'off-to-work', line: 'Off to earn the rent.', group: 'parting' },
];

/** One line by id, or undefined when a newer build sent an id this one lacks. */
export function phraseById(id: string): PhraseDef | undefined {
  return PHRASES.find((phrase) => phrase.id === id);
}

/** The lines in one group, in the order written. */
export function phrasesIn(group: PhraseGroupId): readonly PhraseDef[] {
  return PHRASES.filter((phrase) => phrase.group === group);
}
