/**
 * The gate scene: Flat 3B at three in the morning, three raccoons, two bits
 * from the library played back to back (`docs/design/COMEDY-LIBRARY.md`
 * scenarios #1, #4 and #3).
 *
 * The Freeloader sneaks to the fridge, eats the Gym Bro's labelled
 * sandwich and is caught with the sauce still on his face. His excuse flops.
 * The Influencer wakes up and films it. Then he tries the fake phone call on
 * the last slice of pizza, and that flops too, and he eats it anyway.
 *
 * Everything said inside a bit is the library's own line. The business
 * round the bits (the walk in, the race to the table, the tag) is this
 * file's, kept to a handful of lines.
 */

import {
  at,
  catchCam,
  does,
  eat,
  face,
  go,
  lookAt,
  mark,
  pause,
  place,
  say,
  shout,
} from './beats.js';
import type { SceneScriptDef } from './script.js';

export const GATE_SCENE: SceneScriptDef = {
  id: 'gate-3am',
  title: 'The Sauce Incident',
  apartmentId: 'flat-3b',
  day: 4,
  minute: 3 * 60,
  seed: 'gate-3am',
  cast: [
    /* Out of his room and into the corridor, already hungry. */
    { character: 'freeloader', start: { x: 6.1, z: 5.5, facingDeg: 90 } },
    /* Both asleep in bedroom A until the script walks them in. */
    { character: 'gymbro', start: { x: 2, z: 7.6, facingDeg: 90 } },
    { character: 'influencer', start: { x: 3, z: 7.6, facingDeg: 90 } },
  ],
  marks: {
    'room:kitchen#freeloader': { x: 9.1, z: 3.4, facingDeg: 200 },
    'object:fridge': { x: 8.55, z: 1.35, facingDeg: 180 },
    /* The kitchen's door off the corridor: where anybody coming in appears. */
    'room:corridor': { x: 9, z: 5.5, facingDeg: 180 },
    /* The table's two ends, round the chairs. */
    'object:table#freeloader': {
      x: 6.35,
      z: 3.12,
      facingDeg: 90,
      via: [
        [8.4, 1.7],
        [6.2, 1.7],
      ],
    },
    'object:table#gymbro': { x: 8.33, z: 3.12, facingDeg: 270 },
    'object:table': { x: 7.35, z: 4.32, facingDeg: 0 },
  },
  entrances: {
    gymbro: { x: 9.15, z: 3.9, facingDeg: 193 },
    influencer: { x: 9.95, z: 4.1, facingDeg: 205 },
  },
  acts: [
    {
      bitId: 'midnight-thief',
      cast: { culprit: 'freeloader', owner: 'gymbro', witness: 'influencer' },
      choice: 'excuse',
      outcome: 'flopped',
      gapMs: 0,
      lead: [
        /* Last night's pizza is still on the table: the second bit's set-up, planted early. */
        place('pizza-box', at.object('table')),
        place('last-slice', at.object('table')),
        pause(1400),
        face('culprit', 'chewing'),
        say('culprit', 'Midnight snack. Strictly medical.', 'whisper'),
        { ...go('culprit', at.room('kitchen'), 'sneak'), ms: 3000 },
      ],
      interlude: [
        { beat: 'enter', who: 'witness', from: at.room('corridor'), ms: 1100 },
        mark('witness', 'question'),
        pause(600),
      ],
    },
    {
      bitId: 'last-slice',
      cast: { culprit: 'freeloader', owner: 'gymbro', witness: 'influencer' },
      choice: 'excuse',
      outcome: 'flopped',
      /* The Influencer has said it once; the second time is the tag's. */
      reactors: [],
      gapMs: 400,
      lead: [
        lookAt('owner', at.object('table')),
        shout('owner', 'Fine. Then the last slice is mine.'),
        face('culprit', 'wide'),
      ],
      after: [
        { ...does('culprit', 'shrug'), ms: 900 },
        eat('culprit', 'last-slice'),
        { ...face('culprit', 'smug'), with: true },
        does('owner', 'facepalm'),
        { ...does('witness', 'film'), with: true },
        say('witness', 'Part two. Same raccoon. Same sauce.'),
        { ...mark('culprit', 'heart'), ms: 900 },
        /* And to the lens: he regrets nothing. */
        { ...catchCam('culprit'), ms: 1600 },
      ],
    },
  ],
};
