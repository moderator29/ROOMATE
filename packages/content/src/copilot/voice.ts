/**
 * Everything Nosy says, in one place.
 *
 * Nosy is the neighbour who knows everything and only minds your business
 * (`docs/design/COPILOT.md` §1). Twelve words or fewer a line. It answers
 * first and jokes second, and a joke never carries an amount: every figure
 * arrives through a slot filled from real data by the knowledge layer.
 *
 * Amounts come in already formatted (`formatCoins`), so this file never does
 * arithmetic and never holds a currency symbol.
 */

export const COPILOT_NAME = 'Nosy';

export const COPILOT_VOICE = {
  /* Not knowing, honestly. */
  dunno: "I don't know that one yet.",
  dunnoTry: 'Try one of these.',
  noSuchPlace: 'No such place round here.',
  didYouMean: (name: string): string => `Did you mean ${name}?`,
  notOpenYet: (name: string): string => `${name} is on the map, not open yet.`,

  /* Places. */
  placesIntro: 'Here is what is open round here.',
  placesOfKind: (count: number): string =>
    count === 1 ? 'One place for that.' : `${count} places for that.`,
  placesNone: 'Nothing like that round here yet.',
  placeFound: (name: string): string => `That is ${name}.`,
  placeYouAreHere: 'You are standing in it.',
  placesOpenNow: (count: number): string =>
    count === 1 ? 'One place open right now.' : `${count} places open right now.`,
  placesNoneOpen: 'Nothing like that is open right now.',
  shutNow: (opens: string): string => `Shut right now. Opens at ${opens}.`,
  openUntil: (closes: string): string => `Open now, until ${closes}.`,

  /* Money. Amounts in, never computed here. */
  moneyPrivate: 'You keep your money to yourself. Fair.',
  moneyGeneral: (rent: string, everyDays: number): string =>
    `Rent is ${rent} Coins every ${everyDays} days.`,
  balance: (amount: string): string => `You have ${amount} Coins.`,
  rentNext: (amount: string, day: number): string => `Rent is ${amount} Coins, due day ${day}.`,
  rentToday: (amount: string): string => `Rent is ${amount} Coins, due today.`,
  rentShort: (amount: string): string => `You are ${amount} Coins short.`,
  rentCovered: 'Rent is covered. Try not to celebrate loudly.',
  rentLate: (fee: string): string => `Miss it and there is a ${fee} Coin late fee.`,
  rentHow: 'Shifts pay rent. Odd jobs only keep you fed.',

  /* Work. */
  jobsIntro: 'Work on offer today.',
  jobsNow: 'On now, if you get there.',
  jobsNoneNow: 'Nothing is calling right now. These open later.',
  jobsOdd: 'No papers? Odd jobs never ask.',
  jobsPrivate: 'Here is the board. Your papers are your business.',

  /* Paying. */
  payHow: 'Walk to the counter, tap the action key, pick, confirm.',
  payWhere: (name: string): string => `${name} takes Coins at the counter.`,
  payConfirm: 'Nothing is paid until you confirm it.',

  /* Controls. */
  controlsIntro: 'Here is how.',

  /* Travel. */
  travelHow: 'Open the map, pick a place, then pick walk or cab.',
  travelCost: 'Walking is free. A cab costs Coins and still takes minutes.',
} as const;

/** The chips Nosy offers. Each is a question it can answer. */
export const COPILOT_SUGGESTIONS = {
  move: 'How do I move?',
  pay: 'How do I pay here?',
  rent: 'How do I make rent?',
  jobsNow: 'What work is on now?',
  eat: 'Where can I eat?',
  earn: 'How do I make Coins?',
} as const;

export type CopilotSuggestionId = keyof typeof COPILOT_SUGGESTIONS;
