/**
 * Every word the cat makes the game say.
 *
 * Its own table beside the data it describes, the way the kitchen and the
 * life chapters each keep theirs: a tuning change and the sentence that
 * explains it move in one commit, and the day the game is translated all
 * these tables merge into one file with no screen changing.
 *
 * Rules every line keeps: twelve words or fewer, no currency symbol, no
 * emoji, no country, no filler, and never a sentence assembled in a screen
 * out of two ids and a number. Singular lines get their own id, because
 * "1 jobs" is not English and a plural built in a screen cannot be
 * translated.
 *
 * The tone is the whole brief: the cat is funny and the flat suffers for it.
 * Nothing here is grim, nothing describes a distressed animal, and the worst
 * line in the table is that it has gone quiet.
 */

export const CAT_COPY = {
  /* ------------------------------------------------------------ the panel */
  'cat.title': 'The cat',
  'cat.owner': 'Belongs to {name}. Allegedly.',
  'cat.fed.full': 'Fed, and pretending otherwise.',
  'cat.fed.ok': 'Fed earlier. Will mention it again soon.',
  'cat.fed.asking': 'Hungry, and making that the whole flat problem.',
  'cat.fed.raiding': 'Hungry enough to go shopping by itself.',
  'cat.content.high': 'Settled. This is as good as it gets.',
  'cat.content.ok': 'Fine. Keeping an eye on the shelf.',
  'cat.content.bored': 'Bored. Something is about to go on the floor.',

  /* ---------------------------------------------------------- what it did */
  'cat.did.knocked': 'Something went off the shelf. On purpose.',
  'cat.did.broke': 'That one did not survive the floor. {amount} gone.',
  'cat.did.raided': 'It got into the larder. {amount} of food gone.',
  'cat.did.yowl': 'It woke the whole flat up. Again.',
  'cat.did.tray': 'The tray has been used. Noted by everybody.',
  'cat.did.shed': 'There is fur on everything soft again.',
  'cat.did.underfoot': 'It went under your feet. You nearly went over.',

  /* ------------------------------------------------------------- the tray */
  'cat.tray.fine': 'The tray is fine. Rare, and it will not last.',
  'cat.tray.full': 'The tray needs doing. The flat knows.',
  'cat.tray.bad': 'You can smell the tray from the corridor.',
  'cat.tray.cost': 'The tray is costing the flat {points} points of clean.',

  /* ----------------------------------------------------------- the poorly */
  'cat.poorly.title': 'It has gone quiet',
  'cat.poorly.line': 'Under the bed, gone quiet. Not like it.',
  'cat.poorly.fix': 'The vet sorts it today. Feeding it sorts it tomorrow.',
  'cat.poorly.mended': 'Back on the sofa, back on the shelf. Mended.',

  /* ---------------------------------------------------------------- jobs */
  'cat.jobs.heading': 'What the cat left for somebody',
  'cat.jobs.none': 'Nothing to clear up. Enjoy it.',
  'cat.jobs.count': '{count} jobs, and none of them yours.',
  'cat.jobs.one': 'One job, and it is not yours.',
  'cat.jobs.cleared': 'Done. Nobody will ever mention it.',
  'cat.jobs.share': 'You have done {done} of {total} of them.',

  /* -------------------------------------------------------------- shopping */
  'cat.shop.food': 'A bag of cat food. {count} feeds in it.',
  'cat.shop.litter': 'A bag of litter. {count} tray fills.',
  'cat.shop.week': 'Keeping it properly runs about {amount} a week.',
  'cat.food.out': 'No cat food in. It has noticed.',
  'cat.litter.out': 'No litter in. The tray cannot be done.',

  /* ------------------------------------------------------------- refusals */
  'cat.no.food': 'Nothing to feed it. The bag is empty.',
  'cat.no.litter': 'No litter in for it. Buy a bag.',
  'cat.no.coins': 'Not enough in the jar for the vet.',
  'cat.no.job': 'Nothing of that kind to clear up.',
  'cat.no.well': 'Nothing wrong with it. It is just like that.',
  'cat.no.busy': 'One thing at a time. Finish this first.',

  /* ------------------------------------------------------------ grievance */
  'cat.bond.cleaned': 'They noticed you doing the cat jobs.',
  'cat.bond.neglected': 'It is not your cat and you know it.',
  'cat.bond.left': 'Everybody walked past that tray all day.',
} as const;

export type CatCopyId = keyof typeof CAT_COPY;

export type CatCopyVars = Readonly<Record<string, string | number>>;

/**
 * One line, with its holes filled.
 *
 * A hole nobody fills is left as it is written rather than blanked: a
 * visible `{name}` in testing is a bug somebody fixes, an empty gap is one
 * nobody sees.
 */
export function catText(id: CatCopyId, vars: CatCopyVars = {}): string {
  const line: string = CAT_COPY[id];
  return line.replace(/\{(\w+)\}/g, (whole, key: string) => {
    const value = vars[key];
    return value === undefined ? whole : String(value);
  });
}
