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
  /* Out before the bollard is in front of him. */
  ridge: { shot: 'ridge', to: 4.2 },
  /* Out as he leaves the card: the next map opens on where he goes instead. */
  'map-day': { shot: 'map-day', to: 4.1, melt: 0.4 },
  /* The Green already picked; out while his face is on its way. */
  'map-ride': { shot: 'map-ride', from: 1, to: 4.9 },
  tub: { shot: 'tub', titles: place('The Green', '14:10') },
  queue: { shot: 'queue' },
  biscuit: { shot: 'biscuit' },
  escalator: { shot: 'escalator', titles: place('Glasswharf', '15:20') },
  'map-train': { shot: 'map-train' },
  /* No corner of it is free for a title. */
  platform: { shot: 'platform' },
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
  sits: { shot: 'sits' },
} as const satisfies Readonly<Record<string, Cut>>;

export const END = {
  seconds: 4,
  line: 'Your flat. Your roommates. Your problem.',
} as const;

export const EDIT: FilmEdit = {
  name: 'the-world',
  shots: SHOTS,
  cuts: Object.values(PIECES),
  music: musicFor(Object.values(PIECES), END.seconds),
  end: END,
};
