/**
 * Every line the Kerb shows, with a stable id.
 *
 * Its own table rather than more rows on `SHELL_COPY`, because transit is
 * its own area of the game and four lanes are editing that file at once.
 * The rules are the same: twelve words or fewer on a line in game, no
 * currency symbol anywhere, no "coming soon", no emoji, and nothing that
 * reads as another game's screen.
 *
 * Amounts arrive already formatted, through `formatCoinsFull`.
 */

export const TRANSIT_COPY = {
  // The screen itself
  'kerb.title': 'The Kerb',
  'kerb.note': 'Stand at the kerb. Pick somewhere. Pick how.',
  'kerb.here': 'You are at {place}',
  'kerb.where.heading': 'Where to',
  'kerb.how.heading': 'How you get there',
  'kerb.back': 'Go back',

  // The three ways
  'kerb.walk.label': 'Walk',
  'kerb.walk.line': 'Free, always. Takes {minutes} minutes.',
  'kerb.walk.line.one': 'Free, always. Takes a minute.',
  'kerb.flag.label': 'Flag',
  'kerb.flag.line': 'One car, door to door. Waits {wait} seconds.',
  'kerb.loop.label': 'the Loop',
  'kerb.loop.line': 'Shared, one fare, every {headway} minutes.',

  // The quote, before anything is agreed
  'kerb.quote.heading': 'Before you get in',
  'kerb.quote.fare': '{fare} coins',
  'kerb.quote.band': '{band}, so the fare is {factor} of plain',
  'kerb.quote.plain': 'Plain fare, no busy-hour factor',
  'kerb.quote.distance': '{metres} m, about {minutes} minutes',
  'kerb.quote.distance.one': '{metres} m, about a minute',
  'kerb.quote.agreed': 'This is what you pay. Nothing is added.',
  'kerb.quote.after': 'Leaves you {left} coins',
  /* The purse, on the sheet, so the coins are watched out rather than found
     missing later. `docs/FEEL.md` §8. */
  'kerb.jar': 'In the Jar',
  'kerb.quote.free': 'Costs nothing',
  'kerb.quote.confirm': 'Agree and hail',
  'kerb.quote.confirmLoop': 'Agree and wait',
  'kerb.quote.cancel': 'Not now',

  // The timetable
  'kerb.loop.timetable': 'Next three from this kerb',
  'kerb.loop.due': 'Due in {minutes} minutes',
  'kerb.loop.at': '{time}',
  'kerb.loop.stops': '{count} stops from here',
  'kerb.loop.stops.one': 'The next kerb along',

  // Waiting, riding, arriving
  'kerb.wait.heading': 'On its way',
  'kerb.wait.flag': 'A Flag car is coming. {seconds} seconds.',
  'kerb.wait.flag.one': 'A Flag car is coming. One second.',
  'kerb.wait.loop': 'The Loop is coming. {seconds} seconds.',
  'kerb.wait.loop.one': 'The Loop is coming. One second.',
  'kerb.wait.cancel': 'Give up and walk',
  'kerb.board.heading': 'It is here',
  'kerb.board.line': 'Pulled in at the kerb. {fare} coins, as agreed.',
  'kerb.board.action': 'Get in',
  'kerb.ride.heading': 'Going to {place}',
  'kerb.ride.line': 'Door shut, {fare} coins paid. The Row goes past.',
  'kerb.ride.skip': 'Skip ahead',
  'kerb.arrived.heading': 'You are at {place}',
  'kerb.arrived.line': 'Paid {fare} coins. {left} left in the Jar.',
  'kerb.arrived.walked': 'You walked it. It cost you nothing.',
  'kerb.arrived.done': 'Get out here',
  'kerb.arrived.again': 'Go somewhere else',

  // Honest refusals, each with a way forward
  'kerb.refuse.short': 'Not enough coins for that fare. Walking is free.',
  'kerb.refuse.hours': 'No Flag runs at this hour. The Loop or walk.',
  'kerb.refuse.loopHours': 'The Loop has stopped for the night. Flag or walk.',
  'kerb.refuse.near': 'That is close enough to walk. Save the coins.',
  'kerb.refuse.nowhere': 'Nothing runs there yet. Pick another kerb.',
  'kerb.refuse.here': 'You are already standing there.',
  'kerb.refuse.none': 'Pick somewhere first, then pick how.',

  // What the Jar's Trail calls a fare, once it is paid.
  'kerb.ledger': '{service} to {place}',

  // The forecourt: browse, look one over, buy it, and where it then is.
  'yard.title': 'The Short Lease',
  'yard.note': 'Everything on the forecourt. Nothing is hidden from you.',
  'yard.filter.all': 'All',
  'yard.filter.bike': 'Bikes',
  'yard.filter.car': 'Cars',
  'yard.filter.van': 'Vans',
  'yard.offers.heading': 'On the forecourt',
  'yard.owned.heading': 'Yours',
  'yard.owned.none': 'Nothing in your name yet.',
  'yard.owned.noneline': 'Buy one and it waits at your own front door.',
  'yard.owned.line': 'Bought on day {day}. At the kerb outside Number 14.',
  'yard.look': 'Look it over',
  'yard.price': 'Asking price',
  'yard.size.small': 'Small',
  'yard.size.medium': 'Middling',
  'yard.size.large': 'Large',
  'yard.buy': 'Buy it',
  'yard.confirm.heading': 'Buy it?',
  'yard.confirm.line': 'It costs {price}. You would have {left} left.',
  'yard.confirm.yes': 'Yes, buy it',
  'yard.confirm.no': 'Not yet',
  'yard.buying': 'Paying',
  'yard.bought.heading': 'It is yours',
  'yard.bought.line': 'Paid {price}. It stands at the kerb outside Number 14.',
  'yard.bought.left': '{left} left in the Jar.',
  'yard.bought.done': 'Back to the forecourt',
  'yard.earn': 'Find work and come back',
  /* The half of the look-sheet a tablet has room for and a phone does not.
     Every line is a fact the dealer already knows: where it would stand,
     what it would be worth back, and how much room is left on the kerb. */
  'yard.keep.heading': 'If you took it',
  'yard.keep.kerb': 'It would stand at the kerb outside Number 14.',
  'yard.keep.back': 'The Short Lease would buy it back for {back}.',
  'yard.keep.room': 'You keep {kept} of {limit}. Room for one more.',
  'yard.keep.full': 'You keep {kept} of {limit}. One would have to go.',
  'yard.keep.left': '{left} left in the Jar after it.',
  'yard.failed': 'That did not go through. Nothing was taken.',
  'yard.retry': 'Try again',

  // Selling one back. The dealer takes a share; it is said before you agree.
  'yard.sell': 'Sell it back',
  'yard.sell.heading': 'Sell it back?',
  'yard.sell.line': 'The Short Lease pays {back}. You paid {paid}.',
  'yard.sell.yes': 'Yes, sell it',
  'yard.sell.no': 'Keep it',
  'yard.sold.heading': 'Sold',
  'yard.sold.line': 'The dealer paid {back}. Its space at the kerb is free again.',

  /* The two controls on the street: walking up to your own car, and getting
     back out of it. The note under Get out is either which car it is or the
     one thing you have to do first. */
  'drive.in': 'Get in',
  'drive.out': 'Get out',
  'drive.out.stop': 'Stop first',
  'drive.taken': 'Somebody else has the wheel.',
  'drive.brake': 'Brake',
  /* What he says on getting in (`GET_IN_GAGS`), thought rather than announced. */
  'drive.held.people': 'Somebody is crossing. After you.',
  'drive.held.vehicle': 'Nose to tail. Steer round it.',
  'drive.held.wall': 'That is a wall. Try reverse.',
  'drive.gag.horn': 'That was the horn.',
  'drive.gag.seat': 'Who drives this? A giraffe?',
  'drive.gag.mirror': 'Mirror. Seat. Snack. Go.',
  'drive.gag.belt': 'Belt on. Dignity off.',
  /* The read-out beside the pedal: a number and its unit, nothing else. */
  'drive.speed.unit': 'km/h',
  'drive.speed.label': 'Speed',

  // The traffic read-out on the harness. Developer tool, never a player.
  'kerb.traffic.count': '{count} moving',
} as const;

export type TransitCopyId = keyof typeof TRANSIT_COPY;

/** What a line's `{placeholders}` are filled with. */
export type TransitCopyVars = Readonly<Record<string, string | number>>;

/** Look up a Kerb line. The only way one of these reaches a screen. */
export function tt(id: TransitCopyId, vars?: TransitCopyVars): string {
  const line = TRANSIT_COPY[id];
  if (vars === undefined) return line;
  return line.replace(/\{(\w+)\}/g, (whole, key: string) => {
    const value = vars[key];
    return value === undefined ? whole : String(value);
  });
}
