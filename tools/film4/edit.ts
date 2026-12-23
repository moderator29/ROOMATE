/**
 * The World, "Nearly there", cut for `tools/film/join.ts`: the whole city in
 * about six minutes (`docs/films/world/script.md`).
 */

import type { Cut, FilmEdit, Title } from '../film/edit.ts';
import { musicFor } from './music.ts';
import { AT_PACE } from './shots/flights.ts';
import { SHOTS } from './shots/index.ts';
import { say } from './voices.ts';

const place = (text: string, under: string): readonly Title[] => [
  { t: 0.3, until: 2.6, kind: 'place', text, under },
];

/** Every piece of the film by its shot: what is written over it, and how it follows the last. */
export const PIECES: readonly Cut[] = [
  { shot: 'descent-hold' },
  { shot: 'descent', from: AT_PACE },
  { shot: 'flat-in', melt: 0.3 },
  { shot: 'ridge', to: 4.2 },
  { shot: 'market-row', to: 4.2 },
  { shot: 'walkers', to: 2.7 },
  { shot: 'market-hall', titles: place('Market hall', '10:40') },
  { shot: 'corner-shop' },
  { shot: 'reception' },
  { shot: 'ward' },
  { shot: 'square', titles: place('Fairlight Square', '11:30') },
  { shot: 'hotel-lobby', titles: place('The Overnight', '12:00') },
  { shot: 'hotel-room' },
  { shot: 'up-row' },
  { shot: 'map-day', to: 4.1, melt: 0.4 },
  /* The map without its fares: from one tap straight to the ride. */
  { shot: 'map-ride', from: 1, to: 2.15 },
  { shot: 'map-ride', from: 3.3 },
  { shot: 'green-above', titles: place('The Green', '14:00') },
  { shot: 'tub' },
  { shot: 'queue' },
  { shot: 'biscuit' },
  { shot: 'junction' },
  { shot: 'cab' },
  { shot: 'towers', titles: place('Tower Quay', '15:00') },
  { shot: 'studio' },
  { shot: 'mall-entrance', titles: place('Glasswharf', '15:20') },
  { shot: 'mall-atrium' },
  { shot: 'forkyard' },
  { shot: 'ninth-course' },
  { shot: 'dealer' },
  { shot: 'concourse', melt: 0.4, titles: place('Riverside Central', '15:40') },
  { shot: 'map-train', to: 1.95 },
  { shot: 'map-train', from: 4 },
  { shot: 'platform' },
  { shot: 'taken' },
  { shot: 'airport-aerial', titles: place('Riverside International', '16:10') },
  { shot: 'check-in', to: 2.6 },
  { shot: 'gate' },
  { shot: 'apron' },
  {
    shot: 'passport',
    from: 8 / 24,
    melt: 0.5,
    titles: place('Last winter', 'Nobody talks about it'),
  },
  { shot: 'blinds', from: 0.25 },
  { shot: 'take-off' },
  { shot: 'tomato', from: 5 / 24 },
  { shot: 'belted' },
  { shot: 'tram', to: 2, melt: 0.4, titles: place('Gull Point', '16:50') },
  { shot: 'beach' },
  { shot: 'beach-bar' },
  { shot: 'harbour-day' },
  { shot: 'yachts' },
  { shot: 'sunset', melt: 0.5 },
  { shot: 'larkhill-above', melt: 0.5, titles: place('Fern Close', '18:10') },
  { shot: 'lane', to: 2.2 },
  { shot: 'number-nine' },
  { shot: 'number-four' },
  { shot: 'glasshouse' },
  { shot: 'supper' },
  { shot: 'bikes', from: 1.35 },
  { shot: 'map-night' },
  { shot: 'club-street', from: 0.375 },
  { shot: 'lampside', titles: place('Lampside', '23:05') },
  { shot: 'club', titles: place('The Deep End', '23:40') },
  { shot: 'dance-floor' },
  { shot: 'late', melt: 0.5 },
  { shot: 'row-night', melt: 0.5 },
  { shot: 'hush', titles: place('Flat 3B', '00:05') },
  { shot: 'sits' },
  { shot: 'flat-out' },
  { shot: 'ascent', melt: 0.3 },
];

export const END = {
  seconds: 5.4,
  line: 'Your flat. Your roommates. Your problem.',
  sounds: [say(0.5, 'F4-47').sound],
} as const;

export const EDIT: FilmEdit = {
  name: 'the-world',
  shots: SHOTS,
  cuts: PIECES,
  music: musicFor(PIECES, END.seconds),
  end: END,
};
