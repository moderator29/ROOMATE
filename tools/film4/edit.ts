/**
 * The World, "Nearly there", cut for `tools/film/join.ts`: the first cut.
 * The short film that stands alone is `editShort.ts`.
 */

import type { Cut, FilmEdit, Title } from '../film/edit.ts';
import { musicFor } from './music.ts';
import { SHOTS } from './shots/index.ts';

const place = (text: string, under: string): readonly Title[] => [
  { t: 0.3, until: 2.6, kind: 'place', text, under },
];

/** Every piece of the film by its shot: what is written over it, and how it follows the last. */
export const PIECES = {
  ridge: { shot: 'ridge' },
  /* Out as he leaves the card: the next map opens on the whole city. */
  'map-day': { shot: 'map-day', to: 4.1, melt: 0.4 },
  /* The city already open; out while his face is on its way. */
  'map-ride': { shot: 'map-ride', from: 0.4, to: 4.7 },
  tub: { shot: 'tub', titles: place('The Green', '14:10') },
  queue: { shot: 'queue' },
  biscuit: { shot: 'biscuit' },
  escalator: { shot: 'escalator', titles: place('Glasswharf', '15:20') },
  'map-train': { shot: 'map-train' },
  /* It settles for its first four frames, and no corner of it is free for a title. */
  platform: { shot: 'platform', from: 0.2 },
  'taken-wide': { shot: 'taken-wide' },
  taken: { shot: 'taken' },
  /* The map has just named it, and a title would lie on the chair. */
  gate: { shot: 'gate' },
  belted: { shot: 'belted' },
  sunset: { shot: 'sunset', melt: 0.5, titles: place('Gull Point', '17:50') },
  lane: { shot: 'lane', melt: 0.5, titles: place('Fern Close', '19:30') },
  glasshouse: { shot: 'glasshouse' },
  supper: { shot: 'supper' },
  'map-night': { shot: 'map-night' },
  'dance-floor': { shot: 'dance-floor', titles: place('The Deep End', '23:10') },
  'row-night': { shot: 'row-night', melt: 0.5 },
  hush: { shot: 'hush', titles: place('Flat 3B', '00:05') },
  down: { shot: 'down' },
  sits: { shot: 'sits' },
} as const satisfies Readonly<Record<string, Cut>>;

export const END = {
  seconds: 4,
  line: 'Slow is smooth. Smooth is fast.',
} as const;

export const EDIT: FilmEdit = {
  name: 'the-world',
  shots: SHOTS,
  cuts: Object.values(PIECES),
  music: musicFor(Object.values(PIECES), END.seconds),
  end: END,
};
