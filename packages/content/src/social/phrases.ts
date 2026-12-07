/**
 * The phrasebook: everything one player may say to another.
 *
 * There is no free text field in this game, and that is a decision, not a
 * gap. Two strangers who can type anything at each other need moderation,
 * reporting, appeals and an adult reading the queue before the first word is
 * sent; a fixed list needs none of that and still lets two raccoons have a
 * conversation. `docs/FEEL.md` section 12 asks for the safe version first,
 * said out loud. This is it.
 *
 * What that buys, concretely: nothing a player writes ever reaches another
 * player, so there is no channel for abuse, no personal detail to leak, no
 * link to follow and nothing to translate. What it costs: you cannot say
 * something that is not on the list.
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
