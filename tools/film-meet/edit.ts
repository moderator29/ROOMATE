/**
 * The cut of Meet the Roommates (`docs/films/meet-the-roommates/shots.md`):
 * the order, the words over the picture and the music. Each shot brings its
 * own sounds and captions along.
 */

import { pieces, type Cut, type FilmEdit, type Title } from '../film/edit.ts';
import { FPS } from '../film/shot.ts';
import { SHOTS } from './shots.ts';

/** A roommate's card, up while he presents himself. */
const name = (who: string, text: string, under: string, t = 0.5, until = 3): Title => ({
  kind: 'name',
  who,
  text,
  under,
  t,
  until,
});
const place = (text: string, under: string, t = 0.2, until = 2.6): Title => ({
  kind: 'place',
  text,
  under,
  t,
  until,
});

const CUTS: readonly Cut[] = [
  {
    shot: 'morning',
    titles: [{ kind: 'line', at: 'high', text: 'Good morning.', t: 1.7, until: 3.1 }],
  },
  {
    shot: 'box',
    titles: [{ kind: 'line', at: 'low', text: 'Someone ate your breakfast.', t: 0.5, until: 2.7 }],
  },
  { shot: 'boss', titles: [name('boss', 'The Boss', 'In charge of the bowl', 1.6, 5)] },
  { shot: 'billpayer', titles: [name('billpayer', 'The Bill-Payer', 'Keeps a log', 1.2, 3.6)] },
  { shot: 'bosslady', titles: [name('bosslady', 'The Boss Lady', 'Actually in charge', 1.4, 2.9)] },
  { shot: 'row' },
  {
    shot: 'freeloader',
    titles: [name('freeloader', 'The Freeloader', 'Has crumbs on his chin', 0.4, 2.8)],
  },
  { shot: 'question', from: 0.2, to: 3.4 },
  { shot: 'map', from: 0.4, to: 3.4 },
  { shot: 'knock', from: 0.13, titles: [place('Tern House', 'Twelfth floor. 11:00')] },
  { shot: 'nightowl', titles: [name('nightowl', 'The Night Owl', 'Studio 12A', 0.3, 2.4)] },
  { shot: 'fridge' },
  { shot: 'fire', titles: [place('Glasshouse', 'Fern Close. 13:00')] },
  { shot: 'protein' },
  { shot: 'six', titles: [place('Number 4', 'Fern Close. 22:00')] },
  { shot: 'home' },
  { shot: 'laughing', titles: [place('Home', 'Flat 3B', 0.6, 3)] },
  { shot: 'hug' },
  { shot: 'chairs', melt: 0.5 },
  { shot: 'untouched', titles: [{ kind: 'place', text: '03:00', t: 0.2, until: 1.8 }] },
];

const FILM = { name: 'meet-the-roommates', shots: SHOTS, cuts: CUTS } as const;
const END = { seconds: 5, line: 'Your flat. Your roommates. Your problem.' } as const;

/** Where a shot starts in the film, for the music. */
const { list, end } = pieces({ ...FILM, music: [], end: END });
const starts = (shot: string): number =>
  (list.find((piece) => piece.shot.id === shot)?.at ?? 0) / FPS;

export const EDIT: FilmEdit = {
  ...FILM,
  music: [
    /* It starts with the Boss, dies when her door opens, and dares to come back with the Freeloader. */
    { file: 'music-title', t: starts('boss'), until: starts('bosslady'), gain: -13 },
    { file: 'music-title', t: starts('freeloader') + 0.4, until: starts('six'), gain: -13 },
    { file: 'music-play', t: starts('laughing'), until: starts('untouched'), gain: -11 },
    { file: 'music-play', t: end / FPS + 0.6, gain: -12 },
  ],
  end: {
    ...END,
    crumb: 2.2,
    sounds: [{ t: 2, file: 'assets/library/voiceover/freeloader-munch.mp3', gain: -3 }],
  },
};
