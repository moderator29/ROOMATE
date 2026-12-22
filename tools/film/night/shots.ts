/**
 * The City Never Sleeps, first cut (`docs/films/night/shots.md`): the shots
 * whose sets have been looked at. The others join as their places are seen.
 */

import type { FilmShot } from '../shot.ts';
import { actor, lens, staged } from './kit.ts';

/* ---------------------------------------------------------------- the flat */

const FLAT = 'set=flat&outside=winter';
const OWL = actor('nightowl', 4.2, 3.9, 180, {
  on: { home: 'flat', thing: 'sofa', seat: 0 },
  clip: 'seated-doze',
  face: 'asleep',
});
const OWL_LENS = lens([4.0, 1.0, 1.35], [4.4, 0.56, 3.9], 38);

const PLAN: FilmShot = {
  id: 'plan',
  stage: 'acted',
  page: 'stills.html',
  query: `${FLAT}&hour=17.1`,
  ...staged({
    seconds: 8,
    stage: {
      cast: [
        actor('boss', 3.05, 1.75, 300, { clip: 'talk', face: 'cheeky' }),
        actor('billpayer', 2.0, 1.75, 75, { clip: 'listen', face: 'deadpan' }),
        actor('gymbro', 1.35, 3.6, 95, { clip: 'pose-flex', face: 'cheeky' }),
        actor('freeloader', 1.5, 2.65, 100, { face: 'happy', look: [4.2, 0.8, 3.9] }),
        OWL,
      ],
    },
    said: [
      { id: 'F2-01', t: 0.35 },
      { id: 'F2-19', t: 5.15 },
    ],
    beats: [
      { t: 4.6, cast: { boss: { clip: 'listen', facing: 60 } } },
      { t: 5.0, cast: { nightowl: { face: 'sleepy' } } },
      { t: 6.75, cast: { nightowl: { face: 'asleep' } } },
      {
        t: 6.9,
        over: 1.1,
        cast: {
          boss: { clip: 'sneak', speed: 0.8, facing: 280, x: 2.35, z: 2.1, face: 'cheeky' },
          billpayer: { clip: 'sneak', speed: 0.8, facing: 290, x: 1.3, z: 2.05 },
          gymbro: { clip: 'sneak', speed: 0.8, facing: 215, x: 1.05, z: 3.15 },
          freeloader: { clip: 'sneak', speed: 0.8, facing: 270, x: 0.75, z: 2.65 },
        },
      },
    ],
    cuts: [
      {
        t: 0,
        from: lens([5.6, 0.95, 1.95], [2.0, 0.72, 2.75], 44),
        to: lens([5.1, 0.95, 2.05], [2.0, 0.72, 2.7], 42),
      },
      { t: 4.9, from: OWL_LENS },
      { t: 6.9, from: lens([5.2, 0.95, 2.1], [1.4, 0.65, 2.55], 40) },
    ],
  }),
};

const UNREAD: FilmShot = {
  id: 'unread',
  stage: 'acted',
  page: 'stills.html',
  query: `${FLAT}&hour=23.5`,
  ...staged({ seconds: 2.6, stage: { cast: [OWL] }, cuts: [{ t: 0, from: OWL_LENS }] }),
};

/* ----------------------------------------------------------- the Deep End */

const CLUB = 'inside=deep-end&panel=off';
/** Shoulders touching at the pool's edge; one raccoon's width is free at the right. */
const PALS = [
  actor('gymbro', -9.2, -1.35, 275, { face: 'crying-laughing' }),
  actor('billpayer', -9.3, -0.78, 272, { face: 'happy' }),
  actor('boss', -9.15, -0.12, 270, { face: 'crying-laughing' }),
  actor('freeloader', -9.35, 0.52, 266, { face: 'giggle' }),
];
/** From the phone that takes the picture; its own light is the flash. */
const PHONE_LENS = lens([-13, 1.0, -0.05], [-9, 0.78, -0.05], 34);
const PHONE_LAMP = 9;

const HOOK: FilmShot = {
  id: 'hook-photo',
  stage: 'acted',
  page: 'nightlife.html',
  query: CLUB,
  ...staged({
    seconds: 3.2,
    stage: { cast: PALS, light: { fill: PHONE_LAMP } },
    said: [{ id: 'F2-30', t: 0.15 }],
    beats: [{ t: 2.2, cast: { boss: { face: 'cheeky' } } }],
    cuts: [{ t: 0, from: PHONE_LENS }],
  }),
};

const DANCE: FilmShot = {
  id: 'dance-off',
  stage: 'acted',
  page: 'nightlife.html',
  query: CLUB,
  ...staged({
    seconds: 4.6,
    stage: {
      cast: [actor('gymbro', -5.2, 0.35, 285, { y: -1.15, clip: 'dance-party', face: 'cheeky' })],
      light: { fill: 6 },
    },
    said: [{ id: 'F2-26', t: 0.5 }],
    cuts: [
      {
        t: 0,
        from: lens([-7.1, -0.45, 1.3], [-4.9, -0.5, 0.2], 44),
        to: lens([-6.9, -0.45, 0.9], [-4.9, -0.5, 0.25], 38),
      },
    ],
  }),
};

const PHOTO: FilmShot = {
  id: 'photo',
  stage: 'acted',
  page: 'nightlife.html',
  query: CLUB,
  ...staged({
    seconds: 6.6,
    stage: { cast: PALS, light: { fill: PHONE_LAMP } },
    said: [
      { id: 'F2-29', t: 0.1 },
      { id: 'F2-31', t: 2.75 },
      { id: 'F2-32', t: 5.0 },
    ],
    beats: [
      { t: 2.0, cast: { gymbro: { clip: 'dance-party', face: 'cheeky' } } },
      { t: 2.6, cast: { boss: { face: 'frustrated', facing: 310 }, gymbro: { clip: null } } },
      { t: 4.8, cast: { gymbro: { face: 'sad' } } },
    ],
    cuts: [
      { t: 0, from: PHONE_LENS },
      { t: 2.7, from: lens([-11.3, 1.0, -0.6], [-9.2, 0.85, -0.15], 34) },
      { t: 4.9, from: lens([-11.2, 1.0, -1.2], [-9.2, 0.85, -1.35], 34) },
    ],
  }),
};

export const SHOTS: readonly FilmShot[] = [HOOK, PLAN, DANCE, PHOTO, UNREAD];
