/**
 * What each raccoon's life is actually like, which is the whole point of
 * being dealt one rather than choosing one.
 *
 * Two dials, not a power level:
 *
 * - **`startCoinsMinor`** — what is in your pocket on day one. Rent is
 *   `coins(1200)`, so read every figure against that: the Banker starts
 *   with three quarters of a rent and the Student with less than a
 *   twelfth.
 * - **`expectation`** — how much the flat expects of you, 0 to 100. This is
 *   the counterweight, and it is what stops money being an advantage. The
 *   Boss starts rich *and* expected to cover everything, so a quiet week
 *   costs him standing the Freeloader never loses, because nobody ever
 *   expected the Freeloader to do anything.
 *
 * Rich and expected is not easier than broke and ignored. It is a different
 * problem, which is the founder's ruling of 10 December.
 *
 * **The rule the numbers obey: expectation never falls as money rises.**
 * Every extra Coin is bought with standing, across all eighteen and not
 * only across the rarity bands. That makes "nobody starts strictly easier
 * than anybody else" a property of the table rather than a hope about it,
 * and `spin.test.ts` checks it over every pair. Equal money with differing
 * expectation is allowed — that is two shapes of the same week. It is why
 * the Bill Payer, whose joke is that he always ends up paying, carries that
 * joke in his `harder` line and in his chore and rent hooks rather than in
 * a number that would make him the hardest life in the game by accident.
 *
 * **`harder` is mandatory and it is a test, not a label.** If you cannot
 * name what is harder about being this raccoon, it is a reward rather than
 * a role and it does not belong in the pool. `spin.test.ts` enforces that
 * every character in `SPIN_POOL` has one, and that it fits the card.
 *
 * `teaser` is the story shown on the locked picker, where a player can look
 * at a character they have not been dealt.
 */

import type { CharacterId } from '../characters.js';
import { coins } from '../money.js';

export interface LifeShape {
  readonly id: CharacterId;
  /** In your pocket on day one, in minor units. */
  readonly startCoinsMinor: number;
  /** What the flat expects of you, 0 to 100. The counterweight to money. */
  readonly expectation: number;
  /** What is harder about being this one. Mandatory. Twelve words or fewer. */
  readonly harder: string;
  /** What is easier, so the trade is legible. Twelve words or fewer. */
  readonly easier: string;
  /** Two short lines of story, for the roster. */
  readonly teaser: string;
}

export const LIVES: readonly LifeShape[] = [
  {
    id: 'boss',
    startCoinsMinor: coins(750),
    expectation: 92,
    harder: 'The flat expects you to cover everything, always.',
    easier: 'You start with more Coin than anyone.',
    teaser:
      'You did not ask to be in charge. You are in charge. Every bill finds your name on it eventually.',
  },
  {
    id: 'banker',
    startCoinsMinor: coins(900),
    expectation: 95,
    harder: 'They treat you as a cashpoint. Saying no costs you.',
    easier: 'The richest start in the flat, by a distance.',
    teaser:
      'You count other people money all day. At home they assume yours is theirs. The first no is the expensive one.',
  },
  {
    id: 'influencer',
    startCoinsMinor: coins(600),
    expectation: 85,
    harder: 'Nobody wants to live inside your camera.',
    easier: 'Things arrive free, and people know your face.',
    teaser:
      'The flat is content now. Your roommates have not agreed to this. The ring light goes on at seven.',
  },

  {
    id: 'cryptodegen',
    startCoinsMinor: coins(480),
    expectation: 78,
    harder: 'Your money moves while you sleep. Usually down.',
    easier: 'A good week pays the rent twice over.',
    teaser:
      'It is going to come back. It has to come back. You have told the flat it is coming back.',
  },
  {
    id: 'techbro',
    startCoinsMinor: coins(420),
    expectation: 74,
    harder: 'You automate chores badly, then own the mess.',
    easier: 'Good money, and nobody questions the hours.',
    teaser:
      'There is an app for the bins. You wrote it. It has not worked once, and you will not admit that.',
  },
  {
    id: 'gymbro',
    startCoinsMinor: coins(300),
    expectation: 60,
    harder: 'You eat for three and the larder knows it.',
    easier: 'You can carry anything, and you never get tired.',
    teaser:
      'You moved the sofa alone and told everyone. You have not touched a dish since you arrived.',
  },
  {
    id: 'nightowl',
    startCoinsMinor: coins(260),
    expectation: 52,
    harder: 'You are awake alone. The flat lives without you.',
    easier: 'Night work pays, and nobody queues for the shower.',
    teaser: 'Four in the morning is yours. So is the quiet. So, increasingly, is the loneliness.',
  },
  {
    id: 'musician',
    startCoinsMinor: coins(220),
    expectation: 48,
    harder: 'Practice is noise to everyone who is not you.',
    easier: 'A good night at a venue pays better than a shift.',
    teaser:
      'Midnight is when it finally sounds right. The wall is thin. The apology is already written.',
  },

  {
    id: 'billpayer',
    startCoinsMinor: coins(340),
    expectation: 70,
    harder: 'The bills are in your name. All of them.',
    easier: 'You always know exactly where the flat stands.',
    teaser:
      'You signed because somebody had to. Now every late payment is a thing you did, not a thing they did.',
  },
  {
    id: 'shopkeeper',
    startCoinsMinor: coins(300),
    expectation: 62,
    harder: 'Everyone has a tab. Nobody thinks it is real.',
    easier: 'You never go hungry and you hear everything first.',
    teaser:
      'You know what every raccoon on this street eats. You also know what each of them owes you.',
  },
  {
    id: 'cook',
    startCoinsMinor: coins(260),
    expectation: 55,
    harder: 'You feed the flat. The flat forgets to thank you.',
    easier: 'Hunger is never your problem, and you cook cheap.',
    teaser:
      'You taste everything first. It is a professional habit. It is also the only meal you get sitting down.',
  },
  {
    id: 'server',
    startCoinsMinor: coins(220),
    expectation: 46,
    harder: 'Your good hours are everyone else evening.',
    easier: 'Tips are quick money and you read people fast.',
    teaser:
      'You remember every face that ever stiffed you. You are perfectly pleasant to all of them.',
  },
  {
    id: 'caretaker',
    startCoinsMinor: coins(200),
    expectation: 44,
    harder: 'Everything broken in the building becomes yours.',
    easier: 'You can fix what others pay to have fixed.',
    teaser:
      'The lift has been going tomorrow for a month. You know exactly what is wrong with it. You need the part.',
  },
  {
    id: 'meterreader',
    startCoinsMinor: coins(190),
    expectation: 38,
    harder: 'You bring bad numbers to people you live beside.',
    easier: 'Steady work, and every door in the block opens.',
    teaser:
      'You come for the numbers. You stay for the gossip. The gossip is the better half of the job.',
  },
  {
    id: 'nurse',
    startCoinsMinor: coins(180),
    expectation: 36,
    harder: 'You come home empty after giving all day.',
    easier: 'Nothing in this flat frightens you any more.',
    teaser:
      'A double shift, then the stairs. You will still ask how everyone is before you sit down.',
  },
  {
    id: 'rider',
    startCoinsMinor: coins(160),
    expectation: 32,
    harder: 'Paid per drop, so a slow day is a thin one.',
    easier: 'You know the whole city and you move fast.',
    teaser:
      'Always two minutes away. Always. You have said it so often you have stopped hearing it.',
  },
  {
    id: 'student',
    startCoinsMinor: coins(90),
    expectation: 22,
    harder: 'No money, and three essays you have not started.',
    easier: 'Nobody expects you to have your life together.',
    teaser:
      'Rent is due, the essay is due, and the deadline you are taking seriously is neither of them.',
  },
  {
    id: 'freeloader',
    startCoinsMinor: coins(40),
    expectation: 15,
    harder: 'Almost nothing in your pocket, and no credit left.',
    easier: 'Nobody expects anything, so nothing is a betrayal.',
    teaser:
      'You eat what is there. You call it sharing. The flat has a different word and uses it behind your back.',
  },
];

/** The life shape for one raccoon. */
export function lifeOf(id: CharacterId): LifeShape {
  const found = LIVES.find((life) => life.id === id);
  if (found === undefined) throw new Error(`No life shape written for "${id}".`);
  return found;
}
