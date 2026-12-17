/**
 * Pitch film 1, "Meet the Roommates" (`docs/pitch/VO-film1.md`, Lane B):
 * the lines the film voices that no earlier take covers, as the ElevenLabs
 * tool reads them. The film's own copy of the words and their times is
 * `MEET_LINES` in `packages/content/src/film/meetRoommates.ts`; the words
 * here are the same words, and only the delivery tags in front change.
 *
 * One take each first, to spend the film's 3,000 characters where they
 * count; a second take is added (a second tag) only for a line whose first
 * take did not land, and the tool never pays again for a take it has.
 */

import type { VoiceoverVoiceName } from '../../packages/content/src/index.ts';
import type { VoiceJob } from './film3.ts';

function line(
  id: string,
  who: VoiceoverVoiceName,
  words: string,
  maxSeconds: number,
  tags: readonly string[],
): VoiceJob {
  return { id, who, words, maxSeconds, takes: tags.map((tag) => `${tag} ${words}`) };
}

export const FILM1_LINES: readonly VoiceJob[] = [
  line('F1-00', 'gymbro', 'Rise and grind!', 1.4, ['[shouting]']),
  line('F1-01', 'boss', 'Captain of the flat. Chores, rent, morale. Mostly morale.', 4.4, [
    '[proudly]',
  ]),
  line('F1-02', 'gymbro', 'Gym Bro. I lift things. Mostly the fridge.', 3.2, ['[confident]']),
  line('F1-03', 'billpayer', 'I pay the bills. All of them.', 2.6, ['[deadpan]']),
  line('F1-04', 'nightowl', 'Night Owl. Ask me anything after midnight.', 3.0, ['[mischievously]']),
  line('F1-05', 'freeloader', 'Freeloader. I bring the vibes.', 2.8, ['[lazily]']),
  line('F1-06', 'boss', 'Pick a roommate. Choose wisely. Choose me.', 3.4, ['[warmly]']),
  line('F1-07', 'nightowl', 'Alarm? I only just went to bed.', 2.4, ['[groggy]']),
  line('F1-08', 'gymbro', 'Bathroom is mine. Twenty minutes. Pump first.', 3.2, ['[loudly]']),
  line('F1-09', 'billpayer', 'Five raccoons. One sink. Great planning.', 3.0, ['[deadpan]']),
  line('F1-10', 'freeloader', 'I will shower tomorrow. For the planet.', 3.0, ['[nobly]']),
  line('F1-11', 'boss', 'Group chat. Thumbs up when read. Everybody.', 3.2, ['[briskly]']),
  line('F1-32', 'boss', 'Everyone in! The mall waits for nobody.', 2.8, ['[excited]']),
  line('F1-33', 'gymbro', 'Shotgun! Last one in walks.', 2.2, ['[pumped]']),
  line('F1-34', 'freeloader', 'I was last. Fine. I will walk. Slowly.', 3.2, ['[offended]']),
  line('F1-19', 'nightowl', 'Shops, lights, free samples. I live here now.', 3.2, ['[amazed]']),
  line('F1-20', 'billpayer', 'We came for one lamp. One.', 2.2, ['[deadpan]']),
  line('F1-21', 'boss', 'Card, please. I have got this.', 2.4, ['[grandly]']),
  line('F1-23', 'freeloader', 'Declined? Rude. Try it again, but nicer.', 3.2, ['[offended]']),
  line('F1-24', 'billpayer', 'Bills. Power, water, internet. Who is paying?', 3.4, ['[tired]']),
  line('F1-25', 'gymbro', 'I pay in gains.', 1.6, ['[sincere]']),
  line('F1-26', 'nightowl', 'I pay in stories. Very good stories.', 2.6, [
    '[chatty]',
    '[cheerfully]',
  ]),
  line('F1-27', 'freeloader', 'I pay attention. Sometimes.', 2.4, ['[lazily]']),
  line('F1-28', 'boss', 'Equal shares. Starting tomorrow.', 2.6, ['[firmly]']),
  line('F1-29', 'billpayer', 'Fine. Bring it in. Quick hug.', 2.6, ['[sighs]']),
  line('F1-30', 'boss', 'Sofa. Everyone. Family meeting about nothing.', 3.2, ['[content]']),
  line('F1-31', 'nightowl', 'Goodnight, everyone. Except the wrap thief.', 3.0, ['[whispers]']),
  /* The five-minute cut (16 December): chores, the landlord, the street. */
  line('F1-40', 'billpayer', 'Whose sock is this? Why is it warm?', 2.8, ['[disgusted]']),
  line('F1-41', 'boss', 'It is noon. Why is there pizza in your bed?', 3.0, ['[outraged]']),
  line('F1-42', 'freeloader', 'Five more minutes. Or days.', 2.4, ['[sleepily]']),
  line('F1-43', 'gymbro', 'Laundry day is leg day!', 1.8, ['[pumped]']),
  line('F1-44', 'billpayer', 'That was the lamp.', 1.6, ['[deadpan]']),
  line('F1-45', 'boss', 'Landlord! Everybody hide!', 1.8, ['[whispering]']),
  line('F1-46', 'freeloader', 'In my defence, the tail has a mind of its own.', 3.2, [
    '[sheepish]',
  ]),
  line('F1-47', 'boss', 'Right. New lamp. Then rent. Mostly lamp.', 3.0, ['[determined]']),
  line('F1-48', 'nightowl', 'Is it raining or snowing?', 1.8, ['[curious]']),
  line('F1-49', 'billpayer', 'Yes.', 0.8, ['[deadpan]']),
  line('F1-50', 'gymbro', 'I meant to do that.', 1.6, ['[proudly]']),
  /* Next door: the Bill-Payer at 3C, the Night Nurse in the announcer's warm voice. */
  line('F1-51', 'billpayer', 'Hi. Sorry. Could we borrow a lamp?', 3.0, ['[sheepishly]']),
  line('F1-52', 'announcer', 'Again? Come in, then.', 2.0, ['[amused]']),
  line('F1-53', 'announcer', 'I keep spares now. Just for you.', 2.6, ['[warmly]']),
  line('F1-54', 'billpayer', 'You are the best neighbour.', 2.0, ['[gratefully]']),
  /* Left on the kerb: a cab to a friend at Tower Quay. */
  line('F1-55', 'freeloader', 'Tower Quay, please. And step on it. Gently.', 3.2, ['[grandly]']),
  line('F1-56', 'freeloader', 'They left without me.', 1.8, ['[sulking]']),
  line('F1-57', 'bosslady', 'Of course they did. Shoes on. We are shopping.', 3.2, ['[briskly]']),
  line('F1-58', 'freeloader', 'Best. Friend.', 1.4, ['[happily]']),
];
