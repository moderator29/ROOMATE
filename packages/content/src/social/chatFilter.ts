// guard: this file names forbidden words in order to forbid them.
/**
 * The word filter's list.
 *
 * A first floor, not a finished moderation system, and said so: it catches
 * the common insults and slurs in plain and lightly disguised spellings
 * (the server folds digits that stand in for letters, repeated letters and
 * separators before it looks). It will miss things. What is behind it when
 * it does is the mute and the report, one tap from every bubble, and the
 * report carries the sender's last few lines so a person reading the queue
 * sees what was said.
 *
 * Stems, not whole words: a stem matches at the start of a word, so one
 * entry covers its plural and its -ing. Kept short on purpose so a stem
 * cannot sit inside an ordinary word — `ass` is not here because it is the
 * start of `assume`.
 *
 * Replace with a maintained list before the game opens to strangers at
 * scale. `docs/ideas/ARCHIVE-2026-12-14.md` has the item.
 */
export const CHAT_BLOCKED_STEMS: readonly string[] = [
  'fuck',
  'fuk',
  'shit',
  'cunt',
  'bitch',
  'bastard',
  'dick',
  'pussy',
  'whore',
  'slut',
  'wank',
  'twat',
  'asshole',
  'arsehole',
  'motherf',
  'nigg',
  'fag',
  'retard',
  'spastic',
  'tranny',
  'kys',
  'killyourself',
  'rape',
  'nazi',
];
