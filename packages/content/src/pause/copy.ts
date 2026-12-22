/**
 * Every word the pause screen says.
 *
 * Its own table beside the data it describes, the way work, transit and life
 * each keep theirs. Pause is where a player who is lost finds out what the
 * game wants from them, so these lines are held to a harder rule than most:
 * each one states a fact the player can act on, never a mood.
 *
 * House style: twelve words or fewer, no currency symbol, no emoji, no
 * country, and never a sentence assembled in a screen out of two ids and a
 * number. Singular lines get their own id, because "1 days" is not English.
 */

export const PAUSE_COPY = {
  /* ---------------------------------------------------------- the screen */
  'pause.title': 'Paused',
  'pause.open': 'Pause',
  'pause.resume': 'Back to it',
  'pause.lead': 'Where you stand, and everywhere you can go.',

  /* -------------------------------------------------------------- the rent */
  'pause.rent.title': 'The rent',
  'pause.rent.due': 'Due in {days} days',
  'pause.rent.due.one': 'Due tomorrow',
  'pause.rent.due.today': 'Due today',
  'pause.rent.late': 'Late. The landlord has noticed.',
  'pause.rent.jar': 'House jar',
  'pause.rent.short': 'Still to find',
  'pause.rent.covered': 'Covered. The jar can take it.',
  'pause.rent.meter': 'Towards the rent',
  'pause.rent.go': 'Open the Jar',

  /* -------------------------------------------------------------- the day */
  'pause.today.title': 'Due today',
  'pause.today.none': 'Nothing is owed today. Rare. Enjoy it.',
  'pause.today.due': 'By day {day}',
  'pause.today.progress': 'Done so far',
  'pause.today.go': 'See the week',

  /* ------------------------------------------------- what to do next */
  'pause.next.title': 'If you are stuck',
  'pause.next.chores': 'Do a chore. The sink is the usual suspect.',
  'pause.next.clean': 'The flat is a state. Tidy something.',
  'pause.next.need': '{need} is low. Sort that before anything else.',
  'pause.next.rent': 'Take a shift. The rent will not pay itself.',
  'pause.next.none': 'Nothing is burning. Go and enjoy the flat.',

  /* ------------------------------------------------------------- the flat */
  'pause.flat.title': 'Who lives here',
  'pause.flat.alone': 'Nobody else is home. Enjoy the quiet.',
  'pause.flat.go': 'See the flat',

  /* --------------------------------------------------------- where to go */
  'pause.ways.title': 'Everywhere you can go',

  /* ------------------------------------------------------------ the rest */
  'pause.settings': 'Settings',
  'pause.hide': 'Hide the buttons',
  'pause.places': 'Places',
  'pause.nosy': 'Ask Nosy',
  'pause.help': 'How to play',
  'pause.help.back': 'Back to the menu',
  /*
   * The tour. It used to stand between Play and the flat, eleven cards
   * deep; it is an offer now, where somebody who wants it will look.
   */
  'pause.tour': 'Show me around',
  'pause.tour.note': 'The whole game, one card at a time.',
  'pause.leave': 'Leave the flat',
  'pause.note': 'The flat keeps running while you are away. So does the rent.',
} as const;

export type PauseCopyId = keyof typeof PAUSE_COPY;

export type PauseCopyVars = Readonly<Record<string, string | number>>;

/** One line, with its placeholders filled. The only way pause speaks. */
export function tp(id: PauseCopyId, vars?: PauseCopyVars): string {
  const line = PAUSE_COPY[id];
  if (vars === undefined) return line;
  return line.replace(/\{(\w+)\}/g, (whole, key: string) => {
    const value = vars[key];
    return value === undefined ? whole : String(value);
  });
}
