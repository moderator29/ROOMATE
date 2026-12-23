/**
 * Meet the Roommates, the three-minute film
 * (`docs/films/meet-the-roommates/SCRIPT.md`): the lines no earlier take
 * covers. The Bill-Payer tells it, reading from his log. Lore only from
 * `docs/design/STORY-BIBLE.md` and the taglines in `characters.ts`.
 *
 * One take each first; a second tag is a retake and is only added for a line
 * whose first take did not land.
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

export const MEET_FILM_LINES: readonly VoiceJob[] = [
  line('M-01', 'billpayer', 'Good morning. Somebody ate your breakfast.', 3.2, ['[deadpan]']),
  line('M-02', 'billpayer', 'The box had your name on it.', 2.4, ['[deadpan]']),
  line('M-03', 'boss', 'Slow is smooth.', 1.8, ['[grandly]']),
  line('M-04', 'gymbro', 'Smooth is fast.', 1.8, ['[confident]']),
  line('M-05', 'billpayer', 'But living with these raccoons is never smooth.', 3.4, ['[deadpan]']),
  line('M-06', 'billpayer', 'This is my log. I write everything down.', 3.2, ['[deadpan]']),
  line('M-07', 'billpayer', 'Flat 3B. I signed the lease. Somebody had to.', 3.8, ['[tired]']),
  line('M-08', 'billpayer', 'We have a system. It does not work.', 3.0, ['[deadpan]']),
  line('M-09', 'billpayer', 'Here are your suspects.', 2.0, ['[dramatic]']),
  line('M-10', 'billpayer', 'Twenty raccoons in this town. I know all their excuses.', 3.8, [
    '[tired]',
  ]),
  line('M-11', 'billpayer', 'The Boss Lady runs the whole flat. Nobody appointed her.', 3.8, [
    '[whispering]',
  ]),
  line('M-12', 'billpayer', 'Exhibit A. Last night. The fridge.', 3.2, ['[dramatic]']),
  line('M-13', 'billpayer', 'Seven in the morning. One bathroom.', 2.8, ['[tired]']),
  line('M-14', 'billpayer', 'The Landlord. Knocks on rent day. Never on any other.', 3.8, [
    '[nervous]',
  ]),
  line('M-15', 'boss', 'The rent is in the post.', 2.0, ['[nervously]']),
  line('M-16', 'billpayer', 'It has been in the post for three weeks.', 2.8, ['[deadpan]']),
  line('M-17', 'billpayer', 'No lamp. No breakfast. So we went out.', 3.4, ['[tired]']),
  line('M-18', 'nightowl', 'There is a whole city out here! Trains! Beaches! Boats!', 4.0, [
    '[amazed]',
  ]),
  line('M-19', 'billpayer', 'He has eaten in all of them.', 2.2, ['[deadpan]']),
  line('M-20', 'billpayer', 'So we visited friends. For their breakfast.', 3.2, ['[deadpan]']),
  line('M-21', 'billpayer', 'That is not his fridge.', 1.8, ['[deadpan]']),
  line('M-22', 'billpayer', 'Number 4 cooked for six. He ate for four.', 3.2, ['[tired]']),
  line('M-23', 'billpayer', 'He sleeps on our sofa. He has nowhere else to go.', 4.0, ['[softly]']),
  line('M-24', 'billpayer', 'Do not tell him I said that.', 2.0, ['[deadpan]']),
  line('M-25', 'billpayer', 'Five chairs. Four of us.', 2.6, ['[warmly]']),
  line('M-26', 'billpayer', 'We keep that one for you.', 2.2, ['[warmly]']),
  line('M-27', 'boss', 'Your flat. Your roommates. Your problem.', 3.6, ['[proudly]']),
  /* Each roommate in the place that suits them. */
  line(
    'M-28',
    'billpayer',
    'The Freeloader lines up with the ducks. He heard there was bread.',
    4.2,
    ['[deadpan]'],
  ),
  line('M-29', 'freeloader', 'Excuse me. I was behind the duck.', 2.8, ['[politely]']),
  line('M-30', 'billpayer', 'The Gym Bro takes the train. He thinks he is helping.', 3.8, [
    '[deadpan]',
  ]),
  line('M-31', 'billpayer', 'The Boss Lady inspects the harbour. The boats sit up straight.', 4.2, [
    '[whispering]',
  ]),
  line('M-32', 'nightowl', 'Good morning, everybody!', 2.0, ['[cheerfully]']),
  line('M-33', 'billpayer', 'It was midnight.', 1.4, ['[deadpan]']),
  line('M-34', 'boss', 'Everybody walk normally.', 2.0, ['[whispering]']),
];
