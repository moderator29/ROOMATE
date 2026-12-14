/**
 * Every word the kitchen screens show, with a stable id.
 *
 * Same rule as the shell's own table: ROOMATE launches globally, so no
 * screen hard-codes a sentence. Twelve words or fewer on a line in game, no
 * currency symbol, no emoji, no filler.
 *
 * It is a table of its own rather than more lines in `copy.ts` because the
 * kitchen is one feature and one feature's words should arrive and leave
 * together.
 */

export const LARDER_COPY = {
  'larder.title': 'The Larder',
  'larder.hunger.label': 'How fed you are',
  'larder.tab.stock': 'Stock',
  'larder.tab.cook': 'Cook',
  'larder.tab.list': 'List',

  'larder.stock.heading': 'What is in',
  'larder.stock.slots': '{used} of {total} used',
  'larder.stock.empty.title': 'Nothing in the kitchen',
  'larder.stock.empty.line': 'Shopping goes on the shelf. Then it becomes dinner.',
  'larder.stock.bag.heading': 'Still in the bag',
  'larder.stock.bag.line': 'Put it away before it cooks itself.',
  'larder.stock.putaway': 'Put away',
  'larder.stock.putaway.all': 'Put all away',
  'larder.stock.portions': '{count} left',
  'larder.stock.fresh': 'Fresh',
  'larder.stock.turning': 'Use today',
  'larder.stock.spoiled': 'Gone off',
  'larder.stock.daysleft': '{days} days left',
  'larder.stock.dayleft': 'One day left',
  'larder.stock.eat': 'Eat',
  'larder.stock.bin': 'Bin it',
  'larder.stock.move': 'Move',
  'larder.full': 'No room. Eat something or move it.',
  'larder.putaway.done': '{name} put away.',
  'larder.putaway.all': '{count} things put away.',
  'larder.moved': '{name} moved to the {place}.',

  'larder.spoiled.heading': 'Something has turned',
  'larder.spoiled.line': '{count} things went off. {amount} down the drain.',
  'larder.spoiled.one': '{name} went off. {amount} wasted.',
  'larder.spoiled.clear': 'Clear it out',
  'larder.spoiled.cleared': 'Binned. {amount} gone.',

  'larder.cook.heading': 'What you can make',
  'larder.cook.needs': 'Needs {list}',
  'larder.cook.missing': 'Short of {list}',
  'larder.cook.makes': 'Makes {count} portions',
  'larder.cook.makesone': 'Makes one portion',
  'larder.cook.minutes': '{minutes} minutes',
  'larder.cook.start': 'Cook it',
  'larder.cook.running': 'Cooking',
  'larder.cook.noheat': 'No heat here. It will be plain.',
  'larder.cook.atcooker': 'Stand at the cooker to cook.',
  'larder.cook.done': '{name}, {grade}. {count} portions.',
  'larder.cook.doneone': '{name}, {grade}. One portion.',
  'larder.cook.close': 'Lovely',
  'larder.cook.empty.title': 'Nothing to cook yet',
  'larder.cook.empty.line': 'Buy a starch and two vegetables. That is dinner.',

  'larder.eat.done': '{name}. {hunger} back.',
  'larder.eat.full': 'Too full. It would be a waste.',
  'larder.eat.gone': 'That has turned. It goes in the bin.',

  'larder.list.heading': 'What to buy',
  'larder.list.line': 'Short for the pots you cook most.',
  'larder.list.empty.title': 'The kitchen is stocked',
  'larder.list.empty.line': 'Nothing short, nothing turning. Rare.',
  'larder.list.buy': 'Buy',
  'larder.list.bought': '{name}, in the bag.',
  'larder.list.for': 'For {name}',
  'larder.list.usefirst': 'Use first',
  'larder.list.days': 'About {days} days of food in.',
  'larder.list.day': 'About one day of food in.',
  'larder.list.hungry': 'No food in. That is a problem.',
} as const;

export type LarderCopyId = keyof typeof LARDER_COPY;

export type LarderVars = Readonly<Record<string, string | number>>;

/**
 * One line, with its holes filled.
 *
 * A hole that nobody fills is left as it is written rather than blanked: a
 * visible `{name}` in testing is a bug somebody fixes, an empty gap is one
 * nobody sees.
 */
export function larderText(id: LarderCopyId, vars: LarderVars = {}): string {
  const line: string = LARDER_COPY[id];
  return line.replace(/\{(\w+)\}/g, (whole, key: string) => {
    const value = vars[key];
    return value === undefined ? whole : String(value);
  });
}
