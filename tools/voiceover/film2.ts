/**
 * Pitch film 2, "The City Never Sleeps" (`docs/pitch/VO-film2.md`): the 35
 * lines as the ElevenLabs tool reads them, two deliveries each. The words
 * are the shot list's own (`packages/content/src/film/pitch2.ts`); only the
 * delivery tags around them change between takes.
 */

import type { VoiceJob } from './film3.ts';
import type { VoiceoverVoiceName } from '../../packages/content/src/index.ts';

function line(
  id: string,
  who: VoiceoverVoiceName,
  words: string,
  maxSeconds: number,
  tags: readonly [string, string],
): VoiceJob {
  return { id, who, words, maxSeconds, takes: tags.map((tag) => `${tag} ${words}`) };
}

export const FILM2_LINES: readonly VoiceJob[] = [
  line('F2-01', 'boss', 'Plan. Market, train, club. Home by one.', 3.2, ['[brisk]', '[reading]']),
  line('F2-02', 'gymbro', 'Home by one is a lie.', 1.8, ['[smug]', '[smirking]']),
  line('F2-03', 'freeloader', 'Who is paying?', 1.2, ['[innocent]', '[sweetly]']),
  line('F2-04', 'billpayer', 'It is always me.', 1.6, ['[flat]', '[resigned]']),
  line('F2-05', 'freeloader', 'Is this a free sample?', 1.8, ['[hopeful]', '[mouth full]']),
  line('F2-06', 'nightowl', 'That is a whole coffee.', 1.8, ['[appalled]', '[shocked]']),
  line('F2-07', 'billpayer', 'Put it on my tab. Like everything.', 2.6, ['[sighs]', '[weary]']),
  line('F2-08', 'boss', 'Keep moving. The train is at eight.', 2.4, ['[loud]', '[commanding]']),
  line('F2-09', 'nightowl', 'Night time. Finally. My hours.', 2.6, ['[blissful]', '[contented]']),
  line('F2-10', 'boss', 'Train in four minutes. Run!', 2, ['[panicked]', '[shouting]']),
  line('F2-11', 'billpayer', 'Five singles, please.', 1.6, ['[tired]', '[polite]']),
  line('F2-12', 'freeloader', 'Make it four. I know a way.', 2, ['[sly]', '[whispering]']),
  line('F2-13', 'boss', 'That is the staff gate.', 1.6, ['[alarmed]', '[wide-eyed]']),
  line('F2-14', 'boss', 'Doors are closing. In!', 1.6, ['[shouting]', '[urgent]']),
  line('F2-15', 'gymbro', 'I am in. Mostly.', 1.6, ['[squeezed]', '[strained]']),
  line('F2-16', 'billpayer', 'Your bag is in. You are not.', 2, ['[deadpan]', '[dry]']),
  line('F2-17', 'billpayer', 'Is this seat free?', 1.4, ['[polite]', '[annoyed]']),
  line('F2-18', 'gymbro', 'It is taken. Leg day. The bag needs a rest.', 3.2, [
    '[smug]',
    '[proudly]',
  ]),
  line('F2-19', 'nightowl', 'Wake me at the club.', 1.8, ['[whispers]', '[sleepy]']),
  line('F2-20', 'boss', 'We are on the list.', 1.4, ['[confident]', '[smug]']),
  line('F2-21', 'billpayer', 'There is no list.', 1.4, ['[flat]', '[deadpan]']),
  line('F2-22', 'boss', 'There is always a list.', 1.6, ['[certain]', '[unbothered]']),
  line('F2-23', 'freeloader', 'I am the plus-one.', 1.4, ['[cheerful]', '[proudly]']),
  line('F2-24', 'billpayer', 'Plus one of who?', 1.4, ['[suspicious]', '[squinting]']),
  line('F2-25', 'freeloader', 'Yes.', 0.8, ['[cheerful]', '[happily]']),
  line('F2-26', 'gymbro', 'Dance-off. Winner never pays rent.', 2.6, ['[sings]', '[excited]']),
  line('F2-27', 'nightowl', 'You cannot beat a raccoon at night.', 2.4, ['[cool]', '[confident]']),
  line('F2-28', 'billpayer', 'Five waters. And a receipt.', 2, ['[prim]', '[formal]']),
  line('F2-29', 'boss', 'Group photo! Everybody in!', 1.8, ['[shouting]', '[excited]']),
  line('F2-30', 'boss', 'Everybody say rent!', 1.4, ['[beaming]', '[cheerful]']),
  line('F2-31', 'boss', 'Again. Without the dance.', 1.8, ['[cross]', '[annoyed]']),
  line('F2-32', 'gymbro', 'That was without the dance.', 1.8, ['[hurt]', '[sincere]']),
  line('F2-33', 'boss', 'Home by one. As planned.', 1.8, ['[proud] [yawning]', '[proudly]']),
  line('F2-34', 'gymbro', 'It is four.', 1, ['[smug]', '[dry]']),
  line('F2-35', 'freeloader', 'Same time tomorrow?', 1.4, ['[bright]', '[eager]']),
  line('F2-36', 'boss', 'Right. Who has the key?', 1.8, ['[tired]', '[suspicious]']),
  line('F2-40', 'freeloader', 'Do noodles count as a free sample?', 2.2, [
    '[hopeful]',
    '[sweetly]',
  ]),
  line('F2-41', 'billpayer', 'No.', 0.6, ['[flat]', '[deadpan]']),
  line('F2-37', 'freeloader', 'We had a plan. Not a key.', 1.8, ['[innocent]', '[cheerful]']),
  line('F2-38', 'freeloader', 'My tail!', 0.8, ['[yelps]', '[shouting]']),
  line('F2-39', 'billpayer', 'Why are you like this?', 1.4, ['[exasperated]', '[deadpan]']),
];

/**
 * The long cut (23 December 2026): the Night Owl, who slept through it, tells
 * the night over the pictures. N-09, N-25 and N-26 are said in the scenes.
 */
export const NIGHT_LINES: readonly VoiceJob[] = [
  line('N-01', 'nightowl', 'Best night of our lives. I remember every minute.', 3.6, [
    '[mischievously]',
    '[nostalgic]',
  ]),
  line(
    'N-02',
    'nightowl',
    'Slow is smooth. Smooth is fast. But living with these raccoons is never smooth.',
    6.5,
    ['[storytelling]', '[warmly]'],
  ),
  line(
    'N-03',
    'nightowl',
    'This is the Boss. The Boss has a plan. It never survives the stairs.',
    4.6,
    ['[dry]', '[amused]'],
  ),
  line('N-04', 'nightowl', 'The Bill-Payer. Tonight is on that card. So was last week.', 4, [
    '[dry]',
    '[amused]',
  ]),
  line('N-05', 'nightowl', 'The Freeloader. Came with nothing. Will leave with snacks.', 4, [
    '[dry]',
    '[amused]',
  ]),
  line('N-06', 'nightowl', 'Gym Bro. And the bag. Remember the bag.', 3.2, [
    '[conspiratorial]',
    '[dry]',
  ]),
  line('N-07', 'nightowl', 'And me, the Night Owl. I never miss a night.', 3.4, [
    '[proudly]',
    '[mischievously]',
  ]),
  line('N-08', 'nightowl', 'Market Row. Everything is for sale. Nobody agrees on the price.', 4.4, [
    '[storytelling]',
    '[amused]',
  ]),
  line('N-09', 'billpayer', 'That is a whole coffee.', 1.8, ['[deadpan]', '[appalled]']),
  line('N-10', 'nightowl', 'Then the mall. A whole floor of kitchens. I had the soup.', 4, [
    '[dreamily]',
    '[storytelling]',
  ]),
  line('N-11', 'nightowl', 'Fairlight Square. The lights come on, and nobody goes home.', 4, [
    '[in awe]',
    '[warmly]',
  ]),
  line(
    'N-12',
    'nightowl',
    'Riverside Central. A train to everywhere. We are late for all of them.',
    4.6,
    ['[storytelling]', '[amused]'],
  ),
  line('N-13', 'nightowl', 'Five tickets. Five. So I was there.', 3, [
    '[triumphant]',
    '[mischievously]',
  ]),
  line('N-14', 'nightowl', 'From the train you can see the whole city. I had the window.', 4, [
    '[dreamily]',
    '[warmly]',
  ]),
  line(
    'N-15',
    'nightowl',
    'The Deep End. It was the old baths. They let the water out, and the music in.',
    5,
    ['[conspiratorial]', '[storytelling]'],
  ),
  line('N-16', 'nightowl', 'Five waters. One of them was mine.', 2.6, [
    '[proudly]',
    '[mischievously]',
  ]),
  line('N-17', 'nightowl', 'At this point, I was dancing. Beautifully.', 3.2, [
    '[proudly]',
    '[dreamily]',
  ]),
  line('N-18', 'nightowl', 'The last train waits for nobody. It did take the bag.', 3.6, [
    '[dry]',
    '[amused]',
  ]),
  line('N-19', 'nightowl', 'Lost your friends? Open the map. There they are. With the bag.', 4.2, [
    '[helpfully]',
    '[amused]',
  ]),
  line(
    'N-20',
    'nightowl',
    'Larkhill. The Tech Bro lives in a glass house. No curtains. No secrets.',
    4.8,
    ['[conspiratorial]', '[amused]'],
  ),
  line('N-21', 'nightowl', 'The bag got the good chair.', 2, ['[dry]', '[amused]']),
  line(
    'N-22',
    'nightowl',
    'Three in the morning. The ward is up. The harbour is up. Lampside never sat down.',
    5.4,
    ['[softly]', '[in awe]'],
  ),
  line('N-23', 'nightowl', 'This city never sleeps. I respect that.', 3, ['[softly]', '[sincere]']),
  line('N-24', 'nightowl', 'No taxis. So we walked. I say we.', 3.2, ['[softly]', '[sheepishly]']),
  line('N-25', 'billpayer', 'You slept. All night.', 2, ['[deadpan]', '[accusing]']),
  line('N-26', 'nightowl', 'I was resting. For the night.', 2.4, ['[innocent]', '[defensively]']),
  line('N-27', 'nightowl', 'All right. See the gap in the photo? That one is me.', 4, [
    '[sheepishly]',
    '[softly]',
  ]),
  line('N-28', 'nightowl', 'Your flat. Your roommates. Your problem.', 3.6, [
    '[cheerful]',
    '[mischievously]',
  ]),
  line('N-29', 'nightowl', 'The Green. The lake freezes, and dignity goes with it.', 4, [
    '[amused]',
    '[storytelling]',
  ]),
  line('N-30', 'nightowl', 'Tower Quay. I live up there. Twelfth floor. The dark window.', 4.4, [
    '[proudly]',
    '[dry]',
  ]),
  line(
    'N-31',
    'nightowl',
    'The airport is awake. Somebody is always leaving. Somebody always packed the toaster.',
    5,
    ['[softly]', '[amused]'],
  ),
  line('N-32', 'boss', 'He would have loved tonight.', 2.2, ['[softly]', '[tender]']),
  line('N-33', 'gymbro', 'Next time, we wake him.', 2, ['[softly]', '[gently]']),
  line('N-34', 'billpayer', 'I bought him a ticket. Every time.', 2.8, ['[quietly]', '[softly]']),
  line('N-35', 'nightowl', 'I was behind the door. I heard that part.', 3, [
    '[whispers]',
    '[softly]',
  ]),
  line('N-36', 'freeloader', 'Come in! Your bag is already here.', 2.4, [
    '[cheerful]',
    '[happily]',
  ]),
  line('N-37', 'nightowl', 'Half the city is on wheels. Nobody is on time.', 3.2, [
    '[amused]',
    '[dry]',
  ]),
];
