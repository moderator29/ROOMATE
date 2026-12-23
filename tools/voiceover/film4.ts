/**
 * Film 4, "The World" (`docs/films/world/script.md`): the raccoons show
 * their city, one delivery a line. The places' words are the game's own
 * (`packages/content/src/city/places.ts`, the brands and the first chapter).
 */

import type { VoiceJob } from './film3.ts';
import type { VoiceoverVoiceName } from '../../packages/content/src/index.ts';

function line(
  id: string,
  who: VoiceoverVoiceName,
  tag: string,
  words: string,
  maxSeconds: number,
  /** Another delivery, for a line whose first one did not serve. */
  ...again: VoiceJob['takes']
): VoiceJob {
  return { id, who, words, maxSeconds, takes: [`${tag} ${words}`, ...again] };
}

export const FILM4_LINES: readonly VoiceJob[] = [
  line(
    'F4-01',
    'boss',
    '[warmly]',
    'Slow is smooth. Smooth is fast. But living with these raccoons is never smooth.',
    7,
  ),
  line(
    'F4-02',
    'billpayer',
    '[deadpan]',
    'Flat 3B. Four raccoons, one kitchen, rent every week.',
    5,
  ),
  line('F4-03', 'boss', '[grandly]', 'We are one chair short.', 2),
  line('F4-04', 'freeloader', '[cheerful]', 'Nearly there.', 1.3),
  line('F4-05', 'boss', '[proudly]', 'Market Row. Shops below, flats above, raccoons in both.', 5),
  line(
    'F4-06',
    'billpayer',
    '[pleased]',
    'The market hall. Cheapest food in the city. Bring your own bag.',
    4.8,
  ),
  line(
    'F4-07',
    'billpayer',
    '[weary]',
    'He has a tab at the corner shop. Crisps, mostly. And one very sad candle.',
    5.5,
  ),
  line(
    'F4-08',
    'nightowl',
    '[excited]',
    'Fairlight Square. The bar never empties. I have checked. Nightly.',
    4.8,
  ),
  line('F4-09', 'gymbro', '[serious]', 'The Mend. I pulled a muscle opening a jar.', 3.8),
  line('F4-10', 'gymbro', '[quietly]', 'The jar won.', 1.5),
  line(
    'F4-11',
    'bosslady',
    '[impressed]',
    'The Overnight. Marble, a long desk, and a pool on the roof.',
    4.6,
  ),
  line('F4-12', 'freeloader', '[smug]', 'The minibar had opinions. We disagreed.', 3.8),
  line('F4-13', 'boss', '[impatient]', 'It is one chair. How hard can it be?', 3),
  line(
    'F4-14',
    'nightowl',
    '[dreamily]',
    'The Green. A lake, a bandstand, and boats that are bathtubs.',
    4.6,
  ),
  line('F4-15', 'nightowl', '[fondly]', 'The Damp Biscuit. Dunked with care since the leak.', 3.8),
  line('F4-16', 'boss', '[shouting]', 'The Ring Road. Traffic all night. We are most of it.', 4.6),
  line(
    'F4-17',
    'bosslady',
    '[crisply]',
    'Tower Quay. Glass towers, stone plazas. Even the air pays rent.',
    5,
  ),
  line(
    'F4-18',
    'nightowl',
    '[whispers]',
    'Twelfth floor. One bright room, a balcony, and the river.',
    4.4,
    { text: '[softly] Twelfth floor. One bright room, a balcony, and the river.', speed: 1.1 },
  ),
  line(
    'F4-19',
    'bosslady',
    '[briskly]',
    'Glasswharf. Every shop you need. Every shop you do not.',
    4.4,
  ),
  line('F4-20', 'bosslady', '[dry]', 'Walk in for socks. Walk out a new raccoon.', 3.6),
  line('F4-21', 'billpayer', '[deadpan]', 'Whatever it is, it is in aisle nine.', 2.8),
  line(
    'F4-22',
    'gymbro',
    '[hungry]',
    'Forkyard. Eight kitchens. One argument about where to sit.',
    4.6,
  ),
  line('F4-23', 'billpayer', '[sighs]', 'The Ninth Course. Small plates. Big bill.', 4),
  line('F4-24', 'gymbro', '[proudly]', 'Cars on turntables. I sat in one. I got dizzy.', 4.2),
  line('F4-25', 'boss', '[annoyed]', 'Riverside Central. The trains are on time. He is not.', 4.4),
  line('F4-26', 'boss', '[shocked]', 'It is a hundred and thirty metres!', 2.6),
  line('F4-27', 'boss', '[suspicious]', 'What is keeping you?', 1.8),
  line('F4-28', 'freeloader', '[innocent]', 'Nearly there.', 1.3),
  line('F4-29', 'nightowl', '[excited]', 'The airport. Your gate has moved. It always has.', 4.2),
  line('F4-30', 'freeloader', '[innocent]', 'It is hand luggage. It has four legs.', 3.6),
  line(
    'F4-31',
    'nightowl',
    '[whispers]',
    'Last winter, we all flew to the sun. Nobody talks about it.',
    4.8,
  ),
  line(
    'F4-32',
    'bosslady',
    '[contented]',
    'Gull Point. Sand, sea, and a bar that knows his name.',
    4.6,
  ),
  line(
    'F4-33',
    'nightowl',
    '[breathless]',
    'The harbour. The boats come in at four. So do I.',
    4.4,
  ),
  line(
    'F4-34',
    'bosslady',
    '[smug]',
    'Yacht Row. That one is mine. It does not know yet.',
    4.4,
    '[smug] Yot Row. That one is mine. It does not know yet.',
  ),
  line('F4-35', 'boss', '[shouting]', 'Where are you?', 1.6),
  line('F4-36', 'freeloader', '[relaxed]', 'Nearly there.', 1.5),
  line('F4-37', 'nightowl', '[whispers]', 'Fern Close. Even the hedges are quiet.', 3.6),
  line(
    'F4-38',
    'billpayer',
    '[nervously]',
    'Number nine. Neat as a ledger. The Landlord lives here. Walk faster.',
    5.4,
  ),
  line('F4-39', 'bosslady', '[admiring]', 'Chairs. Look at them. They match.', 3.2),
  line('F4-40', 'boss', '[singsong]', 'Dinner is on the table.', 1.8),
  line('F4-41', 'freeloader', '[mouth full]', 'Nearly there.', 1.5),
  line(
    'F4-42',
    'nightowl',
    '[delighted]',
    'Lampside. Live music, late food, and nobody has a bedtime.',
    4.6,
  ),
  line(
    'F4-43',
    'nightowl',
    '[excited]',
    'The Deep End. A club in the old baths. We dance in the pool.',
    4.8,
  ),
  line(
    'F4-44',
    'billpayer',
    '[tired]',
    'The inspector comes on the thirtieth. Broken, noisy, or behind on rent? We are all three.',
    6.6,
    {
      text: '[flatly] The inspector comes on the thirtieth. Broken, noisy, or behind on rent? We are all three.',
      speed: 1.15,
    },
  ),
  line('F4-45', 'boss', '[whispers]', 'Where is the chair?', 1.8),
  line('F4-46', 'freeloader', '[whispers]', 'Nearly there.', 1.6),
  line('F4-47', 'boss', '[warmly]', 'Your flat. Your roommates. Your problem.', 4.6),
  line('F4-48', 'nightowl', '[in awe]', 'One coast, one city, and rent everywhere.', 3.6),
  line('F4-49', 'billpayer', '[deadpan]', 'We have passed this bakery four times.', 2.8),
  line('F4-50', 'boss', '[proudly]', 'It is called the scenic route.', 2.4),
  line('F4-51', 'gymbro', '[laughing]', 'I could carry this car. We would be there by now.', 3.4),
];
