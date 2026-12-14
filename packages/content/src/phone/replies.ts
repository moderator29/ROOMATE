/**
 * What the cast texts back.
 *
 * A roommate answers a message in his own voice and about what was said: the
 * Boss turns everything into rent, the Bill-Payer into a bill, the
 * Freeloader into food. The topic is found from plain words in the message
 * (`REPLY_TOPIC_WORDS`), and a message about nothing in particular gets the
 * `other` line, which is still in character.
 *
 * Twelve words or fewer each, global (no country, currency or slang), and
 * never a sum of money: a joke never disguises an amount.
 */

export type ReplyTopic =
  'greet' | 'rent' | 'food' | 'mess' | 'thanks' | 'sorry' | 'plans' | 'question' | 'other';

/**
 * Words that mark a topic, checked in this order; the first topic with a
 * match wins. Whole words, lower case. `question` is not here: it is a
 * message that ends in a question mark and matched nothing else.
 */
export const REPLY_TOPIC_WORDS: readonly (readonly [ReplyTopic, readonly string[]])[] = [
  ['rent', ['rent', 'landlord', 'bill', 'bills', 'owe', 'pay', 'paid', 'money', 'coin', 'coins']],
  ['food', ['food', 'eat', 'hungry', 'fridge', 'dinner', 'lunch', 'breakfast', 'cook', 'snack']],
  ['mess', ['mess', 'messy', 'clean', 'dishes', 'tidy', 'bin', 'bins', 'smell', 'chores']],
  ['sorry', ['sorry', 'apologies', 'oops', 'my bad']],
  ['thanks', ['thanks', 'thank', 'cheers', 'ta']],
  ['plans', ['tonight', 'later', 'out', 'party', 'movie', 'game', 'come', 'coming', 'meet']],
  ['greet', ['hi', 'hey', 'hello', 'morning', 'evening', 'yo', 'sup', 'hiya']],
];

/** Lines by topic, for one voice. Every topic has at least two lines. */
export type ReplyBook = Readonly<Record<ReplyTopic, readonly string[]>>;

const BOSS: ReplyBook = {
  greet: ['Hello. Rent is still a thing.', 'Morning. I have a list.'],
  rent: ['Good. Rent talk is my favourite talk.', 'Pay on time and we stay friends.'],
  food: ['Label your food. I am watching the fridge.', 'Eat what you bought. Only that.'],
  mess: ['Finally, someone says it. Start with the kitchen.', 'Clean it before I write a rota.'],
  thanks: ['Noted. Gratitude does not pay rent, though.', 'You are welcome. Remember this.'],
  sorry: ['Apology accepted. Provisionally.', 'Fine. Do not make it a habit.'],
  plans: ['After the chores. Then we talk.', 'Only if the flat is tidy first.'],
  question: ['Good question. Ask me after rent day.', 'Depends. Is the bin out?'],
  other: ['Interesting. Anyway, rent.', 'I will add it to the agenda.'],
};

const BILLPAYER: ReplyBook = {
  greet: ['Hi. Did you leave the heating on?', 'Hey. The lights are off for a reason.'],
  rent: ['I made a spreadsheet. You will love it.', 'Every bill, split fairly. I checked twice.'],
  food: ['Cook in batches. It is cheaper.', 'The fridge door is not a window.'],
  mess: ['Hot water costs. Wash up cold, maybe?', 'I cleaned yesterday. Your turn.'],
  thanks: ['Of course. I logged it.', 'Anytime. Turn the tap off, though.'],
  sorry: ['It is fine. I will add it to the notes.', 'Accepted. The meter forgives nobody.'],
  plans: ['Is it free? Then yes.', 'Only if we walk. Taxis add up.'],
  question: ['Let me check the numbers first.', 'Short answer: it costs more than you think.'],
  other: ['Okay. Did you unplug the charger?', 'Sure. Lights off when you leave.'],
};

const FREELOADER: ReplyBook = {
  greet: ['Heyyy. Are you near a shop?', 'Hey you. Favourite roommate. Probably.'],
  rent: ['Rent? Never heard of her.', 'Can we talk about this tomorrow?'],
  food: ['Wait, there is food? Where?', 'I did not eat it. Allegedly.'],
  mess: ['The mess has character. Leave it.', 'I will clean after a quick nap.'],
  thanks: ['No worries. You owe me nothing. Yet.', 'Any time, legend.'],
  sorry: ['All good. Got any snacks?', 'Forgiven. Bring crisps.'],
  plans: ['I am in. Who is paying?', 'Yes. I will be late, though.'],
  question: ['No idea, honestly.', 'Ask the Boss. He knows things.'],
  other: ['Ha. Okay. Is there pizza?', 'Cool cool cool. Busy napping.'],
};

/** Anyone else in the flat: friendly, short, no gimmick. */
const EVERYONE: ReplyBook = {
  greet: ['Hey. All good?', 'Hello there.'],
  rent: ['Rent again? Already?', 'I will sort my share.'],
  food: ['Starving, honestly.', 'Save me some.'],
  mess: ['It is not that bad. Is it?', 'I will help after this.'],
  thanks: ['Any time.', 'No problem.'],
  sorry: ['Do not worry about it.', 'All forgotten.'],
  plans: ['Sounds good. Count me in.', 'Maybe. Let me see.'],
  question: ['Good question.', 'Not sure. You?'],
  other: ['Ha, okay.', 'Fair enough.'],
};

const BY_CHARACTER: Readonly<Record<string, ReplyBook>> = {
  boss: BOSS,
  billpayer: BILLPAYER,
  freeloader: FREELOADER,
};

/** The book a character answers from. */
export function replyBook(characterId: string): ReplyBook {
  return BY_CHARACTER[characterId] ?? EVERYONE;
}

/** Every book, for the tests that hold the copy rules. */
export const REPLY_BOOKS: readonly ReplyBook[] = [BOSS, BILLPAYER, FREELOADER, EVERYONE];
