/**
 * The City Never Sleeps, the three-minute film (`docs/films/night/SCRIPT-3MIN.md`):
 * the scenes the first cut did not have. The Night Owl tells them (`over`),
 * so a scene is as long as what he says over it.
 */

import type { WorldKey, WorldMove } from '../../../packages/content/src/film/worldTour.ts';
import type { Grade } from '../grade.ts';
import type { FilmShot } from '../shot.ts';
import { actor, lasts, lens, staged, type Said } from './kit.ts';
import {
  AT_PHONE,
  away,
  CLUB,
  DOOR,
  FAR_OFF,
  FLAT,
  GLASS,
  HIS_PHONE,
  OWL,
  OWL_AT_DOOR,
  OWL_CLOSER,
  OWL_LENS,
  OWL_SHOES,
  PALS,
  PAVE,
  PHONE_LAMP,
  PHONE_LENS,
  SHOTS as FIRST_CUT,
  STEP,
  STEP_TOP,
  STREET,
} from './shots.ts';

const WARM = '#ffd9a8';
/** A breath between two things said, seconds. */
const BREATH = 0.18;

/**
 * What the Night Owl tells over a shot: the caption and the voice, on top of
 * its own. A voice may run on over the cut; `again` puts its words on a later
 * stretch of the same take.
 */
function told(shot: FilmShot, id: string, t: number, again?: readonly [number, number]): FilmShot {
  const over = staged({
    seconds: Math.max(shot.seconds, t + lasts(id) + 0.4),
    stage: {},
    cuts: [],
    said: [{ id, t, over: true }] satisfies readonly Said[],
  });
  const words = over.captions.map((one) => ({
    ...one,
    until: Math.min(one.until, shot.seconds, (again?.[0] ?? Infinity) - 0.2),
  }));
  return {
    ...shot,
    captions: [
      /* Never two captions at once. */
      ...(shot.captions ?? []).map((one) =>
        one.t < t ? { ...one, until: Math.min(one.until, t - 0.2) } : one,
      ),
      ...words,
      ...(again === undefined
        ? []
        : words.map((one) => ({ ...one, t: again[0], until: again[1] }))),
    ],
    sounds: [...(shot.sounds ?? []), ...over.sounds],
  };
}

/** The dance-off, with the feet in it. */
const danced = (shot: FilmShot): FilmShot => {
  const { at } = shot;
  if (at === undefined) return shot;
  return {
    ...shot,
    at: (t) => {
      const spec = at(t);
      return {
        ...spec,
        light: {
          fill: 9,
          face: { from: [-1.5, 1.6, 2.4], color: '#ffcf9a', strength: 2, who: ['gymbro'] },
        },
        cast: (spec.cast ?? []).map((one) => ({ ...one, clip: t < 3.7 ? 'dance' : 'pose-flex' })),
      };
    },
  };
};

/** Shots of the first cut that he tells over now: whose take, which line, when. */
const TOLD: Readonly<Record<string, (shot: FilmShot) => FilmShot>> = {
  'dance-off': (shot) => ({ ...danced(shot), id: 'dance-long' }),
  /* So near to them the phone's lamp burnt out the last to speak. */
  photo: (shot) => {
    const { at } = shot;
    if (at === undefined) return shot;
    /* He answers alone: the head beside the lens filled a third of the picture. */
    return {
      ...shot,
      at: (t) => {
        const spec = at(t);
        return t < 4.9
          ? spec
          : {
              ...spec,
              light: { fill: 11 },
              cast: (spec.cast ?? []).filter((one) => one.id !== 'billpayer'),
            };
      },
    };
  },
  drop: (shot) => told(shot, 'F2-27', 0.35),
  'last-train': (shot) => told(shot, 'N-18', 5.75),
  map: (shot) => told(shot, 'N-19', 4.15, [6.4, 7.9]),
  'bag-has-a-chair': (shot) => told(shot, 'N-20', 0.1),
  afters: (shot) => told(shot, 'N-21', 2.75),
  'no-taxis': (shot) => told(shot, 'N-24', 6.7),
};

/** One line over several places: the voice with the first, and to each the words that are about it. */
const split = (shot: FilmShot, text: string): FilmShot => ({
  ...shot,
  captions: [{ t: 0.1, until: shot.seconds - 0.1, who: 'nightowl', text }],
});

/* --------------------------------------------------------------- the photo */

const HOOK_LONG: FilmShot = {
  id: 'hook-long',
  stage: 'acted',
  page: 'nightlife.html',
  query: CLUB,
  ...staged({
    seconds: 2.7 + lasts('N-01') + 0.3,
    stage: { cast: PALS, light: { fill: PHONE_LAMP } },
    said: [
      { id: 'F2-30', t: 0.15 },
      { id: 'N-01', t: 2.7, over: true },
    ],
    flash: 2.1,
    beats: [
      { t: 0.9, cast: { gymbro: { clip: 'cheer' } } },
      {
        t: 2.45,
        cast: {
          boss: { clip: 'laugh', face: 'laughing' },
          gymbro: { clip: 'dance-party' },
          billpayer: { clip: 'eye-roll', face: 'deadpan' },
        },
      },
    ],
    cuts: [{ t: 0, from: PHONE_LENS, to: lens([-12.3, 1.0, -0.2], [-9, 0.78, -0.2], 38) }],
  }),
};

/** The same photo at the end, and what is missing from it. */
const GAP: FilmShot = {
  id: 'the-gap',
  stage: 'acted',
  page: 'nightlife.html',
  query: CLUB,
  ...staged({
    seconds: lasts('N-27') + 0.7,
    stage: {
      cast: PALS.map((one) =>
        one.id === 'gymbro'
          ? { ...one, clip: 'cheer' as const }
          : one.id === 'freeloader'
            ? { ...one, look: AT_PHONE }
            : one,
      ),
      light: { fill: PHONE_LAMP },
    },
    said: [{ id: 'N-27', t: 0.25, over: true }],
    flash: 0.08,
    cuts: [{ t: 0, from: PHONE_LENS, to: lens([-11.9, 1.0, 0.55], [-9.1, 0.86, 0.72], 34) }],
  }),
};

/** Fast asleep, his phone going, while he tells us how he danced. */
const UNREAD_LONG: FilmShot = (() => {
  const short = FIRST_CUT.find((shot) => shot.id === 'unread');
  if (short?.at === undefined) throw new Error('No unread shot');
  const whole = short.at;
  const seconds = lasts('N-17') + 0.9;
  return told(
    {
      ...short,
      id: 'unread-long',
      seconds,
      at: (t) => ({ ...whole(t), cam: OWL_LENS }),
    },
    'N-17',
    0.3,
  );
})();

/* ---------------------------------------------------------- who they are */

const WHO_LINES = ['N-03', 'N-04', 'N-05', 'N-06'] as const;
/** The second each of the four is told of. */
const WHO_AT = WHO_LINES.map(
  (_, i) => 0.25 + WHO_LINES.slice(0, i).reduce((sum, id) => sum + lasts(id) + BREATH, 0),
);
const cutAt = (i: number): number => (i === 0 ? 0 : (WHO_AT[i] ?? 0) - 0.15);

const WHO: FilmShot = {
  id: 'who',
  stage: 'acted',
  page: 'stills.html',
  query: `${FLAT}&hour=17.1`,
  ...staged({
    seconds: (WHO_AT[3] ?? 0) + lasts('N-06') + 0.4,
    stage: {
      cast: [
        actor('boss', 2.3, 2.3, 75, { clip: 'talk', face: 'cheeky' }),
        actor('billpayer', 0, 0, 0, {
          on: { home: 'flat', thing: 'chair-3', seat: 0 },
          clip: 'seated-phone',
          face: 'deadpan',
        }),
        actor('freeloader', 8.95, 1.45, 25, {
          face: 'cheeky',
          armful: { ahead: 0.32, up: 0.6, apart: 0.3 },
        }),
        actor('gymbro', FAR_OFF, 3.5, 100, { clip: 'pose-flex', face: 'cheeky' }),
        OWL,
      ],
      food: [
        OWL_SHOES,
        HIS_PHONE,
        /* He came with nothing. */
        { id: 'biscuit-tin', held: 'freeloader' },
        { id: 'the-bag', good: 'duffel-bag', x: 1.75, y: 0.012, z: 2.75, turn: 80 },
      ],
      light: { fill: 8, face: { color: WARM, strength: 0.9 } },
    },
    said: WHO_LINES.map((id, i) => ({ id, t: WHO_AT[i] ?? 0, over: true })),
    beats: [
      { t: 2.6, cast: { boss: { clip: 'argue-point', face: 'cheeky' } } },
      { t: cutAt(1) + 2.2, cast: { billpayer: { face: 'eye-roll' } } },
      { t: cutAt(2) + 1.6, cast: { freeloader: { face: 'giggle', look: [8.0, 1.0, 3.5] } } },
      {
        t: cutAt(3) - 0.02,
        cast: { boss: { x: FAR_OFF }, gymbro: { x: 1.25 } },
      },
      { t: cutAt(3) + 1.7, cast: { gymbro: { clip: 'argue-point', face: 'cheeky' } } },
    ],
    cuts: [
      {
        t: 0,
        from: lens([4.3, 1.05, 1.85], [2.3, 0.86, 2.3], 38),
        to: lens([3.95, 1.05, 1.95], [2.3, 0.9, 2.3], 36),
      },
      {
        t: cutAt(1),
        from: lens([5.6, 1.3, 2.35], [6.42, 0.84, 3.85], 42),
        to: lens([5.7, 1.25, 2.55], [6.42, 0.86, 3.85], 40),
      },
      {
        t: cutAt(2),
        from: lens([9.75, 1.1, 3.35], [8.95, 0.86, 1.45], 38),
        to: lens([9.65, 1.08, 3.1], [8.95, 0.88, 1.45], 36),
      },
      {
        t: cutAt(3),
        from: lens([3.75, 0.95, 2.75], [1.35, 0.72, 3.25], 40),
        to: lens([3.5, 0.92, 2.8], [1.4, 0.68, 3.2], 38),
      },
    ],
  }),
};

/* ---------------------------------------------------------------- the plan */

const P = (() => {
  const plan = 0.3;
  const lie = plan + lasts('F2-01') + 0.35;
  const paying = lie + lasts('F2-02') + 0.4;
  const me = paying + lasts('F2-03') + 0.35;
  const owl = me + lasts('F2-04') + 0.4;
  const wake = owl + lasts('N-07') + 0.35;
  const leave = wake + lasts('F2-19') + 0.45;
  return { plan, lie, paying, me, owl, wake, leave };
})();

const PLAN_LONG: FilmShot = {
  id: 'plan-long',
  stage: 'acted',
  page: 'stills.html',
  query: `${FLAT}&hour=17.1`,
  ...staged({
    seconds: P.leave + 0.35,
    stage: {
      cast: [
        actor('boss', 2.3, 2.3, 85, { clip: 'talk', face: 'cheeky' }),
        actor('billpayer', 1.75, 1.6, 80, {
          clip: 'listen',
          face: 'deadpan',
          look: [2.3, 0.9, 2.3],
        }),
        actor('gymbro', 1.0, 3.9, 95, { clip: 'pose-arms-folded', face: 'cheeky' }),
        actor('freeloader', 1.3, 3.15, 95, { face: 'happy', look: [2.3, 0.9, 2.3] }),
        OWL,
      ],
      food: [OWL_SHOES, HIS_PHONE],
      light: {
        face: {
          from: [3.1, 1.35, 1.35],
          color: WARM,
          strength: 1.1,
          who: ['boss', 'nightowl', 'billpayer', 'freeloader', 'gymbro'],
        },
      },
    },
    said: [
      { id: 'F2-01', t: P.plan },
      { id: 'F2-02', t: P.lie },
      { id: 'F2-03', t: P.paying },
      { id: 'F2-04', t: P.me },
      { id: 'N-07', t: P.owl, over: true },
      { id: 'F2-19', t: P.wake },
    ],
    beats: [
      { t: P.lie - 0.1, cast: { boss: { clip: 'listen' }, gymbro: { clip: 'shrug' } } },
      { t: P.paying - 0.1, cast: { freeloader: { clip: 'hide-behind-back', face: 'cheeky' } } },
      { t: P.me - 0.1, cast: { billpayer: { clip: 'eye-roll' } } },
      { t: P.wake - 0.1, cast: { nightowl: { face: 'wink' } } },
      { t: P.wake + lasts('F2-19') + 0.05, cast: { nightowl: { face: 'asleep' } } },
    ],
    cuts: [
      {
        t: 0,
        from: lens([4.75, 0.98, 1.72], [1.7, 0.76, 2.6], 46),
        to: lens([4.5, 0.98, 1.78], [1.7, 0.78, 2.55], 43),
      },
      { t: P.lie - 0.15, from: lens([3.0, 1.08, 3.55], [1.0, 0.92, 3.85], 34) },
      { t: P.paying - 0.15, from: lens([3.1, 1.06, 2.95], [1.3, 0.88, 3.15], 34) },
      { t: P.me - 0.25, from: lens([2.8, 1.1, 1.62], [1.75, 0.94, 1.6], 46) },
      { t: P.owl - 0.3, from: OWL_LENS, to: OWL_CLOSER },
    ],
  }),
};

/* -------------------------------------------------------------- the market */

/** Real play down the Row, for as long as he tells of it. */
const ROW_LONG: FilmShot = (() => {
  const short = FIRST_CUT.find((shot) => shot.id === 'row-play');
  if (short === undefined) throw new Error('No row-play shot');
  const seconds = lasts('N-08') + 0.4;
  return told(
    {
      ...short,
      id: 'row-long',
      across: 390,
      seconds,
      /* Along the houses, then over the crossing: not into those who wait for the bus. */
      hands: [
        { kind: 'stick', t: 0.3, until: 1.5, lean: [0, -1] },
        { kind: 'stick', t: 1.55, until: seconds - 0.1, lean: [0.75, -0.65] },
      ],
    },
    'N-08',
    0.35,
  );
})();

/** The Row's own pavement, under the lit windows: he has his coffee already. */
const CART = { x: -14.3 } as const;
const BUY_Z = 18.55;
const M = (() => {
  const free = 0.4;
  const whole = free + lasts('F2-05') + 1.0;
  const moving = whole + lasts('N-09') + 0.6;
  return { free, whole, moving, end: moving + lasts('F2-08') + 0.5 };
})();
const MARKET: FilmShot = {
  id: 'market',
  stage: 'acted',
  page: 'index.html',
  query: `${STREET}&at=home-kerb&${away(30, 18.75)}&hour=17.8`,
  ...staged({
    seconds: M.end,
    stage: {
      alone: true,
      cast: [
        actor('freeloader', CART.x, BUY_Z, 20, {
          y: PAVE,
          face: 'happy',
          armful: { ahead: 0.32, up: 0.66, apart: 0.16 },
        }),
        actor('billpayer', CART.x + 1.0, BUY_Z + 0.2, 330, { y: PAVE, face: 'deadpan' }),
        actor('boss', CART.x - 1.3, BUY_Z + 0.5, 60, {
          y: PAVE,
          clip: 'hands-hips',
          face: 'cheeky',
        }),
      ],
      food: [{ id: 'good-coffee', held: 'freeloader' }],
      light: { fill: 14, face: { from: [CART.x, 2.2, BUY_Z + 2], color: WARM, strength: 0.8 } },
    },
    said: [
      { id: 'F2-05', t: M.free },
      { id: 'N-09', t: M.whole },
      { id: 'F2-08', t: M.moving },
    ],
    beats: [
      { t: M.free + lasts('F2-05') + 0.1, cast: { freeloader: { face: 'cheeky' } } },
      { t: M.moving - 0.1, cast: { boss: { clip: 'argue-point' }, freeloader: { face: 'gasp' } } },
    ],
    cuts: [
      {
        t: 0,
        from: lens([CART.x + 0.7, 1.2, BUY_Z + 3.1], [CART.x + 0.2, 0.92, BUY_Z], 38),
        to: lens([CART.x + 0.6, 1.15, BUY_Z + 2.7], [CART.x + 0.15, 0.94, BUY_Z], 36),
      },
      {
        t: M.whole - 0.2,
        from: lens([CART.x + 0.3, 1.12, BUY_Z + 2.3], [CART.x + 1.0, 0.98, BUY_Z + 0.2], 32),
      },
      {
        t: M.moving - 0.2,
        from: lens([CART.x - 0.2, 1.1, BUY_Z + 3.0], [CART.x - 1.2, 0.95, BUY_Z + 0.5], 34),
      },
    ],
  }),
};

/* -------------------------------------------------------------- the square */

/** Out of the picture: past the end of the hall. */
const GONE_X = 400;
const RUN_S = 0.3 + lasts('F2-10');
/** The lit pavement on the square's north side: the square itself has a bandstand in the way. */
const N = { x: -77.5, z: -32.65 } as const;
const RUN: FilmShot = {
  id: 'square-run',
  stage: 'acted',
  page: 'index.html',
  query: `${STREET}&at=deep-end-front&${away(-60, -31)}&hour=18.4`,
  ...staged({
    seconds: RUN_S + 1.6,
    stage: {
      alone: true,
      cast: [
        actor('boss', N.x + 0.2, N.z + 0.4, 15, { y: PAVE, clip: 'phone', face: 'gasp' }),
        actor('billpayer', N.x - 0.85, N.z - 0.35, 25, { y: PAVE, face: 'deadpan' }),
        actor('freeloader', N.x - 1.9, N.z + 0.5, 35, { y: PAVE, face: 'happy' }),
        actor('gymbro', N.x + 1.4, N.z - 0.2, 350, { y: PAVE, clip: 'pose-flex', face: 'cheeky' }),
      ],
      light: { fill: 16 },
    },
    said: [{ id: 'F2-10', t: 0.4 }],
    walks: {
      boss: [N.x + 8.2, N.z + 0.5, RUN_S, RUN_S + 2.3],
      gymbro: [N.x + 9.6, N.z - 0.2, RUN_S, RUN_S + 2.3],
      billpayer: [N.x + 7.0, N.z, RUN_S + 0.1, RUN_S + 2.5],
      freeloader: [N.x + 5.8, N.z + 0.5, RUN_S + 0.25, RUN_S + 2.7],
    },
    beats: [
      { t: RUN_S - 0.25, cast: { gymbro: { clip: null, face: 'gasp' } } },
      { t: RUN_S, cast: { boss: { clip: null } } },
    ],
    cuts: [
      {
        t: 0,
        from: lens([N.x + 0.9, 1.18, N.z + 4.0], [N.x - 0.1, 0.92, N.z + 0.2], 40),
        to: lens([N.x + 0.8, 1.15, N.z + 3.5], [N.x, 0.94, N.z + 0.2], 38),
      },
      {
        t: RUN_S,
        from: lens([N.x + 8.6, 1.1, N.z + 3.4], [N.x + 1.5, 0.85, N.z + 0.2], 38),
        to: lens([N.x + 9.0, 1.1, N.z + 3.6], [N.x + 5.0, 0.85, N.z + 0.2], 42),
      },
    ],
  }),
};

/* ------------------------------------------------------------- the station */

const T = (() => {
  const five = 0.4;
  const proof = five + lasts('F2-11') + 0.2;
  const four = proof + lasts('N-13') + 0.2;
  const gate = four + lasts('F2-12') + 0.35;
  return { five, proof, four, gate, end: gate + 1.2 + lasts('F2-13') + 0.4 };
})();
/** The wide gate at the end of the line, for prams, parcels and staff. */
const STAFF_GATE = { x: 5.9, z: -19 } as const;
const TICKETS: FilmShot = {
  id: 'tickets',
  stage: 'acted',
  page: 'rail.html',
  query: 'view=concourse&panel=off&hour=19&minute=12',
  ...staged({
    seconds: T.end,
    stage: {
      alone: true,
      cast: [
        actor('billpayer', -30.2, -5, 285, { clip: 'press-button', face: 'deadpan' }),
        actor('boss', -29.0, -5.5, 280, { clip: 'hands-hips', face: 'cheeky' }),
        actor('freeloader', -28.7, -4.3, 285, { face: 'happy' }),
        actor('gymbro', -27.6, -5.5, 280, { clip: 'pose-arms-folded', face: 'cheeky' }),
        /* Others with a train to catch, well behind. */
        actor('student', -22, -9.5, 270),
        actor('nurse', -33, -11, 90),
        actor('banker', -20, -12.5, 270),
      ],
      light: {
        fill: 16,
        face: {
          color: '#ffe6c4',
          strength: 1.1,
          who: ['billpayer', 'boss', 'freeloader', 'gymbro'],
        },
      },
    },
    onTime: true,
    walks: {
      student: [-34, -9.5, 0, T.end],
      nurse: [-19, -11, 0, T.end],
      banker: [-31, -12.5, 0, T.end],
      freeloader: [STAFF_GATE.x - 0.15, STAFF_GATE.z + 2.6, T.gate, T.gate + 1.6],
    },
    said: [
      { id: 'F2-11', t: T.five },
      { id: 'N-13', t: T.proof, over: true },
      { id: 'F2-12', t: T.four },
      { id: 'F2-13', t: T.gate + 1.2 },
    ],
    beats: [
      { t: T.proof, cast: { billpayer: { clip: 'receive' } } },
      {
        t: T.gate - 0.02,
        cast: {
          freeloader: {
            x: STAFF_GATE.x - 0.1,
            z: STAFF_GATE.z + 4.6,
            facing: 180,
            clip: null,
            face: 'cheeky',
          },
          boss: {
            x: STAFF_GATE.x - 1.25,
            z: STAFF_GATE.z + 4.4,
            facing: 165,
            clip: 'argue-point',
            face: 'gasp',
          },
          billpayer: {
            x: STAFF_GATE.x + 1.0,
            z: STAFF_GATE.z + 4.7,
            facing: 190,
            clip: 'facepalm',
          },
          gymbro: { x: GONE_X, z: 0 },
        },
      },
    ],
    cuts: [
      {
        t: 0,
        from: lens([-29.4, 1.2, -1.9], [-29.35, 0.88, -4.95], 40),
        to: lens([-29.45, 1.18, -2.2], [-29.4, 0.9, -4.95], 38),
      },
      { t: T.four - 0.2, from: lens([-30.0, 1.1, -2.6], [-28.7, 0.92, -4.35], 34) },
      {
        t: T.gate,
        /* On his side of the gate: through its glass he looked like a ghost. */
        from: lens(
          [STAFF_GATE.x - 0.5, 1.12, STAFF_GATE.z + 0.75],
          [STAFF_GATE.x - 0.25, 0.9, STAFF_GATE.z + 3.6],
          52,
        ),
        to: lens(
          [STAFF_GATE.x - 0.5, 1.12, STAFF_GATE.z + 0.7],
          [STAFF_GATE.x - 0.4, 0.92, STAFF_GATE.z + 3.6],
          50,
        ),
      },
    ],
  }),
};

const SEAT_Z = -30.395;
const S = (() => {
  const window = 0.3;
  const free = window + lasts('N-14') + 0.25;
  const taken = free + lasts('F2-17') + 0.35;
  return { window, free, taken, end: taken + lasts('F2-18') + 0.6 };
})();
const SEAT: FilmShot = {
  id: 'train-seat',
  stage: 'acted',
  page: 'rail.html',
  query: 'view=interior&panel=off&hour=19&minute=12',
  ...staged({
    seconds: S.end,
    stage: {
      alone: true,
      cast: [
        actor('gymbro', 15.0, SEAT_Z, 180, { seat: 0.15, clip: 'seated', face: 'cheeky' }),
        actor('billpayer', 15.7, -31.45, 330, { face: 'deadpan' }),
        actor('boss', 17.0, SEAT_Z, 180, { seat: 0.15, clip: 'seated-phone', face: 'cheeky' }),
        actor('freeloader', 17.6, SEAT_Z, 190, { seat: 0.15, clip: 'seated-doze', face: 'asleep' }),
      ],
      food: [{ id: 'his-bag', good: 'duffel-bag', x: 15.55, y: 0.17, z: SEAT_Z, turn: 0 }],
      light: { fill: 8 },
    },
    said: [
      { id: 'N-14', t: S.window, over: true },
      { id: 'F2-17', t: S.free },
      { id: 'F2-18', t: S.taken },
    ],
    beats: [
      { t: S.taken, cast: { gymbro: { clip: 'seated-talk' } } },
      /* A step back, out of the lens's way. */
      { t: S.taken - 0.17, cast: { billpayer: { x: 14.55, z: -31.9, facing: 40 } } },
      { t: S.taken + lasts('F2-18') + 0.1, cast: { billpayer: { face: 'eye-roll' } } },
    ],
    cuts: [
      {
        t: 0,
        from: lens([18.8, 1.38, -32.3], [15.7, 0.68, -30.8], 46),
        to: lens([18.6, 1.3, -32.35], [15.6, 0.68, -30.8], 44),
      },
      { t: S.free - 0.2, from: lens([14.3, 1.1, -30.75], [15.75, 0.92, -31.45], 44) },
      {
        t: S.taken - 0.15,
        from: lens([16.1, 1.0, -32.5], [15.3, 0.62, SEAT_Z], 42),
        to: lens([16.0, 0.98, -32.35], [15.3, 0.62, SEAT_Z], 38),
      },
    ],
  }),
};

/* ----------------------------------------------------------------- the bar */

const B = (() => {
  const five = 0.35;
  const mine = five + lasts('F2-28') + 0.45;
  return { five, mine, end: mine + lasts('N-16') + 0.4 };
})();
const BAR_TOP = 1.1;
const BAR: FilmShot = {
  id: 'bar',
  stage: 'acted',
  page: 'nightlife.html',
  query: CLUB,
  ...staged({
    seconds: B.end,
    stage: {
      /* The bar's own guests stood where the order is given: ours, and somebody to serve them. */
      alone: true,
      cast: [
        actor('billpayer', -3.75, -5.55, 350, { face: 'deadpan', clip: 'talk' }),
        actor('server', -5.1, -7.45, 20, { clip: 'bar-serve' }),
        actor('freeloader', -5.6, -5.4, 30, { clip: 'cheer', face: 'giggle' }),
      ],
      /* Five of them, and four who came. */
      food: [0, 1, 2, 3, 4].map((i) => ({
        id: 'water-bottle',
        x: -5.35 + i * 0.25,
        y: BAR_TOP,
        z: -6.42,
      })),
      light: {
        fill: 12,
        face: {
          from: [-5.2, 2.0, -3.6],
          color: '#ffcf9a',
          strength: 1.1,
          who: ['billpayer', 'freeloader'],
        },
      },
    },
    said: [
      { id: 'F2-28', t: B.five },
      { id: 'N-16', t: B.mine, over: true },
    ],
    beats: [{ t: B.mine, cast: { billpayer: { clip: 'receive' } } }],
    cuts: [
      {
        t: 0,
        from: lens([-4.0, 1.22, -2.9], [-4.3, 1.0, -5.8], 38),
        to: lens([-4.05, 1.2, -3.25], [-4.35, 1.03, -5.8], 38),
      },
    ],
  }),
};

/* ---------------------------------------------------------- his own hours */

/** He stands behind the door this long, and says so, before it opens. */
const HEARD = lasts('N-35') + 0.95;
const D = (() => {
  const slept = HEARD + 0.5;
  const resting = slept + lasts('N-25') + 0.45;
  const hours = resting + lasts('N-26') + 0.4;
  const again = hours + lasts('F2-09') + 0.45;
  return { slept, resting, hours, again, end: again + lasts('F2-35') + 0.7 };
})();
const FOUR = lens([0.78, 0.92, 2.7], [0.1, 0.93, 2.7], 48);
const ONTO_OWL = lens([0.45, 1.34, 2.9], [1.95, 0.97, 2.8], 38);
const DOOR_STAGE = staged({
  seconds: D.end,
  stage: {
    cast: [
      actor('nightowl', DOOR.x + 1.85, DOOR.z + 0.1, 268, { face: 'neutral' }),
      actor('boss', FAR_OFF, DOOR.z - 0.26, 92, { face: 'cheeky' }),
      actor('billpayer', FAR_OFF, DOOR.z + 0.58, 90, { face: 'sleepy', look: OWL_AT_DOOR }),
      actor('gymbro', FAR_OFF, DOOR.z - 0.7, 92, { face: 'yawn', look: OWL_AT_DOOR }),
      actor('freeloader', FAR_OFF, DOOR.z + 0.3, 84, { face: 'happy' }),
    ],
    light: {
      face: {
        from: [2.6, 1.7, 3.3],
        color: WARM,
        strength: 1.4,
        who: ['boss', 'billpayer', 'gymbro', 'freeloader'],
      },
    },
  },
  said: [
    { id: 'N-35', t: 0.35, over: true },
    { id: 'N-25', t: D.slept },
    { id: 'N-26', t: D.resting },
    { id: 'F2-09', t: D.hours },
    { id: 'F2-35', t: D.again },
  ],
  beats: [
    {
      t: HEARD - 0.7,
      cast: {
        nightowl: { face: 'happy' },
        boss: { x: DOOR.x - 1.4 },
        billpayer: { x: DOOR.x - 1.05 },
        gymbro: { x: DOOR.x - 1.05 },
        freeloader: { x: DOOR.x - 1.8 },
      },
    },
    { t: D.slept - 0.1, cast: { billpayer: { face: 'deadpan' }, gymbro: { face: 'deadpan' } } },
    { t: D.resting - 0.1, cast: { nightowl: { clip: 'shrug', face: 'cheeky' } } },
    { t: D.hours - 0.1, cast: { nightowl: { clip: 'talk', face: 'happy' } } },
    { t: D.again - 0.1, cast: { boss: { face: 'deadpan' } } },
  ],
  cuts: [
    {
      t: 0,
      from: lens([0.6, 1.36, 3.0], [1.95, 0.98, 2.8], 38),
      to: lens([0.72, 1.34, 2.98], [1.95, 1.0, 2.8], 36),
    },
    { t: HEARD, from: FOUR },
    { t: D.resting - 0.2, from: ONTO_OWL },
    { t: D.again - 0.2, from: FOUR, to: lens([0.66, 0.92, 2.7], [0.1, 0.93, 2.7], 46) },
  ],
});
const onOwl = (t: number): boolean => t < HEARD || (t >= D.resting - 0.2 && t < D.again - 0.2);
const HIS_HOURS_LONG: FilmShot = {
  id: 'his-hours-long',
  stage: 'acted',
  page: 'stills.html',
  query: `${FLAT}&hour=23.2`,
  ...DOOR_STAGE,
  at: (t) => {
    const spec = DOOR_STAGE.at(t);
    if (!onOwl(t)) return spec;
    const lamp = { from: [-1.8, 1.86, 3.4], color: '#ffd9a0', strength: 1.7 } as const;
    return { ...spec, light: { face: { ...lamp, who: ['nightowl'] } } };
  },
};

/* ------------------------------------------------- the night, further out */

/** The Green's rink: the lake is frozen, and he shows them how it is done. */
const ICE = { x: 11.5, y: -0.32, z: 24.6 } as const;
const RINK: FilmShot = {
  id: 'rink',
  stage: 'acted',
  page: 'districts.html',
  query: 'district=green&panel=off&season=winter&hour=19.8',
  ...staged({
    seconds: lasts('N-29') + 0.7,
    stage: {
      cast: [
        actor('gymbro', ICE.x, ICE.z, 20, { y: ICE.y, clip: 'pose-flex', face: 'cheeky' }),
        actor('freeloader', ICE.x + 1.5, ICE.z - 0.5, 340, {
          y: ICE.y,
          clip: 'listen',
          face: 'happy',
        }),
        actor('boss', ICE.x - 1.6, ICE.z - 0.7, 30, { y: ICE.y, clip: 'hands-hips' }),
        actor('billpayer', ICE.x - 2.7, ICE.z + 0.1, 40, { y: ICE.y, face: 'deadpan' }),
      ],
      /* The cafe's lamps, on the faces turned from it. */
      light: {
        fill: 46,
        face: { from: [ICE.x + 1, 2.4, ICE.z + 5], color: '#ffe0b4', strength: 1.5 },
      },
    },
    said: [{ id: 'N-29', t: 0.2, over: true }],
    beats: [
      { t: 1.9, cast: { gymbro: { clip: 'slip-fall', face: 'gasp' } } },
      {
        t: 2.6,
        cast: { freeloader: { clip: 'laugh', face: 'laughing' }, boss: { clip: 'facepalm' } },
      },
    ],
    cuts: [
      {
        t: 0,
        from: lens([ICE.x + 1.2, 1.3, ICE.z + 5.2], [ICE.x - 0.4, 0.45, ICE.z], 44),
        to: lens([ICE.x + 1.05, 1.2, ICE.z + 4.8], [ICE.x - 0.4, 0.42, ICE.z], 43),
      },
      /* Near enough to see his face go. */
      {
        t: 1.25,
        from: lens([ICE.x + 0.75, 0.62, ICE.z + 2.7], [ICE.x - 0.02, 0.32, ICE.z], 42),
        to: lens([ICE.x + 0.6, 0.45, ICE.z + 2.3], [ICE.x - 0.02, 0.12, ICE.z + 0.1], 42),
      },
    ],
  }),
};

/** The Glasshouse's front door, from the hall: in he comes. */
const LET_IN: FilmShot = {
  id: 'let-in',
  stage: 'acted',
  page: 'stills.html',
  query: `${GLASS}&hour=0.7`,
  ...staged({
    seconds: lasts('N-36') + 1.3,
    stage: {
      cast: [
        actor('freeloader', 1.6, 6.85, 335, { face: 'happy' }),
        actor('gymbro', FAR_OFF, 7.6, 90, { face: 'deadpan' }),
      ],
      /* The snow he stands in: past the sill the set has no ground. */
      banks: [{ x: -2.6, y: -0.05, z: 7.6, width: 6, depth: 9, height: 0.1, slope: 0.3, seed: 4 }],
      light: { fill: 10, face: { from: [2.4, 1.9, 8.6], color: WARM, strength: 1 } },
    },
    said: [{ id: 'N-36', t: 0.75 }],
    beats: [
      { t: 0.25, cast: { gymbro: { x: -0.45 } } },
      { t: 0.7, cast: { freeloader: { clip: 'talk' } } },
      { t: 0.75 + lasts('N-36'), cast: { gymbro: { clip: 'eye-roll' } } },
    ],
    cuts: [
      {
        t: 0,
        from: lens([3.2, 1.2, 8.5], [0.75, 0.92, 7.35], 42),
        to: lens([3.0, 1.18, 8.4], [0.7, 0.92, 7.35], 41),
      },
    ],
  }),
};

/* -------------------------------------------------- the one with no joke */

const Q = (() => {
  const loved = 0.8;
  const next = loved + lasts('N-32') + 0.9;
  const ticket = next + lasts('N-33') + 1.0;
  return { loved, next, ticket, end: ticket + lasts('N-34') + 2.7 };
})();
const QUIET: FilmShot = {
  id: 'quiet',
  stage: 'acted',
  page: 'index.html',
  query: `${STREET}&at=home-kerb&${away(30, 18.75)}&hour=4.33&weather=snow`,
  ...staged({
    seconds: Q.end,
    stage: {
      alone: true,
      cast: [
        /* On the step, close together: it is four, and it is cold. */
        actor('boss', STEP.x - 0.32, 17.45, 8, { seat: STEP_TOP, face: 'neutral' }),
        actor('freeloader', STEP.x + 0.42, 17.45, 352, { seat: STEP_TOP, face: 'sleepy' }),
        actor('billpayer', STEP.x + 1.25, STEP.z - 0.85, 335, { y: PAVE, face: 'neutral' }),
        actor('gymbro', STEP.x - 1.2, STEP.z - 0.8, 25, { y: PAVE, face: 'neutral' }),
      ],
      light: { fill: 8, face: { from: [STEP.x, 2.2, 20.6], color: WARM, strength: 0.35 } },
    },
    said: [
      { id: 'N-32', t: Q.loved },
      { id: 'N-33', t: Q.next },
      { id: 'N-34', t: Q.ticket },
    ],
    beats: [
      { t: Q.next - 0.3, cast: { boss: { look: [STEP.x - 1.2, 1.0, STEP.z - 0.8] } } },
      {
        t: Q.ticket + lasts('N-34') + 0.1,
        cast: {
          boss: { look: [STEP.x + 1.25, 1.0, STEP.z - 0.85] },
          freeloader: { look: [STEP.x + 1.25, 1.0, STEP.z - 0.85], face: 'happy' },
          gymbro: { look: [STEP.x + 1.25, 1.0, STEP.z - 0.85] },
        },
      },
    ],
    cuts: [
      {
        t: 0,
        from: lens([STEP.x + 0.2, 1.0, 21.4], [STEP.x, 0.74, 17.8], 38),
        to: lens([STEP.x + 0.15, 0.98, 20.9], [STEP.x, 0.74, 17.8], 36),
      },
      {
        t: Q.next - 0.45,
        from: lens([STEP.x - 0.55, 1.08, STEP.z + 1.35], [STEP.x - 1.2, 0.98, STEP.z - 0.8], 32),
      },
      {
        t: Q.ticket - 0.5,
        from: lens([STEP.x + 0.75, 1.1, STEP.z + 1.35], [STEP.x + 1.25, 0.99, STEP.z - 0.85], 33),
        to: lens([STEP.x + 0.8, 1.1, STEP.z + 1.1], [STEP.x + 1.25, 1.0, STEP.z - 0.85], 31),
      },
      {
        t: Q.ticket + lasts('N-34') + 0.35,
        from: lens([STEP.x + 0.1, 1.0, 21.2], [STEP.x, 0.76, 17.8], 38),
        to: lens([STEP.x + 0.1, 1.05, 21.7], [STEP.x, 0.8, 17.8], 38),
      },
    ],
  }),
};

/* ------------------------------------------- the city, with nobody in the way */

const keys = (...list: readonly WorldKey[]): WorldMove => ({ kind: 'keys', keys: list });
const push = (metres: number, rise = 0, pan = 0): WorldMove => ({
  kind: 'push',
  metres,
  rise,
  pan,
});
const place = (
  id: string,
  page: string,
  query: string,
  seconds: number,
  move: WorldMove,
  line?: string,
): FilmShot => {
  const shot: FilmShot = { id, stage: 'empty', page, query, seconds, move };
  return line === undefined ? shot : told(shot, line, id === 'city-aerial' ? 0.6 : 0.2);
};
const CITY = `${STREET}&at=home-kerb`;

/** Three in the morning, in three places: one line runs over all of them. */
const UP_LATE = [2.75, 1.5, 2.3] as const;
const SMALL_HOURS: readonly FilmShot[] = [
  {
    ...split(
      /* From the street: the ward itself has no ceiling, and noon at its windows. */
      place('ward', 'index.html', `${STREET}&at=the-mend-front&hour=21.5`, UP_LATE[0], {
        kind: 'walk',
        metres: 1.5,
        pan: 10,
        eye: 2.2,
        back: 9,
        turn: -35,
      }),
      'Three in the morning. The ward is up.',
    ),
    sounds: [{ t: 0.15, file: 'assets/library/voiceover/N-22.mp3', voice: true }],
  },
  split(
    place(
      'harbour',
      'coast.html',
      'district=coast&panel=off&view=night',
      UP_LATE[1],
      push(4, 0.3, 4),
    ),
    'The harbour is up.',
  ),
  split(
    place('lampside', 'nightlife.html', 'view=parade&time=night&panel=off', UP_LATE[2], push(5)),
    'Lampside never sat down.',
  ),
];

/** Down the cycle lane ahead of whoever is riding home tonight, at his own pace. */
const BIKES: FilmShot = told(
  {
    id: 'bikes',
    stage: 'acted',
    page: 'index.html',
    query: `${CITY}&hour=16.8`,
    seconds: lasts('N-37') + 1.6,
    meet: { x: [-4, 4], z: [21.9, 22.9] },
    at: (t) => {
      const x = -2.5 - 4.17 * t;
      return { cam: lens([x - 10 + t * 0.95, 2 - t * 0.12, 22.7], [x + 3, 1, 22.5], 32), cast: [] };
    },
  },
  'N-37',
  1.35,
);

/** The square's lit side, and those who are not going home. */
const STROLL = [
  ['student', 'nurse', -66.4, -31.9, -1],
  ['musician', 'influencer', -78.5, -32.45, 1],
  ['caretaker', 'cook', -73, -34, -1],
  ['rider', 'server', -87, -31.9, 1],
] as const;
const SQUARE: FilmShot = (() => {
  const seconds = lasts('N-11') + 0.35;
  /* Two and two, a walk of a metre a second and a bit. */
  const paired = STROLL.flatMap(([a, b, x, z, way]) =>
    [a, b].map((id, i) => ({ id, x: x + i * 0.15, z: z + i * 0.62, way })),
  );
  return told(
    {
      id: 'square-walk',
      stage: 'acted',
      page: 'index.html',
      query: `${STREET}&at=deep-end-front&${away(-60, -31)}&hour=18.4`,
      ...staged({
        seconds,
        stage: {
          cast: paired.map(({ id, x, z, way }) =>
            actor(id, x, z, way > 0 ? 90 : 270, { y: PAVE, face: 'happy' }),
          ),
          light: { fill: 14 },
        },
        walks: Object.fromEntries(
          paired.map(({ id, x, z, way }) => [id, [x + way * 1.15 * seconds, z, 0, seconds]]),
        ),
        cuts: [
          {
            t: 0,
            from: lens([-63, 2.6, -28.4], [-84, 2.6, -33.4], 46),
            to: lens([-67.5, 1.7, -28.9], [-86, 2.1, -33.2], 44),
          },
        ],
      }),
    },
    'N-11',
    0.2,
  );
})();

/** The hall's lamps are down for the night; the sleepers are to be seen all the same. */
const LAMPS_UP: Grade = { curve: '0/0 0.2/0.3 0.6/0.74 1/1', saturation: 1 };

const PLACES: readonly FilmShot[] = [
  /* Down the Row from the east at blue dusk. */
  place(
    'city-aerial',
    'index.html',
    `${CITY}&hour=17.4`,
    lasts('N-02') + 0.9,
    keys(
      { t: 0, pos: [96, 88, 32], look: [-18, 0, 18] },
      { t: 3.6, pos: [34, 36, 26], look: [-18, 3, 17.5] },
      { t: 7.4, pos: [-3, 9, 25.2], look: [-18.5, 3, 17] },
    ),
    'N-02',
  ),
  place(
    'mall-kitchens',
    'mall.html',
    'view=foodcounters&panel=off&hour=19',
    lasts('N-10') + 0.35,
    push(3, 0, 8),
    'N-10',
  ),
  SQUARE,
  place(
    'station-front',
    'rail.html',
    'view=forecourt&panel=off&hour=19&minute=2',
    lasts('N-12') + 0.35,
    keys(
      { t: 0, pos: [-20, 13, 66], look: [2, 7, -8], fov: 48 },
      { t: 5.2, pos: [-6, 2.4, 24], look: [0, 3.4, -4], fov: 50 },
    ),
    'N-12',
  ),
  place(
    'club-aerial',
    'index.html',
    `${STREET}&at=deep-end-front&hour=21.5`,
    lasts('N-15') + 0.2,
    keys(
      { t: 0, pos: [-34, 58, 26], look: [-84, 0, -24] },
      { t: 2.8, pos: [-56, 32, 4], look: [-86, 2, -30] },
      { t: 5.6, pos: [-74, 11, -16], look: [-88.6, 3, -35] },
    ),
    'N-15',
  ),
  ...SMALL_HOURS,
  place(
    'airport-night',
    'airport.html',
    'view=hall&panel=off&people=1&hour=2.6',
    lasts('N-31') + 0.4,
    keys(
      { t: 0, pos: [24, 1.6, 27.2], look: [21.2, 0.9, 20], fov: 50 },
      { t: 3.4, pos: [22.9, 1.4, 25.2], look: [21.2, 0.85, 20], fov: 46 },
    ),
    'N-31',
  ),
  place(
    'late-aerial',
    'index.html',
    `${CITY}&hour=3.2`,
    lasts('N-23') + 1.0,
    keys(
      { t: 0, pos: [44, 24, 25.6], look: [-40, 9, 20] },
      { t: 4.2, pos: [14, 13, 25], look: [-40, 6, 20] },
    ),
    'N-23',
  ),
];

export const SHOTS: readonly FilmShot[] = [
  ...FIRST_CUT.map((shot) => TOLD[shot.id]?.(shot) ?? shot),
  HOOK_LONG,
  GAP,
  UNREAD_LONG,
  WHO,
  PLAN_LONG,
  MARKET,
  RUN,
  TICKETS,
  SEAT,
  BAR,
  HIS_HOURS_LONG,
  RINK,
  LET_IN,
  QUIET,
  ROW_LONG,
  BIKES,
  ...PLACES.map((shot) => (shot.id === 'airport-night' ? { ...shot, grade: LAMPS_UP } : shot)),
];
