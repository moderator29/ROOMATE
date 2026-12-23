/**
 * The cut of Meet the Roommates
 * (`docs/films/meet-the-roommates/SCRIPT.md`): the order, what the
 * Bill-Payer tells over the pictures, the cards and the music. Each shot
 * brings its own sounds, voices and captions along.
 */

import { readFileSync } from 'node:fs';
import { MEET_FILM_LINES } from '../voiceover/meet.ts';
import { pieces, type Cut, type FilmEdit, type Title } from '../film/edit.ts';
import { FPS, type Caption, type SoundCue } from '../film/shot.ts';
import { SHOTS } from './shots.ts';

const LENGTHS = JSON.parse(
  readFileSync(new URL('../voiceover/lengths.json', import.meta.url), 'utf8'),
) as Readonly<Record<string, number>>;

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

/** Lines told over the picture, each with the second of the piece it starts. */
function told(
  ...lines: readonly (readonly [string, number])[]
): Required<Pick<Cut, 'told' | 'sounds'>> {
  const captions: Caption[] = [];
  const sounds: SoundCue[] = [];
  for (const [id, t] of lines) {
    const line = MEET_FILM_LINES.find((one) => one.id === id);
    if (line === undefined) throw new Error(`No line ${id}`);
    captions.push({ t, until: t + (LENGTHS[id] ?? 2) + 0.1, who: line.who, text: line.words });
    sounds.push({ t, file: `assets/library/voiceover/${id}.mp3`, voice: true });
  }
  return { told: captions, sounds };
}

export const CUTS: readonly Cut[] = [
  /* The crime. */
  { shot: 'morning', ...told(['M-01', 0.7]) },
  { shot: 'box', ...told(['M-02', 0.5]) },
  /* The motto, three voices. */
  { shot: 'tub', from: 0.9, to: 3.5, ...told(['M-03', 0.4]) },
  { shot: 'plane', ...told(['M-04', 0.3]) },
  /* Never smooth: four glimpses of what is coming, the last his own face. */
  {
    shot: 'star-boss',
    from: 1.4,
    to: 2.3,
    mute: true,
    told: told(['M-05', 0.2]).told,
    sounds: [...told(['M-05', 0.2]).sounds, { t: 0.2, file: 'clatter', gain: -9 }],
  },
  { shot: 'laundry', from: 0.75, to: 1.6, mute: true },
  { shot: 'bathroom', from: 0.5, to: 1.35, mute: true },
  { shot: 'laundry', from: 3.6, to: 4.4, mute: true },
  /* How it began. */
  {
    shot: 'billpayer',
    to: 4.4,
    titles: [name('billpayer', 'The Bill-Payer', 'Keeps a log', 1.2, 3.8)],
  },
  {
    shot: 'junction',
    ...told(['M-07', 0.15]),
    /* High: the people crossing are the picture. */
    titles: [{ ...place('Number 14, Market Row', 'Flat 3B. Third floor', 0.3, 3.6), at: 'high' }],
  },
  { shot: 'row', to: 1.7, ...told(['M-08', 0]) },
  /* The suspects. */
  {
    shot: 'star-owl',
    ...told(['M-09', 0.95]),
    titles: [name('nightowl', 'The Night Owl', 'Awake at four. Useless at ten.', 2.3, 5.4)],
  },
  {
    shot: 'star-gym',
    titles: [name('gymbro', 'The Gym Bro', 'Lifts the sofa. Never the dishes.', 1.1, 5)],
  },
  {
    shot: 'star-free',
    titles: [name('freeloader', 'The Freeloader', 'Eats your food. Calls it sharing.', 1.1, 4.3)],
  },
  {
    shot: 'star-boss',
    titles: [name('boss', 'The Boss', 'Runs the flat. Pays for none of it.', 3.6, 9.3)],
  },
  {
    shot: 'bosslady',
    ...told(['M-11', 0.15]),
    titles: [name('bosslady', 'The Boss Lady', 'Actually in charge', 1.4, 4.4)],
  },
  { shot: 'roster', from: 0.6, to: 4.8, ...told(['M-10', 0.1]) },
  { shot: 'select', from: 0.4 },
  /* Exhibit A. */
  {
    shot: 'thief',
    ...told(['M-12', 0.1]),
    titles: [place('Last night', '03:19. The kitchen', 0.2, 2.6)],
  },
  /* The morning. */
  { shot: 'alarm', to: 3.3, ...told(['M-13', 0.3]) },
  { shot: 'bathroom' },
  { shot: 'queue', to: 7.1 },
  /* On the crash, straight to his face: the basket is not seen to go. */
  { shot: 'laundry', to: 2.62 },
  { shot: 'laundry', from: 3.42 },
  /* Rent day. */
  { shot: 'hide' },
  {
    shot: 'landlord-knocks',
    ...told(['M-14', 0]),
    titles: [name('landlord', 'The Landlord', 'Rent day', 0.4, 3.6)],
  },
  { shot: 'post', to: 5.1, ...told(['M-16', 2.55]) },
  /* Out: the captain at the wheel, one lamp at the mall. */
  { shot: 'map', to: 3.2, ...told(['M-17', 0.05]) },
  { shot: 'ride', to: 4.35, titles: [place('Market Row', 'Outside Number 14')] },
  { shot: 'drive', from: 0.125, to: 3.5 },
  { shot: 'mall-lamp', titles: [place('Quay Galleria', 'Glasswharf', 0.1, 2.6)] },
  { shot: 'mall-card' },
  { shot: 'mall-declined' },
  /* The city, on the words; then each of them where they belong. */
  { shot: 'city-lampside', to: 2.7, ...told(['M-18', 0.25]) },
  { shot: 'city-train', to: 1.5 },
  { shot: 'city-beach', to: 1.5 },
  { shot: 'city-harbour' },
  {
    shot: 'ducks',
    to: 7.7,
    ...told(['M-28', 0.4]),
    titles: [place('The Green', 'The lake', 0.2, 2.8)],
  },
  {
    shot: 'train-gym',
    ...told(['M-30', 0.3]),
    titles: [place('Riverside line', 'Off-peak', 0.2, 2.8)],
  },
  {
    shot: 'harbour-lady',
    ...told(['M-31', 0.2]),
    titles: [place('Gull Point', 'The harbour', 0.2, 2.8)],
  },
  { shot: 'club-owl', ...told(['M-33', 2.6]), titles: [place('The Deep End', '00:00', 0.1, 2.2)] },
  { shot: 'biscuit', to: 3, ...told(['M-19', 0.4]) },
  /* Friends. */
  { shot: 'knock', ...told(['M-20', 0.1]), titles: [place('Tern House', 'Twelfth floor')] },
  { shot: 'nightowl', titles: [name('nightowl', 'The Night Owl', 'Studio 12A', 0.3, 2.4)] },
  { shot: 'protein', titles: [place('Glasshouse', 'Fern Close')] },
  { shot: 'six', ...told(['M-22', 0.2]), titles: [place('Number 4', 'Fern Close')] },
  /* Home, with everybody; the bills; and the one moment nobody is funny. */
  { shot: 'home', titles: [place('Number 14', 'Third floor', 0, 1.6)] },
  { shot: 'laughing', from: 0.6, to: 3.2 },
  { shot: 'bills', to: 11.75, titles: [place('Bills night', 'Flat 3B', 0.1, 1.9)] },
  { shot: 'shares', to: 3.05 },
  { shot: 'warm-hug', from: 0.25, to: 3.5 },
  /* He is already on his shoulder: his turn on the spot is not seen. */
  { shot: 'warm-hug', from: 3.875, to: 5 },
  { shot: 'held', ...told(['M-23', 0.35]) },
  { shot: 'chairs', melt: 0.5, ...told(['M-25', 1], ['M-26', 5.3]) },
  { shot: 'untouched', titles: [{ kind: 'place', text: '03:00', t: 0.2, until: 1.8 }] },
];

const FILM = { name: 'meet-the-roommates', shots: SHOTS, cuts: CUTS } as const;
const END = { seconds: 5.9, line: 'Your flat. Your roommates. Your problem.' } as const;

/** Where a shot starts in the film, for the music. */
const { list, end } = pieces({ ...FILM, music: [], end: END });
const starts = (shot: string): number =>
  (list.find((piece) => piece.shot.id === shot)?.at ?? 0) / FPS;

export const EDIT: FilmEdit = {
  ...FILM,
  music: [
    /* It opens with the city, plays the walk-out, and stops dead at the fridge. */
    { file: 'music-title', t: starts('tub'), until: starts('row'), gain: -11 },
    { file: 'music-play', t: starts('star-owl'), until: starts('thief'), gain: -11 },
    { file: 'music-title', t: starts('alarm') + 0.6, until: starts('hide'), gain: -14 },
    /* The lift: out of the door, and everywhere. */
    { file: 'music-play', t: starts('map'), until: starts('city-lampside') + 0.5, gain: -12 },
    {
      file: 'music-play',
      from: 8,
      t: starts('city-lampside'),
      until: starts('club-owl') + 0.2,
      gain: -5,
    },
    { file: 'music-title', t: starts('nightowl'), until: starts('home'), gain: -14 },
    { file: 'music-play', t: starts('home'), until: starts('bills') + 0.4, gain: -9 },
    /* One quiet phrase under the hug, and the table after it. */
    { file: 'story-arrive', t: starts('warm-hug') + 2.6, gain: -9 },
    { file: 'music-title', t: starts('chairs') + 0.3, until: starts('untouched'), gain: -13 },
    { file: 'music-play', t: end / FPS + 0.3, gain: -10 },
  ],
  end: {
    ...END,
    crumb: 4.4,
    sounds: [
      { t: 0.35, file: 'assets/library/voiceover/M-27.mp3', voice: true },
      { t: 4.3, file: 'assets/library/voiceover/freeloader-munch.mp3', gain: -3 },
    ],
  },
};
