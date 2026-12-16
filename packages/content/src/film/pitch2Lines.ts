/**
 * Film 2's voiced lines (`docs/pitch/VO-film2.md`), by take id: who says
 * what. The shot list's \`say\` beats carry the same words; a say beat whose
 * words are here is timed to its recorded take (`PITCH2_TAKES`), and the
 * film's mix and captions find the take by these words.
 */

import type { CharacterId } from '../characters.js';

export interface Pitch2Line {
  readonly id: string;
  readonly who: CharacterId;
  readonly text: string;
}

export const PITCH2_LINES: readonly Pitch2Line[] = [
  { id: 'F2-01', who: 'boss', text: 'Plan. Market, train, club. Home by one.' },
  { id: 'F2-02', who: 'gymbro', text: 'Home by one is a lie.' },
  { id: 'F2-03', who: 'freeloader', text: 'Who is paying?' },
  { id: 'F2-04', who: 'billpayer', text: 'It is always me.' },
  { id: 'F2-05', who: 'freeloader', text: 'Is this a free sample?' },
  { id: 'F2-06', who: 'nightowl', text: 'That is a whole coffee.' },
  { id: 'F2-07', who: 'billpayer', text: 'Put it on my tab. Like everything.' },
  { id: 'F2-08', who: 'boss', text: 'Keep moving. The train is at eight.' },
  { id: 'F2-09', who: 'nightowl', text: 'Night time. Finally. My hours.' },
  { id: 'F2-10', who: 'boss', text: 'Train in four minutes. Run!' },
  { id: 'F2-11', who: 'billpayer', text: 'Five singles, please.' },
  { id: 'F2-12', who: 'freeloader', text: 'Make it four. I know a way.' },
  { id: 'F2-13', who: 'boss', text: 'That is the staff gate.' },
  { id: 'F2-14', who: 'boss', text: 'Doors are closing. In!' },
  { id: 'F2-15', who: 'gymbro', text: 'I am in. Mostly.' },
  { id: 'F2-16', who: 'billpayer', text: 'Your bag is in. You are not.' },
  { id: 'F2-17', who: 'billpayer', text: 'Is this seat free?' },
  { id: 'F2-18', who: 'gymbro', text: 'It is taken. Leg day. The bag needs a rest.' },
  { id: 'F2-19', who: 'nightowl', text: 'Wake me at the club.' },
  { id: 'F2-20', who: 'boss', text: 'We are on the list.' },
  { id: 'F2-21', who: 'billpayer', text: 'There is no list.' },
  { id: 'F2-22', who: 'boss', text: 'There is always a list.' },
  { id: 'F2-23', who: 'freeloader', text: 'I am the plus-one.' },
  { id: 'F2-24', who: 'billpayer', text: 'Plus one of who?' },
  { id: 'F2-25', who: 'freeloader', text: 'Yes.' },
  { id: 'F2-26', who: 'gymbro', text: 'Dance-off. Winner never pays rent.' },
  { id: 'F2-27', who: 'nightowl', text: 'You cannot beat a raccoon at night.' },
  { id: 'F2-28', who: 'billpayer', text: 'Five waters. And a receipt.' },
  { id: 'F2-29', who: 'boss', text: 'Group photo! Everybody in!' },
  { id: 'F2-30', who: 'boss', text: 'Everybody say rent!' },
  { id: 'F2-31', who: 'boss', text: 'Again. Without the dance.' },
  { id: 'F2-32', who: 'gymbro', text: 'That was without the dance.' },
  { id: 'F2-33', who: 'boss', text: 'Home by one. As planned.' },
  { id: 'F2-34', who: 'gymbro', text: 'It is four.' },
  { id: 'F2-35', who: 'freeloader', text: 'Same time tomorrow?' },
  { id: 'F2-36', who: 'boss', text: 'Right. Who has the key?' },
  { id: 'F2-37', who: 'freeloader', text: 'We had a plan. Not a key.' },
  { id: 'F2-38', who: 'freeloader', text: 'My tail!' },
  { id: 'F2-39', who: 'billpayer', text: 'Why are you like this?' },
];

export function pitch2LineOf(text: string): Pitch2Line | undefined {
  return PITCH2_LINES.find((line) => line.text === text);
}
