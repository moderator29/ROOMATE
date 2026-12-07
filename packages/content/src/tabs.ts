/**
 * What each in-flat tab is, in one line, under its name in the sheet.
 *
 * These used to be jokes standing in for rooms that were "being built" —
 * "your pockets: one receipt, half a biscuit", "you are fourth of three".
 * Every one of those rooms was in fact built and working; the sheet simply
 * never opened them, so a player tapped a tab and got the joke back. The
 * founder found it on 2026-12-07 and was right to be angry: filler that
 * reads as finished copy is worse than filler that admits what it is,
 * because nobody goes back for it.
 *
 * So the rule these lines are held to: say what is actually behind the tab,
 * in words a player can act on. Nothing aspirational, nothing funny at the
 * cost of being true.
 */

export const FLAT_TAB_SUBTITLES: Readonly<Record<string, string>> = {
  shop: 'What the shops have in today.',
  inventory: 'Everything you own, and where it is.',
  map: 'Where you can go, and how far.',
  friends: 'The flat, and how you stand with them.',
  leaderboard: 'Who is pulling their weight this week.',
  events: 'What is on, and what is owed.',
};
