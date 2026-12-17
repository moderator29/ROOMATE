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
