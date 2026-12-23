/**
 * The City Never Sleeps, first cut (`docs/films/night/shots.md`): the shots
 * whose sets have been looked at. The others join as their places are seen.
 */

import type { Grade } from '../grade.ts';
import type { FilmShot } from '../shot.ts';
import { actor, lens, staged, stretch } from './kit.ts';

/* ---------------------------------------------------------------- the flat */

/** With the street outside, the flat's front door has its landing behind it. */
const FLAT = 'set=flat';
const OWL = actor('nightowl', 4.2, 3.9, 180, {
  on: { home: 'flat', thing: 'sofa', seat: 0 },
  clip: 'seated-doze',
  face: 'asleep',
});
const OWL_SHOES = {
  id: 'owl-shoes',
  prop: { kind: 'slippers', width: 0.36, depth: 0.28, height: 0.1 },
  x: 3.35,
  y: 0.012,
  z: 3.15,
  turn: 25,
} as const;
const OWL_LENS = lens([4.0, 1.0, 1.35], [4.4, 0.56, 3.9], 38);

const OWL_CLOSER = lens([4.0, 0.98, 1.65], [4.4, 0.62, 3.9], 36);
/** His phone, near the edge of the low table: it buzzes itself towards the drop. */
const HIS_PHONE = {
  id: 'his-phone',
  good: 'phone-handset',
  x: 3.98,
  y: 0.41,
  z: 2.58,
  turn: 200,
  lie: true,
} as const;

const PLAN: FilmShot = {
  id: 'plan',
  stage: 'acted',
  page: 'stills.html',
  query: `${FLAT}&hour=17.1`,
  ...staged({
    seconds: 8,
    stage: {
      cast: [
        actor('boss', 2.3, 2.3, 85, { clip: 'talk', face: 'cheeky' }),
        actor('billpayer', 1.75, 1.6, 80, {
          clip: 'listen',
          face: 'deadpan',
          look: [2.3, 0.9, 2.3],
        }),
        actor('gymbro', 1.0, 3.9, 95, { clip: 'pose-arms-folded', face: 'cheeky' }),
        actor('freeloader', 1.3, 3.15, 95, { face: 'happy', look: [4.2, 0.8, 3.9] }),
        OWL,
      ],
      /* He came from outside, early: his things are where he stepped out of them. */
      food: [OWL_SHOES, HIS_PHONE],
      /* The standing lamp in the shot, on the one who speaks by the dark front door. */
      light: {
        face: {
          from: [3.1, 1.35, 1.35],
          color: '#ffd9a8',
          strength: 1.1,
          who: ['boss', 'nightowl'],
        },
      },
    },
    said: [
      { id: 'F2-42', t: 0.45 },
      { id: 'F2-19', t: 4.9 },
    ],
    beats: [
      { t: 2.4, cast: { boss: { clip: 'listen', facing: 70, look: [4.2, 0.8, 3.9] } } },
      /*
       * Two clear seconds of him fast asleep. The doze jerks up by itself at
       * 4.85: one eye open for the line, and gone again.
       */
      { t: 4.7, cast: { nightowl: { face: 'wink' } } },
      { t: 6.2, cast: { nightowl: { face: 'asleep' } } },
      {
        t: 6.7,
        over: 1.1,
        cast: {
          boss: { clip: null, speed: 0.75, facing: 275, x: 1.55, z: 2.4, face: 'cheeky' },
          billpayer: { clip: null, speed: 0.75, facing: 300, x: 1.05, z: 2.0 },
          gymbro: { clip: null, speed: 0.75, facing: 200, x: 0.95, z: 3.2 },
          freeloader: { clip: null, speed: 0.75, facing: 268, x: 0.7, z: 2.75 },
        },
      },
    ],
    cuts: [
      {
        t: 0,
        from: lens([4.75, 0.98, 1.72], [1.7, 0.76, 2.6], 46),
        to: lens([4.5, 0.98, 1.78], [1.7, 0.78, 2.55], 43),
      },
      { t: 2.75, from: OWL_LENS, to: OWL_CLOSER },
      { t: 6.6, from: lens([4.75, 0.98, 1.72], [1.1, 0.72, 2.65], 42) },
    ],
  }),
};

/** When it buzzes, and how far each buzz takes it, metres. */
const BUZZES = [0.3, 1.1, 1.9] as const;
const BUZZ = { seconds: 0.45, goes: 0.05 } as const;
const crept = (t: number): number =>
  BUZZES.reduce(
    (far, from) => far + BUZZ.goes * Math.min(1, Math.max(0, (t - from) / BUZZ.seconds)),
    0,
  );
const buzzing = (t: number): boolean => BUZZES.some((from) => t >= from && t < from + BUZZ.seconds);

const UNREAD_STAGE = staged({
  seconds: 2.6,
  stage: { cast: [OWL], food: [OWL_SHOES] },
  cuts: [{ t: 0, from: OWL_LENS }],
});
const UNREAD: FilmShot = {
  id: 'unread',
  stage: 'acted',
  page: 'stills.html',
  query: `${FLAT}&hour=23.5`,
  ...UNREAD_STAGE,
  at: (t) => {
    const spec = UNREAD_STAGE.at(t);
    const shiver = buzzing(t) ? (Math.floor(t * 24) % 2 === 0 ? 2 : -2) : 0;
    const phone = { ...HIS_PHONE, z: HIS_PHONE.z - crept(t), turn: HIS_PHONE.turn + shiver };
    /* Its screen lights his face with every buzz, and dims again. */
    const since = Math.min(...BUZZES.filter((from) => t >= from).map((from) => t - from));
    const glow = Number.isFinite(since) ? 1.2 * Math.max(0.25, 1 - since / 0.7) : 0;
    const screen = {
      from: [phone.x, phone.y + 0.1, phone.z] as const,
      color: '#cfe0ff',
      strength: glow,
      who: ['nightowl'],
    };
    return { ...spec, food: [...(spec.food ?? []), phone], light: { face: screen } };
  },
};

/* ----------------------------------------------------------- the Deep End */

const CLUB = 'inside=deep-end&panel=off';
const AT_PHONE = [-12.4, 1.0, 0] as const;
/**
 * A huddle, not a row: one low in front, one squeezed in behind, heads
 * together. The Freeloader's far arm is held out round nobody, and that is
 * where the Night Owl would have stood.
 */
const PALS = [
  actor('billpayer', -9.7, -1.2, 282, { face: 'deadpan', look: AT_PHONE }),
  /* At the back, where his arms go up over everybody and across nobody. */
  actor('gymbro', -8.95, -0.92, 272, { face: 'giggle', look: AT_PHONE }),
  actor('boss', -9.25, -0.3, 276, { face: 'cheeky', look: AT_PHONE }),
  actor('freeloader', -9.3, 0.38, 258, {
    face: 'happy',
    look: AT_PHONE,
    armful: { ahead: 0.12, up: 0.86, apart: 1.25 },
  }),
];
/** From the phone that takes the picture; its own light is the flash. */
const PHONE_LENS = lens([-12.55, 1.0, -0.12], [-9, 0.74, -0.12], 37);
const PHONE_LAMP = 24;

const HOOK: FilmShot = {
  id: 'hook-photo',
  stage: 'acted',
  page: 'nightlife.html',
  query: CLUB,
  ...staged({
    seconds: 3.2,
    stage: { cast: PALS, light: { fill: PHONE_LAMP } },
    said: [{ id: 'F2-30', t: 0.15 }],
    flash: 2.25,
    cuts: [{ t: 0, from: PHONE_LENS }],
  }),
};

/** In off the street, down over the full pool as the bass lands. */
const DROP: FilmShot = {
  id: 'drop',
  stage: 'acted',
  page: 'nightlife.html',
  query: CLUB,
  ...staged({
    seconds: 2.6,
    stage: {},
    cuts: [
      {
        t: 0,
        from: lens([-9.4, 1.7, 1.0], [2, 0.5, -0.2], 46),
        to: lens([-7.9, 0.25, 0.55], [2, 0.0, -0.2], 42),
      },
    ],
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
      cast: [actor('gymbro', -1.5, -0.7, 0, { y: -1.15, clip: 'dance-party', face: 'cheeky' })],
      /* The bar's light, on him alone: a lamp at the lens burnt out whoever danced near it. */
      light: { face: { from: [-1.5, 1.6, 2.4], color: '#ffcf9a', strength: 1.2, who: ['gymbro'] } },
    },
    said: [{ id: 'F2-26', t: 0.5 }],
    cuts: [
      {
        t: 0,
        from: lens([-1.6, -0.35, 2.05], [-1.48, -0.42, -0.7], 44),
        to: lens([-1.56, -0.38, 1.6], [-1.48, -0.38, -0.7], 40),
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
    flash: 2.4,
    beats: [
      /* A blink in the flash, and a kick nobody asked for. */
      { t: 2.2, cast: { billpayer: { face: 'sleepy' }, gymbro: { clip: 'dance-party' } } },
      {
        t: 2.6,
        cast: {
          boss: { face: 'suspicious', facing: 300, clip: 'hands-hips' },
          gymbro: { clip: null },
        },
      },
      { t: 2.7, cast: { billpayer: { face: 'deadpan' } } },
      { t: 4.8, cast: { gymbro: { face: 'deadpan', clip: 'shrug' } } },
    ],
    cuts: [
      { t: 0, from: PHONE_LENS },
      { t: 2.7, from: lens([-11.3, 1.0, -0.6], [-9.2, 0.85, -0.15], 34) },
      /* In between the other two, so that he alone answers. */
      { t: 4.9, from: lens([-10.7, 1.02, -0.6], [-8.95, 0.92, -0.86], 28) },
    ],
  }),
};

/* ------------------------------------------------------------- the street */

const STREET = 'play&debug=1&season=winter';
/** The pavement with its snow on, metres. */
const PAVE = 0.17;
/** Number 14's door, and the line the four stand on. */
const STEP = { x: -18.3, z: 18.75 } as const;
/** The top of the front door's lower step, where he sits, metres. */
const STEP_TOP = 0.31;

/** The game's own player, put down behind the lens: he is the Boss too. */
const away = (x: number, z: number): string => `spot=${String(x)},${String(z)},90`;

/** Three-quarter on to the door, low, the lit window at their backs. */
const KEY_LENS = lens([STEP.x + 1.35, 0.95, 22.2], [STEP.x + 0.1, 0.8, 18.1], 35);
const speaker = (x: number, z: number, side: number): ReturnType<typeof lens> =>
  lens([x + side, 1.12, z + 2.1], [x, 1.02, z], 30);

const KEY: FilmShot = {
  id: 'the-key',
  stage: 'acted',
  page: 'index.html',
  query: `${STREET}&at=home-kerb&${away(30, 18.75)}&hour=4.33`,
  ...staged({
    seconds: 9.6,
    stage: {
      cast: [
        /* Under the pot, where a sensible household would keep a spare. */
        actor('billpayer', STEP.x + 1.55, STEP.z - 0.75, 205, {
          y: PAVE,
          clip: 'pick-up',
          face: 'sleepy',
        }),
        actor('boss', STEP.x + 0.1, STEP.z - 0.35, 25, {
          y: PAVE,
          clip: 'hands-hips',
          face: 'cheeky',
        }),
        /* The music stopped an hour ago. */
        actor('gymbro', STEP.x - 1.25, STEP.z + 0.55, 50, {
          y: PAVE,
          clip: 'dance-groove',
          face: 'deadpan',
        }),
        actor('freeloader', STEP.x + 0.75, 17.45, 20, { seat: STEP_TOP, face: 'sleepy' }),
      ],
      light: { fill: 14 },
    },
    said: [
      { id: 'F2-33', t: 0.2 },
      { id: 'F2-34', t: 2.95 },
      { id: 'F2-36', t: 4.55 },
      { id: 'F2-37', t: 6.75 },
    ],
    beats: [
      { t: 2.8, cast: { gymbro: { clip: null } } },
      { t: 4.4, cast: { boss: { clip: 'look-around', face: 'suspicious' } } },
      { t: 6.6, cast: { freeloader: { face: 'happy' } } },
      {
        t: 6.55,
        over: 0.4,
        cast: { boss: { facing: 95 }, billpayer: { clip: null, facing: 320, face: 'deadpan' } },
      },
    ],
    cuts: [
      { t: 0, from: KEY_LENS },
      { t: 2.85, from: speaker(STEP.x - 1.25, STEP.z + 0.55, 0.7) },
      /* The one who planned it asks. */
      {
        t: 4.4,
        from: speaker(STEP.x + 0.1, STEP.z - 0.35, -0.75),
        to: speaker(STEP.x + 0.1, STEP.z - 0.35, -0.55),
      },
      { t: 6.65, from: lens([STEP.x + 1.5, 0.85, 19.9], [STEP.x + 0.7, 0.72, 17.6], 34) },
    ],
  }),
};

const WALK: FilmShot = {
  id: 'long-walk',
  stage: 'acted',
  page: 'index.html',
  query: `${STREET}&at=home-kerb&${away(30, 18.75)}&hour=4.33`,
  ...staged({
    seconds: 3,
    stage: {
      cast: (['boss', 'billpayer', 'gymbro', 'freeloader'] as const).map((id, i) =>
        actor(id, -14.9 + i * 1.05, 18.45, 270, { y: PAVE, face: 'sleepy' }),
      ),
    },
    walks: {
      boss: [-17.9, 18.45],
      billpayer: [-16.8, 18.5],
      gymbro: [-15.8, 18.4],
      freeloader: [-14.6, 18.45],
    },
    cuts: [{ t: 0, from: lens([-20.5, 5.4, 29.5], [-15.7, 1.1, 18.0], 23) }],
  }),
};

const ROPE_Z = -32.95;
const ROPE_STAGE = staged({
  seconds: 6.6,
  stage: {
    cast: [
      actor('boss', -83.2, ROPE_Z + 0.65, 270, { y: PAVE, face: 'cheeky' }),
      actor('billpayer', -82.0, ROPE_Z + 1.05, 270, { y: PAVE, face: 'deadpan' }),
      actor('freeloader', -81.3, ROPE_Z + 0.4, 270, { y: PAVE, face: 'happy' }),
    ],
    light: {
      fill: 16,
      /* The lit shop window along the street, on the one it leaves dark. */
      face: { from: [-82, 1.8, -33.5], color: '#e8ecf6', strength: 7, who: ['boss'] },
    },
  },
  said: [
    { id: 'F2-20', t: 1.25 },
    { id: 'F2-21', t: 3.05 },
    { id: 'F2-22', t: 4.55 },
  ],
  /* Straight past everybody who has been standing there since nine. */
  walks: {
    boss: [-87.95, ROPE_Z + 0.5, 0, 2.45],
    billpayer: [-86.95, ROPE_Z + 0.95, 0, 2.45],
    freeloader: [-86.45, ROPE_Z + 0.3, 0, 2.45],
  },
  beats: [
    {
      t: 2.45,
      cast: {
        boss: { facing: 290, clip: 'hands-hips' },
        billpayer: { facing: 325, clip: 'pose-arms-folded' },
        freeloader: { facing: 285, clip: 'cheer' },
      },
    },
  ],
  cuts: [
    {
      t: 0,
      from: lens([-79.5, 1.6, -28], [-88, 1.8, -34], 42),
      to: lens([-80.3, 1.55, -27.95], [-87.9, 1.7, -33.9], 41),
    },
    /* From the door: his face, coming on, and the whole queue he is leaving behind. */
    {
      t: 1.1,
      from: lens([-90.6, 1.05, -30.9], [-84.8, 0.95, -32.4], 36),
      to: lens([-90.9, 1.05, -30.8], [-87.2, 0.95, -32.4], 34),
    },
    { t: 2.95, from: lens([-88.4, 1.1, -29.9], [-86.95, 0.98, ROPE_Z + 0.95], 32) },
    { t: 4.45, from: lens([-89.9, 1.08, -30.7], [-87.95, 0.95, ROPE_Z + 0.5], 32) },
  ],
});
const ROPE: FilmShot = {
  id: 'rope',
  stage: 'acted',
  page: 'index.html',
  query: `${STREET}&at=deep-end-front&${away(-60, -31)}&hour=22.17`,
  ...ROPE_STAGE,
  at: (t) => {
    const spec = ROPE_STAGE.at(t);
    /* From behind them the shop's light would be on the back of his head. */
    return t < 1.1 ? { ...spec, light: { fill: 10 } } : spec;
  },
};

const ROW: FilmShot = {
  id: 'row-play',
  stage: 'play',
  page: 'index.html',
  query: `${STREET}&at=home-kerb&spot=-15.5,18.6,90&hour=16.75`,
  seconds: 3.2,
  player: { id: 'gymbro', coins: 60, name: 'Gym Bro' },
  hands: [{ kind: 'stick', t: 0.3, until: 3.1, lean: [0, -1] }],
};

const OUT_STAGE = staged({
  seconds: 3.2,
  stage: {
    cast: [
      actor('boss', -11.2, 18.85, 270, { y: PAVE, face: 'cheeky' }),
      actor('gymbro', -10.4, 18.35, 270, { y: PAVE, face: 'giggle' }),
      actor('freeloader', -9.5, 18.9, 270, { y: PAVE, face: 'happy' }),
      actor('billpayer', -8.7, 18.4, 270, { y: PAVE, face: 'deadpan' }),
    ],
    /* The Row's own walkers take this corner in a crowd, straight through them. */
    alone: true,
  },
  walks: {
    boss: [-15.3, 18.85],
    gymbro: [-14.5, 18.35],
    freeloader: [-13.6, 18.9],
    billpayer: [-12.8, 18.4],
  },
  cuts: [
    {
      t: 0,
      from: lens([-13.7, 1.0, 21.3], [-10.2, 0.86, 18.7], 31),
      to: lens([-17.8, 1.0, 21.3], [-14.3, 0.86, 18.7], 31),
    },
  ],
});

/**
 * The way out, the last sun full in their faces and the lens going with them.
 * Who else is out is seen a cut later, in the real game.
 */
const OUT: FilmShot = {
  id: 'row-out',
  stage: 'acted',
  page: 'index.html',
  query: `${STREET}&at=home-kerb&${away(34, 18.75)}&hour=16.75`,
  ...OUT_STAGE,
};

/* ------------------------------------------------------------ the station */

/**
 * Platform 1: the last Copper Line train to Larkhill leaves at 00:30. The
 * platform is laid out as platform 3 is, twenty metres further over. The
 * second car's first two doorways: two in one, one and the bag in the other.
 */
const DOORS = [13.65, 19.85] as const;
/** Far down the line. */
const GONE = 400;
/** Half past midnight: the white floor and the lamps come down, the dark stays where it is. */
const LATE_STATION: Grade = { curve: '0/0 0.25/0.2 0.6/0.42 1/0.74', saturation: 1 };
const TRAIN_STAGE = staged({
  seconds: 8,
  stage: {
    cast: [
      actor('boss', DOORS[0] + 0.2, -52.1, 180, { clip: 'argue', face: 'gasp' }),
      actor('billpayer', DOORS[1], -51.75, 180, { face: 'deadpan' }),
      /* Already in, and glad of it. */
      actor('freeloader', DOORS[0] - 0.66, -51.6, 165, { face: 'giggle' }),
      actor('gymbro', DOORS[1] - 0.1, -58.2, 0, { face: 'gasp' }),
    ],
    /* It got on without him. */
    food: [{ id: 'his-bag', good: 'duffel-bag', x: DOORS[1] - 0.62, y: 0, z: -51.65, turn: 12 }],
    /* The platform's own lamps, over the lens, on the faces that look out. */
    light: {
      face: {
        from: [14.5, 3, -55.5],
        color: '#e9eef6',
        strength: 2,
        who: ['boss', 'freeloader'],
      },
    },
  },
  onTime: true,
  said: [
    { id: 'F2-14', t: 0.4 },
    { id: 'F2-16', t: 2.85 },
  ],
  /* He comes running past the lens and stops a metre short. */
  walks: { gymbro: [DOORS[1], -55, 2.7, 3.6] },
  beats: [
    { t: 3.6, cast: { gymbro: { clip: 'argue-point' } } },
    { t: 4.05, cast: { billpayer: { clip: 'shrug' } } },
    /* The doors: he pulls his paws back in. */
    { t: 4.95, cast: { gymbro: { clip: 'react-jump' } } },
    {
      t: 5.9,
      cast: {
        gymbro: { face: 'deadpan', clip: null },
        /* Out of sight behind the lens, they would stand in the air as the train goes. */
        boss: { z: GONE },
        billpayer: { z: GONE },
        freeloader: { z: GONE },
      },
    },
    /* And what is there to say. */
    { t: 6.7, cast: { gymbro: { clip: 'shrug' } } },
  ],
  cuts: [
    /* Straight in through the open doorway, from his height. */
    {
      t: 0,
      from: lens([13.1, 1.15, -55.0], [13.75, 0.86, -51.9], 40),
      to: lens([13.2, 1.12, -54.6], [13.75, 0.88, -51.9], 38),
    },
    {
      t: 2.7,
      from: lens([20.9, 1.12, -56.9], [19.75, 0.78, -52.6], 32),
      to: lens([20.7, 1.1, -56.4], [19.75, 0.8, -52.6], 30),
    },
    /* Over the shut gate, from where the train was. */
    { t: 5.9, from: lens([19.0, 1.5, -53.12], [20.05, 0.95, -54.95], 38) },
  ],
});
const TRAIN: FilmShot = {
  id: 'last-train',
  stage: 'acted',
  page: 'rail.html',
  /* The doors start to close at 4.9 s and the train pulls out at 6.9 s (`tailwayPlatformShow`). */
  query: 'view=platform&panel=off&hour=0&minute=25.4',
  ...TRAIN_STAGE,
  grade: LATE_STATION,
  /* Left alone, he stands between two lamps: the bounce off the pale floor is on him. */
  at: (t) => {
    const spec = TRAIN_STAGE.at(t);
    /* In the first doorway the train's own riders stood in front of the Boss, one with his tail through him. */
    if (t < 2.7) return { ...spec, alone: true };
    if (t < 5.9) return spec;
    const lamp = { from: [18.2, 2.8, -53.4], color: '#e9eef6', strength: 1.1 } as const;
    return { ...spec, light: { fill: 6, face: { ...lamp, who: ['gymbro'] } } };
  },
};

/* ---------------------------------------------------------------- the map */

const byId = (id: string): string => `[data-testid="${id}"]`;
const RIVERSIDE = 'mainland/riverside';
const GLASSHOUSE = `${RIVERSIDE}/larkhill/fern-close/glasshouse`;
const FLAT_3B = `${RIVERSIDE}/market-row/block-a/number-14/f3/flat-3b`;

/**
 * Real play, held upright (filmed with `--upright`): out comes the phone,
 * the city opens, he finds the house, takes the taxi, and his own face runs
 * along the road. Longer than the film needs; the cut takes the best of it.
 */
const MAP: FilmShot = {
  id: 'map',
  stage: 'play',
  page: 'index.html',
  /* By the game's own route: the developer's `play` address has no screens, so no map. */
  query: 'debug=1&season=winter&at=home-kerb&spot=60,18.2,90&hour=0.52#play',
  seconds: 15.5,
  across: 390,
  /* The taxi's fare really leaves the purse. */
  player: { id: 'gymbro', coins: 60, name: 'Gym Bro' },
  hands: [
    { kind: 'tap', t: 0.7, on: byId('phone-key') },
    { kind: 'tap', t: 2, on: byId('phone-place-city') },
    { kind: 'tap', t: 4.8, on: byId(`mark-${RIVERSIDE}/larkhill`) },
    /* The houses are further down the card. */
    { kind: 'drag', t: 5.7, until: 6.3, from: [0.5, 0.9], to: [0.5, 0.42] },
    { kind: 'tap', t: 7.1, on: `${byId('panel-inside')} button:nth-child(1)` },
    { kind: 'tap', t: 8.4, on: byId('panel-go') },
    { kind: 'tap', t: 9.7, on: byId('travel-taxi') },
    { kind: 'tap', t: 10.9, on: byId('go-confirm') },
  ],
};

/** Four in the morning, from the friend's house: no taxis, and the long walk home. */
const NO_TAXIS: FilmShot = {
  id: 'no-taxis',
  stage: 'play',
  page: 'index.html',
  query: `debug=1&season=winter&at=place:${GLASSHOUSE}&hour=3.8#play`,
  seconds: 9.5,
  across: 390,
  player: { id: 'gymbro', coins: 17, name: 'Gym Bro' },
  hands: [
    { kind: 'tap', t: 0.7, on: byId('phone-key') },
    { kind: 'tap', t: 2, on: byId('phone-place-city') },
    /* Away from his own street the map puts the way home first. */
    { kind: 'tap', t: 4.4, on: byId(`quick-${FLAT_3B}`) },
    { kind: 'tap', t: 5.8, on: byId('panel-go') },
    { kind: 'tap', t: 8.2, on: byId('travel-longwalk') },
  ],
};

/* ------------------------------------------------------------ the noodles */

/** Long Pull, upstairs in the Glasswharf mall: the aisle between its counters. */
const L2 = 11;
const AISLE = { x: 18.2, z: -16.2 } as const;
const SAMPLE: FilmShot = {
  id: 'sample',
  stage: 'acted',
  page: 'mall.html',
  query: 'panel=off&hour=19&view=r-long-pull',
  ...staged({
    seconds: 6.7,
    stage: {
      cast: [
        actor('freeloader', AISLE.x - 0.3, AISLE.z, 12, {
          y: L2,
          face: 'happy',
          armful: { ahead: 0.38, up: 0.58, apart: 0.26 },
        }),
        actor('billpayer', AISLE.x + 0.6, AISLE.z + 0.3, 315, { y: L2, face: 'deadpan' }),
      ],
      food: [{ id: 'noodle-bowl', held: 'freeloader' }],
      /* The paper lanterns hang on this side of the room too, over the lens. */
      light: { face: { from: [18.4, L2 + 2.4, -13.6], color: '#ffd9a0', strength: 1 } },
    },
    said: [
      { id: 'F2-40', t: 0.5 },
      { id: 'F2-41', t: 3.05 },
      { id: 'F2-07', t: 4.0 },
    ],
    beats: [{ t: 2.9, cast: { freeloader: { face: 'cheeky' }, billpayer: { facing: 340 } } }],
    cuts: [
      {
        t: 0,
        from: lens([18.35, L2 + 1.2, -13.1], [18.05, L2 + 0.85, AISLE.z], 40),
        to: lens([18.3, L2 + 1.15, -13.6], [18.1, L2 + 0.85, AISLE.z], 36),
      },
      { t: 2.85, from: lens([18.0, L2 + 1.1, -13.9], [18.75, L2 + 0.95, AISLE.z + 0.3], 34) },
    ],
  }),
};

/* ------------------------------------------------------ the friend's home */

const GLASS = 'set=flat&home=glasshouse&outside=winter';
const seated = (id: Parameters<typeof actor>[0], thing: string, seat: number): typeof OWL =>
  actor(id, 0, 0, 0, { on: { home: 'glasshouse', thing, seat } });

/** His bag in the armchair by the fire, as it got there first. */
const BAG_SEAT = {
  id: 'his-bag',
  good: 'duffel-bag',
  x: 1.45,
  y: 0.46,
  z: 2.35,
  turn: 90,
} as const;
/** Everybody but him, helpless about something we came in too late for. */
const HOME_CREW = [
  { ...seated('techbro', 'chair-woven-2', 0), face: 'giggle', clip: 'seated-talk' },
  { ...seated('boss', 'sofa-long', 0), face: 'cheeky', clip: 'seated-talk' },
  { ...seated('billpayer', 'sofa-long', 1), face: 'giggle' },
  { ...seated('freeloader', 'sofa-return', 0), face: 'giggle' },
] as const;

/** Behind the lens, beyond the wall. */
const OUT_OF_ROOM = -8;

const BAG: FilmShot = {
  id: 'bag-has-a-chair',
  stage: 'acted',
  page: 'stills.html',
  query: `${GLASS}&hour=0.7`,
  ...staged({
    seconds: 4.9,
    stage: {
      cast: [...HOME_CREW, actor('gymbro', 2.95, OUT_OF_ROOM, 305, { face: 'deadpan' })],
      food: [BAG_SEAT],
      /* The fire, on the two faces turned to it. */
      light: {
        face: {
          from: [0.7, 0.8, 3.2],
          color: '#ffc08a',
          strength: 0.8,
          who: ['gymbro', 'techbro'],
        },
      },
    },
    /* What he sees first, and then him, seeing it. */
    /* In he comes, and stops where he sees it. */
    walks: { gymbro: [2.95, 1.3, 2.85, 3.85] },
    beats: [
      { t: 2.85, cast: { gymbro: { x: 4.2, z: 0.95, facing: 285 } } },
      { t: 3.85, cast: { gymbro: { facing: 305 } } },
      { t: 4.15, cast: { gymbro: { clip: 'facepalm' } } },
    ],
    cuts: [
      {
        t: 0,
        from: lens([4.0, 1.0, 1.75], [1.75, 0.6, 2.95], 40),
        to: lens([3.6, 0.95, 1.8], [1.6, 0.6, 2.7], 36),
      },
      { t: 3, from: lens([1.75, 0.95, 3.0], [3.05, 0.9, 1.3], 38) },
    ],
  }),
};

const AFTERS: FilmShot = {
  id: 'afters',
  stage: 'acted',
  page: 'stills.html',
  query: `${GLASS}&hour=2.5`,
  ...staged({
    seconds: 4.8,
    stage: {
      cast: [
        ...HOME_CREW,
        /* The bag kept the chair. */
        { ...seated('gymbro', 'sofa-return', 1), face: 'deadpan', look: [1.45, 0.6, 2.35] },
      ],
      food: [BAG_SEAT],
      /* The room's own best lamp for him: he sits with his back to most of them. */
      light: { face: { strength: 0.9, who: ['boss', 'freeloader', 'gymbro'] } },
    },
    cuts: [
      /* All of them on the sofas, and the one who had to squeeze in. */
      {
        t: 0,
        from: lens([2.5, 1.3, 0.95], [5.0, 0.62, 4.1], 46),
        to: lens([2.75, 1.25, 1.2], [5.0, 0.62, 4.1], 44),
      },
      /* Who has the armchair. */
      {
        t: 2.7,
        from: lens([5.2, 1.1, 1.5], [2.2, 0.62, 3.6], 44),
        to: lens([4.7, 1.0, 1.6], [2.3, 0.6, 3.5], 40),
      },
    ],
  }),
};

/* ------------------------------------------------------ the flat's own door */

/** Flat 3B's front door, in the hall's west wall. It opens by itself for whoever comes near. */
const DOOR = { x: 0.1, z: 2.7 } as const;
/** Out of the door's reach, behind its shut leaf: where the four are before the first frame. */
const FAR_OFF = -9;
const HIS_HOURS_STAGE = staged({
  seconds: 7.6,
  stage: {
    cast: [
      actor('nightowl', DOOR.x + 1.85, DOOR.z + 0.1, 268, { face: 'happy' }),
      actor('boss', FAR_OFF, DOOR.z - 0.26, 92, { face: 'cheeky' }),
      actor('billpayer', FAR_OFF, DOOR.z + 0.64, 70, { face: 'sleepy' }),
      actor('gymbro', FAR_OFF, DOOR.z - 0.74, 108, { face: 'yawn' }),
      actor('freeloader', FAR_OFF, DOOR.z + 0.3, 84, { face: 'happy' }),
    ],
    /* The hall's lamp behind him falls on the four; the landing's falls on him. */
    light: {
      face: {
        from: [2.6, 1.7, 3.3],
        color: '#ffd9a8',
        strength: 1.4,
        who: ['boss', 'billpayer', 'gymbro', 'freeloader'],
      },
    },
  },
  said: [
    { id: 'F2-09', t: 2.75 },
    { id: 'F2-35', t: 5.8 },
  ],
  beats: [
    { t: 2.6, cast: { nightowl: { clip: 'talk' } } },
    {
      t: 0.6,
      cast: {
        boss: { x: DOOR.x - 1.4 },
        billpayer: { x: DOOR.x - 1.05 },
        gymbro: { x: DOOR.x - 1.05 },
        freeloader: { x: DOOR.x - 1.8 },
      },
    },
    { t: 5.65, cast: { boss: { face: 'deadpan' }, gymbro: { face: 'deadpan' } } },
    { t: 5.65, cast: { billpayer: { face: 'deadpan' } } },
  ],
  /* The lens on the four is level: tipped down past the wall, the stage takes the wall away. */
  cuts: [
    /* His face, wide awake, before we know who is at the door. */
    {
      t: 0,
      from: lens([0.6, 1.36, 3.0], [1.95, 0.98, 2.8], 38),
      to: lens([0.72, 1.34, 2.98], [1.95, 1.0, 2.8], 36),
    },
    /* The four of them, who have been up all night. */
    { t: 1.3, from: lens([0.78, 0.92, 2.7], [0.1, 0.93, 2.7], 48) },
    { t: 2.6, from: lens([0.45, 1.34, 2.9], [1.95, 0.97, 2.8], 38) },
    {
      t: 5.6,
      from: lens([0.78, 0.92, 2.7], [0.1, 0.93, 2.7], 48),
      to: lens([0.66, 0.92, 2.7], [0.1, 0.93, 2.7], 46),
    },
  ],
});
const HIS_HOURS: FilmShot = {
  id: 'his-hours',
  stage: 'acted',
  page: 'stills.html',
  /* He has been up for a while: his lamps are on, as the game lights them late in the evening. */
  query: `${FLAT}&hour=23.2`,
  ...HIS_HOURS_STAGE,
  at: (t) => {
    const spec = HIS_HOURS_STAGE.at(t);
    if ((t >= 1.3 && t < 2.6) || t >= 5.6) return spec;
    /* The lens is on him: the landing's lamp, over their heads, in his face. */
    const lamp = { from: [-1.8, 1.86, 3.4], color: '#ffd9a0', strength: 1.7 } as const;
    return { ...spec, light: { face: { ...lamp, who: ['nightowl'] } } };
  },
};

export const SHOTS: readonly FilmShot[] = [
  HOOK,
  PLAN,
  OUT,
  ROW,
  SAMPLE,
  stretch(ROPE, 'rope', 0, 2.95),
  stretch(ROPE, 'rope-list', 2.95, 6.6),
  DROP,
  DANCE,
  PHOTO,
  UNREAD,
  TRAIN,
  MAP,
  BAG,
  AFTERS,
  NO_TAXIS,
  WALK,
  stretch(KEY, 'the-key', 0, 4.4),
  stretch(KEY, 'the-key-who', 4.4, 9.6),
  HIS_HOURS,
];
