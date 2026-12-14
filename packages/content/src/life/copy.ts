/**
 * Every word the life screens say.
 *
 * Its own table beside the data it describes, the way work and transit each
 * keep theirs: a tuning change and the sentence that explains it move in
 * one commit. Same mechanism as the shell's — an id, a line, and
 * `{placeholders}` filled from values — so the tables merge into one
 * translation file the day the game is translated, with no screen changing.
 *
 * Rules every line keeps: twelve words or fewer, no currency symbol, no
 * emoji, no country, nothing topical, and never a sentence assembled in a
 * screen out of two ids and a number. Singular lines get their own id,
 * because "1 days" is not English and a plural built in a screen cannot be
 * translated.
 */

export const LIFE_COPY = {
  /* ---------------------------------------------------------- the screen */
  'life.title': 'Life',
  'life.door': 'Life',

  /* ------------------------------------------------------------ keeping well */
  'life.well.title': 'Nothing wrong with you',
  'life.summary.label': 'How you are',
  'life.summary.ill': 'Under the weather',
  'life.well.line': 'Fed, rested, and no worse than usual.',
  'life.risk.heading': 'What is catching up with you',
  'life.risk.safe': 'Holding up fine',
  'life.risk.watch': 'Starting to tell on you',
  'life.risk.bad': 'You are about to go down with something',
  'life.risk.none': 'Nothing is working against you today.',
  'life.cause.hunger': 'Eating badly',
  'life.cause.hygiene': 'Not washing',
  'life.cause.energy': 'Never sleeping',
  'life.cause.flat': 'The state of the flat',
  'life.risk.fix': 'Fix one of these and it goes away.',

  /* -------------------------------------------------------------- a Spell */
  'life.spell.day.one': 'Day one of this',
  'life.spell.day': 'Day {day} of this',
  'life.stage.turns': 'Turns in about {hours} hours',
  'life.stage.turns.one': 'Turns within the hour',
  'life.care.need': 'Looked after {care} of {needed} times',
  'life.care.enough': 'Looked after. That is what turns it.',
  'life.helpers': 'Looking after you: {names}',
  'life.alone': 'Nobody has looked in on you yet.',
  'life.you.heading': 'What you can do',
  'life.others.heading': 'What the flat can do',
  'life.ending.heading': 'How it ended',
  'life.ending.done': 'Done',
  'life.ending.stuck': 'That stuck with: {names}',
  'life.ending.covered': 'The flat covered the rest. They mentioned it.',
  'life.away': 'Away from the flat',
  'life.burden.heading': 'While you are out of it',
  'life.burden.rent': 'Their rent share so far',
  'life.burden.chores': 'Chores nobody is doing',

  /* --------------------------------------------------------------- a night */
  'life.night.heading': 'Tonight',
  'life.night.who': 'Who is coming',
  'life.night.alone': 'Just you',
  'life.night.both': 'Both of them',
  'life.night.quote': 'Tonight comes to',
  'life.night.door': 'On the door',
  'life.night.round': 'A round for everybody',
  'life.night.ride': 'The ride home',
  'life.night.go': 'Go out',
  'life.night.going': 'Heading out',

  /* ------------------------------------------------------------- refusals */
  'life.no.money': 'Not enough in the jar for that night.',
  'life.no.coins': 'Not enough in the jar for that.',
  'life.no.busy': 'One thing at a time. Finish this first.',
  'life.no.stage': 'Not now. That is for later in this.',
  'life.no.done': 'You have already done that one.',
  'life.no.who': 'That is not yours to do.',
  'life.failed': 'That did not take.',
} as const;

export type LifeCopyId = keyof typeof LIFE_COPY;

export type LifeCopyVars = Readonly<Record<string, string | number>>;

/** One line, with its placeholders filled. The only way a life screen speaks. */
export function tl(id: LifeCopyId, vars?: LifeCopyVars): string {
  const line = LIFE_COPY[id];
  if (vars === undefined) return line;
  return line.replace(/\{(\w+)\}/g, (whole, key: string) => {
    const value = vars[key];
    return value === undefined ? whole : String(value);
  });
}
