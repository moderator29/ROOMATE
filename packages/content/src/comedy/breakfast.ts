/**
 * "Breakfast": the first scene of the game (`docs/team/t23/breakfast.md`).
 *
 * Eight in the morning, day one, round the table of whichever home it is.
 * Somebody ate the player's breakfast, and that makes the player the main
 * suspect: the box had their name on it. It is cast by part, because the
 * flat is whoever lives in it: one accuses, one brings the clue, and one has
 * the crumbs on his chin. The Freeloader solves it at the end, by accident.
 *
 * The words are here; what an answer leaves on the flat is the bit's
 * (`BREAKFAST_BITS`), landed through the comedy desk like any other. Places
 * are measured from the table, never from the flat, so it plays in any home
 * that has one.
 */

import type { InteriorObjectDef, ObjectKind } from '../apartment/types.js';
import { CHARACTERS, type CharacterId } from '../characters.js';
import type { CharacterClip } from '../clips/authored.js';
import type { Expression } from '../face/expressions.js';
import type { GestureKind } from '../interactions.js';
import type { Blocking, DirectedLine, DirectedScene, PlanPoint, ShotKey } from './directed.js';
import { readSeconds } from './kitchen3amPlay.js';
import { look, say } from './beats.js';
import type { BitDef, BitRole, CallbackDef, ChoiceDef, ChoiceKind, RippleDef } from './types.js';

/** While he makes up his mind, and there is no clock on it, the table goes round in this many seconds. */
export const BREAKFAST_HOLD_S = 8;

/** Whether a new raccoon's first day opens on it. Off, the flat opens as it did before there was one. */
export const BREAKFAST_OPENS: boolean = false;

/** The hour of it: what it is lit at, and when that day begins. */
export const BREAKFAST_HOUR = 8;

/** The hour that light is gone by, however long he takes over the shopping. */
export const BREAKFAST_LIGHT_UNTIL = 11;

export type BreakfastChoice = 'own-it' | 'excuse' | 'blame' | 'amends';
export type BreakfastPart = 'you' | 'accuser' | 'clue' | 'crumbs';

export interface BreakfastCast {
  readonly you: CharacterId;
  readonly accuser: CharacterId;
  readonly clue: CharacterId;
  /** Says the line. The crumbs are on his chin, unless they are on yours. */
  readonly crumbs: CharacterId;
}

/** Who takes which part when he can: the rest falls to whoever is left. */
const FIRST_FOR: Readonly<Record<'accuser' | 'clue', readonly CharacterId[]>> = {
  accuser: ['bosslady', 'boss'],
  clue: ['billpayer', 'boss'],
};

/** Casts the three flatmates beside the player, or null when there are not three. */
export function castBreakfast(
  you: CharacterId,
  home: readonly CharacterId[],
): BreakfastCast | null {
  const left = home.filter((one) => one !== you);
  const take = (part: 'accuser' | 'clue'): CharacterId | undefined => {
    const id = FIRST_FOR[part].find((one) => left.includes(one));
    if (id !== undefined) left.splice(left.indexOf(id), 1);
    return id;
  };
  const accuser = take('accuser');
  const clue = take('clue');
  const [crumbs] = left;
  return accuser === undefined || clue === undefined || crumbs === undefined
    ? null
    : { you, accuser, clue, crumbs };
}

/** Whose chin they are on. The Freeloader never finds out how they got there. */
export function wearsCrumbs(cast: BreakfastCast): CharacterId {
  return cast.you === 'freeloader' ? cast.you : cast.crumbs;
}

/** What the flat calls somebody to his face: "Night Owl", not "The Night Owl". */
export function calledToHisFace(id: CharacterId): string {
  return (CHARACTERS.find((one) => one.id === id)?.name ?? '').replace(/^The /, '');
}

/* ------------------------------------------------------------------ the words */

interface Said {
  readonly part: BreakfastPart;
  readonly text: string;
  readonly clip?: CharacterClip;
  readonly face?: Expression;
  /** Whom he says it to. The player, unless it says. */
  readonly to?: BreakfastPart | 'table' | 'us';
  readonly tone?: DirectedLine['tone'];
  /** Seconds of nothing before it. */
  readonly pause?: number;
}

/** One wording for a flatmate, another for the Boss when the part falls to him. */
const byBoss = (id: CharacterId, usual: string, boss: string): string =>
  id === 'boss' ? boss : usual;

function opening(cast: BreakfastCast): readonly Said[] {
  return [
    {
      part: 'accuser',
      text: byBoss(
        cast.accuser,
        'Do not touch the bowl. The bowl is evidence.',
        'Nobody touches the bowl. I am in charge of the bowl.',
      ),
      clip: 'hands-hips',
      face: 'suspicious',
      to: 'table',
    },
    {
      part: 'clue',
      text: byBoss(
        cast.clue,
        'One box. Full at midnight. I keep a log.',
        'Full at midnight. I was up. Managing.',
      ),
      face: byBoss(cast.clue, 'deadpan', 'smug') as Expression,
      to: 'us',
    },
    {
      part: 'accuser',
      text: `It had your name on it, ${calledToHisFace(cast.you)}.`,
      clip: 'argue-point',
      face: 'suspicious',
      pause: 0.5,
    },
    {
      part: 'crumbs',
      text: cast.you === 'freeloader' ? 'And he has some on him.' : 'So you knew where it was.',
      face: cast.you === 'freeloader' ? 'smug' : 'cheeky',
      pause: 0.7,
    },
  ];
}

const theFreeloader = (cast: BreakfastCast): boolean => cast.you === 'freeloader';

function reply(cast: BreakfastCast, choice: BreakfastChoice): readonly Said[] {
  switch (choice) {
    case 'own-it':
      return theFreeloader(cast)
        ? [{ part: 'accuser', text: 'The first true thing you have said.', face: 'surprised' }]
        : [
            { part: 'accuser', text: 'A confession. We have never had one.', face: 'surprised' },
            {
              part: 'crumbs',
              text: 'I like this one.',
              face: 'happy',
              to: 'clue',
              tone: 'whisper',
              pause: 0.3,
            },
          ];
    case 'excuse':
      return theFreeloader(cast)
        ? [{ part: 'clue', text: 'Your name is on top of my name.', face: 'deadpan' }]
        : [
            {
              part: 'accuser',
              text: 'Then you are also the victim. Fill in both forms.',
              clip: 'hand-over',
              face: 'proud',
            },
          ];
    case 'blame':
      return theFreeloader(cast)
        ? [
            { part: 'accuser', text: 'How old?', face: 'suspicious' },
            { part: 'you', text: 'Older than the question.', to: 'accuser', face: 'smug' },
          ]
        : [
            {
              part: 'crumbs',
              text: byBoss(
                cast.crumbs,
                'This is from a different breakfast.',
                'I was testing it. For safety.',
              ),
              clip: 'caught-freeze',
              face: 'guilty',
              pause: 0.5,
            },
          ];
    case 'amends':
      return [
        {
          part: 'clue',
          text: theFreeloader(cast)
            ? 'With whose money?'
            : byBoss(
                cast.clue,
                'Somebody offered. Write down the date.',
                'I was about to offer. Ask anybody.',
              ),
          face: 'surprised',
        },
      ];
  }
}

const CLOSING: readonly Said[] = [
  {
    part: 'accuser',
    text: 'Either way, there is no breakfast.',
    clip: 'hands-hips',
    face: 'deadpan',
    pause: 0.3,
  },
  { part: 'clue', text: 'The Late Shelf has cereal. Bring the receipt.', face: 'neutral' },
];

/** The four answers, as this raccoon would say them. Each is whole on one line at 360. */
export function breakfastAnswers(
  you: CharacterId,
): readonly { readonly kind: BreakfastChoice; readonly label: string }[] {
  return [
    { kind: 'own-it', label: 'I ate it.' },
    { kind: 'excuse', label: 'It was my breakfast.' },
    {
      kind: 'blame',
      label: you === 'freeloader' ? 'These are old crumbs.' : 'Look at his chin.',
    },
    { kind: 'amends', label: 'I will buy more.' },
  ];
}

/* ------------------------------------------------------------------ the staging */

/** Where each stands, in metres from the middle of the table. */
const MARKS: Readonly<Record<BreakfastPart, PlanPoint>> = {
  you: [-0.96, -0.02],
  accuser: [0.35, -0.85],
  clue: [-0.55, -0.9],
  crumbs: [1, -0.08],
};

/**
 * And in the picture of all four, taken from the end of the table where
 * nobody is: two behind it and one down each side, so that on an upright
 * phone they are round the box and not along a line.
 */
const ALL_ROUND: Readonly<Record<BreakfastPart, PlanPoint>> = {
  you: [-1, 0.2],
  accuser: [-1, -0.44],
  clue: [-0.08, -0.73],
  crumbs: [-0.08, 0.73],
};
/** Where the two behind the table are while the lens is on the player: at their own marks they stand across his face. */
const OUT_OF_HIS_LIGHT: Partial<Record<BreakfastPart, PlanPoint>> = {
  accuser: [0.12, -1.2],
  clue: [-0.5, -1.08],
};
/** And whoever is at the end of the table while it is on her: a sleeve, and not the back of a head. */
const OUT_OF_HER_LIGHT: PlanPoint = [1.34, 0.06];

/** Whom the lens is on from here. */
interface Cut {
  readonly from: number;
  readonly on: BreakfastPart | 'all' | 'table';
}

function standsAt(part: BreakfastPart, on: Cut['on']): PlanPoint {
  if (on === 'all') return ALL_ROUND[part];
  if (on === 'you') return OUT_OF_HIS_LIGHT[part] ?? MARKS[part];
  if (on === 'accuser' && part === 'crumbs') return OUT_OF_HER_LIGHT;
  return MARKS[part];
}

/** The same beats, each standing where the lens needs him. He is moved on the cut, where nobody sees it. */
function stood(
  part: BreakfastPart,
  beats: readonly Blocking[],
  cuts: readonly Cut[],
  table: Pick<InteriorObjectDef, 'x' | 'z'>,
): readonly Blocking[] {
  return beats.flatMap(({ gesture, ...beat }) => {
    const inside = cuts.filter(({ from }) => from > beat.from && from < beat.to);
    return [beat.from, ...inside.map(({ from }) => from)].map((from, i, all) => {
      const on = cuts.filter((cut) => cut.from <= from).at(-1)?.on ?? 'table';
      const [x, z] = standsAt(part, on);
      return {
        ...beat,
        ...(i === 0 && gesture !== undefined ? { gesture } : {}),
        from,
        to: all[i + 1] ?? beat.to,
        at: [table.x + x, table.z + z] as const,
      };
    });
  });
}

/**
 * Where each is found when the scene is over and the chairs are back: off the
 * table, and nobody between the player and the camera behind him.
 */
const AFTERWARDS: Readonly<Record<BreakfastPart, PlanPoint>> = {
  you: [-1.4, 0],
  accuser: [0.35, -1.5],
  clue: [-0.95, -1.5],
  crumbs: [1.8, -0.1],
};

/** The four of them in the room again, each turned to the table. Degrees, 0 is +z. */
export function afterBreakfast(
  cast: BreakfastCast,
  table: Pick<InteriorObjectDef, 'x' | 'z'>,
): readonly {
  readonly id: CharacterId;
  readonly x: number;
  readonly z: number;
  readonly facing: number;
}[] {
  return (['you', 'accuser', 'clue', 'crumbs'] as const).map((part) => {
    const [x, z] = AFTERWARDS[part];
    return {
      id: cast[part],
      x: table.x + x,
      z: table.z + z,
      facing: (Math.atan2(-x, -z) * 180) / Math.PI,
    };
  });
}

/** How far off the end of the table they look, when all four are in the picture. */
const FRONT_M = 1.5;
/** The bowl on the table, from its middle. */
const BOWL: PlanPoint = [0.42, -0.16];

interface Waits {
  /** Seconds into the wait. The last of each is `BREAKFAST_HOLD_S`. */
  readonly until: number;
  readonly on: BreakfastPart | 'bowl' | 'table';
  readonly gesture?: GestureKind;
}
/** What each does while he makes up his mind: one small thing, over and over. */
const WAITING: Readonly<Record<BreakfastPart, readonly Waits[]>> = {
  you: [
    { until: 2.2, on: 'bowl' },
    { until: 4, on: 'accuser' },
    { until: 5.6, on: 'crumbs', gesture: 'notice' },
    { until: BREAKFAST_HOLD_S, on: 'bowl', gesture: 'shift' },
  ],
  accuser: [
    { until: 4, on: 'bowl' },
    { until: BREAKFAST_HOLD_S, on: 'you' },
  ],
  /* Never at him: from where the lens is, that is a nose in the player's ear. */
  clue: [
    { until: 5, on: 'bowl' },
    { until: BREAKFAST_HOLD_S, on: 'crumbs' },
  ],
  crumbs: [
    { until: 3, on: 'you' },
    { until: BREAKFAST_HOLD_S, on: 'table', gesture: 'scratch' },
  ],
};

/** The top of a table over the floor, in metres. */
const TABLE_TOP = 0.75;
/** The first look: all four of them round the table, before anybody speaks. */
const LOOK_S = 2.6;
/** In it, somebody is still chewing, she turns to him, and he stops. */
const SHE_TURNS_S = 1;
const HE_STOPS_S = 1.5;
const SHE_TURNS_BACK_S = 2.1;
/** Between one line and the next. */
const BREATH_S = 0.3;
/** On the player's face, before he is asked. */
const ALL_EYES_S = 1.2;
/** The table again, at the very end. */
const LAST_LOOK_S = 1;

/** Another's face, and the box on the table, over the floor: what a head is turned to. */
const FACE_M = 1.2;
const BOX_M = 0.95;

/** How much of a speaker's face is the lens's: the rest is for whoever he says it to. */
const TO_THE_LENS = 0.55;

type Eyes = NonNullable<Blocking['eyes']>;

/** The one he speaks to and the lens he is filmed through, and his face between the two. */
function openFace([x, z]: PlanPoint, to: PlanPoint, azimuth: number): Eyes {
  const far = Math.hypot(to[0] - x, to[1] - z) || 1;
  const lens = (azimuth * Math.PI) / 180;
  const share = 1 - TO_THE_LENS;
  return [
    x + 2 * (((to[0] - x) / far) * share + Math.sin(lens) * TO_THE_LENS),
    FACE_M,
    z + 2 * (((to[1] - z) / far) * share + Math.cos(lens) * TO_THE_LENS),
  ];
}

interface Shot {
  readonly azimuth: number;
  readonly pitch: number;
  readonly distance: number;
  /** How high up him it looks, in metres. */
  readonly at: number;
  readonly fov?: number;
}

/** One raccoon, waist up, in the middle of an upright phone. */
const ON: Readonly<Record<BreakfastPart, Shot>> = {
  you: { azimuth: 112, pitch: 8, distance: 3.5, at: 0.98 },
  accuser: { azimuth: 6, pitch: 9, distance: 3.6, at: 1 },
  clue: { azimuth: 8, pitch: 7, distance: 3.5, at: 1.1 },
  crumbs: { azimuth: -28, pitch: 9, distance: 3.2, at: 0.95 },
};
/** Down the length of the table: its box, bowl and all four of them round it, on an upright phone. */
const ALL_FOUR: Shot = { azimuth: 90, pitch: 24, distance: 3.1, at: 1, fov: 71 };
/** Where it has crept to by the first word. */
const CREEPS_TO_M = 2.7;
/** Which way the box is turned to be read from there. */
const BOX_TO_THE_END = 82;
/** Low over the box, his name on it, and the accuser behind it saying so. */
const THE_NAME: Shot = { azimuth: -20, pitch: 7, distance: 2.7, at: 1.06 };
/** Everybody who matters over the answers, which take the foot of the screen. */
const ASKED: Shot = { azimuth: 110, pitch: 10, distance: 4.5, at: 0.27 };

interface Timed extends Said {
  readonly from: number;
  readonly to_: number;
}

/** Lays lines end to end from `start`: each held long enough to read. */
function laid(lines: readonly Said[], start: number): readonly Timed[] {
  let at = start;
  return lines.map((line) => {
    const from = at + (line.pause ?? 0);
    const to_ = from + readSeconds(line.text);
    at = to_ + BREATH_S;
    return { ...line, from, to_ };
  });
}

export interface BreakfastPlay {
  readonly scene: DirectedScene;
  /** Seconds in at which he is asked, and it holds. */
  readonly asksAt: number;
  /** Where the player stands when it is over. */
  readonly youEnd: PlanPoint;
}

/** Things a table has standing on it, which are put away while the scene is on it. */
const ON_A_TABLE: ReadonlySet<ObjectKind> = new Set<ObjectKind>(['laptop', 'mug', 'bowl', 'books']);
/** Hung on the wall that is not drawn, between the table and the lens: with the wall gone it hangs on nothing. */
const onTheOpenWall = (one: InteriorObjectDef, table: InteriorObjectDef): boolean =>
  (one.elevation ?? 0) > 1 &&
  (one.elevation ?? 0) < 2.5 &&
  Math.abs(one.x - table.x) < 2 &&
  one.z > table.z + 1.4;

/** Things on the floor by it that somebody would have to stand behind. */
const IN_THE_WAY: ReadonlySet<ObjectKind> = new Set<ObjectKind>(['standing-fan']);

/** A chair they stand in, or that stands in front of one of them. */
const inTheScene = (one: InteriorObjectDef, table: InteriorObjectDef): boolean =>
  one.kind === 'chair' && Math.abs(one.x - table.x) < 1.2 && Math.abs(one.z - table.z) < 1.2;

/** The home with its table cleared for the scene. The things come back when it is over. */
export function clearedForBreakfast(
  objects: readonly InteriorObjectDef[],
): readonly InteriorObjectDef[] {
  const table = breakfastTable(objects);
  if (table === undefined) return objects;
  const near = (one: InteriorObjectDef, x: number, z: number): boolean =>
    Math.abs(one.x - table.x) <= x && Math.abs(one.z - table.z) <= z;
  return objects.filter(
    (one) =>
      !(ON_A_TABLE.has(one.kind) && near(one, 1, 0.7)) &&
      !(IN_THE_WAY.has(one.kind) && near(one, 2, 2)) &&
      !onTheOpenWall(one, table) &&
      !inTheScene(one, table),
  );
}

/** The table it is played round: the home's own. */
export function breakfastTable(
  objects: readonly InteriorObjectDef[],
): InteriorObjectDef | undefined {
  return objects.find((one) => one.kind === 'table');
}

/**
 * The scene, cast, round `table`. With no ending it runs up to the question
 * and holds there; with one it plays on to the last look at the table.
 */
export function breakfastPlay(
  cast: BreakfastCast,
  table: Pick<InteriorObjectDef, 'x' | 'z'>,
  ending: { readonly choice: BreakfastChoice } | null,
): BreakfastPlay {
  const first = laid(opening(cast), LOOK_S);
  const asksAt = (first.at(-1)?.to_ ?? LOOK_S) + ALL_EYES_S;
  const rest =
    ending === null ? [] : laid([...reply(cast, ending.choice), ...CLOSING], asksAt + BREATH_S);
  const lines = [...first, ...rest];
  const seconds = rest.length === 0 ? asksAt : (rest.at(-1)?.to_ ?? asksAt) + LAST_LOOK_S;

  const at = ([x, z]: PlanPoint): PlanPoint => [table.x + x, table.z + z];
  const middle: PlanPoint = [table.x, table.z];
  const point = (part: BreakfastPart | 'table'): PlanPoint =>
    part === 'table' ? middle : at(MARKS[part]);
  const crumbed = wearsCrumbs(cast);

  /** Between the table and the camera: the two at its ends turn three quarters to it. */
  const front: PlanPoint = [table.x + FRONT_M, table.z];
  const bowl: PlanPoint = [table.x + BOWL[0], table.z + BOWL[1]];
  const crumbedPart = cast.you === crumbed ? 'you' : 'crumbs';

  const blocking = (part: BreakfastPart): readonly Blocking[] => {
    const own = cast[part];
    const beats: Blocking[] = [];
    /* What he is at while somebody else talks. The Bill-Payer writes it all down. */
    const busy: Omit<Partial<Blocking>, 'look'> = part === 'you'
      ? {}
      : own === 'billpayer'
        ? { clip: 'phone-type', held: 'log' }
        : { clip: 'listen' };
    let from = 0;
    const stand = (
      to: number,
      beat: Omit<Partial<Blocking>, 'look'> & { readonly look: PlanPoint },
    ): void => {
      if (to <= from) return;
      const [x, z] = beat.look;
      const low = beat.look === middle || beat.look === bowl;
      beats.push({
        from,
        to,
        at: point(part),
        eyes: [x, low ? BOX_M : FACE_M, z],
        ...(own === crumbed ? { crumbs: 1 } : {}),
        ...beat,
      });
      from = to;
    };
    /* The first look, before a word: he chews, she turns, he stops. */
    if (part === crumbedPart) {
      stand(HE_STOPS_S, { look: front, chews: true, expression: 'happy' });
      stand(LOOK_S, { look: front, expression: 'guilty', gesture: 'scratch' });
    } else if (part !== 'accuser') {
      stand(LOOK_S, { look: front, ...busy, expression: 'neutral' });
    } else {
      stand(SHE_TURNS_S, { look: front, clip: 'hands-hips', expression: 'suspicious' });
      stand(SHE_TURNS_BACK_S, {
        look: point(crumbedPart),
        clip: 'hands-hips',
        expression: 'suspicious',
      });
    }
    /** Whoever he says it to, or the lens he is filmed through. */
    const towards = (to: Said['to']): PlanPoint => {
      if (to !== 'us') return point(to ?? 'you');
      const [x, z] = point(part);
      const round = (ON[part].azimuth * Math.PI) / 180;
      return [x + Math.sin(round), z + Math.cos(round)];
    };
    let watching: PlanPoint = point('table');
    for (const line of lines) {
      const speaks = line.part === part;
      stand(line.from, {
        look: speaks ? towards(line.to) : watching,
        ...busy,
        expression: part === 'you' ? 'surprised' : part === 'crumbs' ? 'neutral' : 'suspicious',
      });
      watching = speaks ? towards(line.to) : point(line.part);
      stand(line.to_, {
        look: watching,
        ...(speaks ? { eyes: openFace(point(part), watching, ON[part].azimuth) } : {}),
        ...(speaks && (line.clip !== undefined || own !== 'billpayer')
          ? { clip: line.clip ?? 'talk', fallback: 'talk' }
          : part === 'you'
            ? { clip: 'listen' }
            : busy),
        ...(line.face !== undefined && speaks ? { expression: line.face } : {}),
        ...(speaks || part !== 'you' ? {} : { expression: 'surprised' as const }),
      });
    }
    /* Asked, and in no hurry: they look from the bowl to him and back, and he at each of them. */
    if (rest.length === 0) {
      for (const { until, on, gesture } of WAITING[part]) {
        stand(asksAt + until, {
          look: on === 'bowl' ? bowl : point(on),
          ...(part === 'accuser' ? { clip: 'hands-hips' } : busy),
          expression: part === 'you' ? 'surprised' : part === 'crumbs' ? 'neutral' : 'suspicious',
          ...(gesture === undefined ? {} : { gesture }),
        });
      }
    }
    stand(seconds + 60, {
      look: part === 'you' ? point('table') : point(rest.length === 0 ? 'you' : 'table'),
      ...busy,
      expression: part === 'you' ? (rest.length === 0 ? 'surprised' : 'deadpan') : 'suspicious',
    });
    return beats;
  };

  const shot = (
    t: number,
    on: BreakfastPart | 'table',
    { azimuth, pitch, distance, at: y, fov }: Shot,
  ): ShotKey => {
    const [x, z] = point(on);
    return {
      t,
      target: [x, y, z],
      azimuth,
      pitch,
      distance,
      ...(fov === undefined ? {} : { fov }),
      cut: true,
    };
  };
  const overTable = (t: number): ShotKey => ({
    t,
    target: [table.x, TABLE_TOP + 0.08, table.z],
    azimuth: 24,
    pitch: 24,
    distance: 2.3,
    cut: true,
  });
  /* Between the box and her, so both are in it. */
  const nameShot = (t: number): ShotKey => {
    const key = shot(t, 'table', THE_NAME);
    return { ...key, target: [table.x + 0.1, THE_NAME.at, table.z - 0.2] };
  };
  const camera: ShotKey[] = [shot(0, 'table', ALL_FOUR)];
  const cuts: Cut[] = [{ from: 0, on: 'all' }];
  for (const line of lines) {
    /* A breath before he speaks, so the cut is on the look and not on the word. */
    const t = line.from - BREATH_S / 2;
    const named = line.part === 'accuser' && line.pause !== undefined && line.from < asksAt;
    camera.push(named ? nameShot(t) : shot(t, line.part, ON[line.part]));
    cuts.push({ from: t, on: named ? 'table' : line.part });
  }
  const opens = cuts[1]?.from ?? LOOK_S;
  camera.push({
    ...shot(opens - 0.01, 'table', { ...ALL_FOUR, distance: CREEPS_TO_M }),
    cut: false,
  });
  const onHim = (first.at(-1)?.to_ ?? 0) + 0.15;
  camera.push(shot(onHim, 'you', ON.you));
  cuts.push({ from: onHim, on: 'you' });
  camera.push(shot(asksAt - 0.01, 'you', ASKED));
  if (rest.length > 0) {
    const last = (rest.at(-1)?.to_ ?? 0) + 0.15;
    camera.push(overTable(last));
    cuts.push({ from: last, on: 'table' });
  }
  camera.sort((a, b) => a.t - b.t);
  cuts.sort((a, b) => a.from - b.from);

  return {
    asksAt,
    youEnd: [table.x + AFTERWARDS.you[0], table.z + AFTERWARDS.you[1]],
    scene: {
      id: 'breakfast',
      title: 'Breakfast',
      scenarios: [],
      seconds,
      hour: BREAKFAST_HOUR,
      cast: (['you', 'accuser', 'clue', 'crumbs'] as const).map((part) => ({
        id: cast[part],
        blocking: stood(part, blocking(part), cuts, table),
      })),
      lines: lines.map(({ part, from, to_, text, tone }) => ({
        who: cast[part],
        from,
        to: to_,
        text,
        tone: tone ?? 'say',
      })),
      doors: [],
      props: [
        {
          id: 'breakfast-bowl',
          kind: 'empty-bowl',
          at: [bowl[0], TABLE_TOP, bowl[1]],
          turn: 0,
        },
        {
          id: 'breakfast-box',
          kind: 'cereal-box',
          at: [table.x - 0.05, TABLE_TOP, table.z + 0.04],
          turn: BOX_TO_THE_END,
          /* Whichever side of the table it is seen from, it shows that side its front. */
          moves: [
            { from: opens, at: [table.x - 0.16, TABLE_TOP, table.z + 0.06], turn: -9 },
            { from: onHim, at: [table.x - 0.1, TABLE_TOP, table.z - 0.2], turn: 104 },
            {
              from: rest.length === 0 ? Infinity : asksAt + 0.01,
              at: [table.x - 0.16, TABLE_TOP, table.z + 0.06],
              turn: -9,
            },
          ],
          label: calledToHisFace(cast.you),
        },
        {
          id: 'breakfast-crumbs',
          kind: 'cereal-crumbs',
          at: [table.x, TABLE_TOP, table.z],
          turn: 0,
        },
      ],
      fridge: [],
      dressing: [],
      struck: [],
      camera,
    },
  };
}

/* ------------------------------------------------------------------ home with it */

/** The box on the table and the four of them, then one line, then all of it again. */
const HOME_LOOK_S = 1.6;

/** Where the new box stands, which way the camera looks at it from, and what it looks at. */
interface Placed {
  readonly box: PlanPoint;
  readonly round: number;
  readonly towards: PlanPoint;
}
const BY_THE_CRUMBS: Placed = { box: [0.32, 0.18], round: -52, towards: [0.82, 0.04] };
const BY_THE_ACCUSER: Placed = { box: [-0.05, 0.05], round: -20, towards: [0.12, -0.25] };

/** Who says the last of it. It is the one who did it, unless that is the player. */
const lastWord = (cast: BreakfastCast): Said =>
  theFreeloader(cast)
    ? {
        part: 'accuser',
        text: 'This time, read the name before you eat it.',
        clip: 'hands-hips',
        face: 'suspicious',
      }
    : {
        part: 'crumbs',
        text: byBoss(
          cast.crumbs,
          'Do not put your name on it. That is how I find it.',
          'Do not put your name on it. That is how I found it.',
        ),
        face: 'cheeky',
      };

/** Breakfast is home: the new box on the same table, with his name on it already. */
export function breakfastHomePlay(
  cast: BreakfastCast,
  table: Pick<InteriorObjectDef, 'x' | 'z'>,
): { readonly scene: DirectedScene; readonly youEnd: PlanPoint } {
  const at = (part: BreakfastPart): PlanPoint => [
    table.x + MARKS[part][0],
    table.z + MARKS[part][1],
  ];
  const front: PlanPoint = [table.x + FRONT_M, table.z];
  const [line] = laid([lastWord(cast)], HOME_LOOK_S);
  if (line === undefined) throw new Error('Breakfast came home and nobody said anything.');
  const seconds = line.to_ + LAST_LOOK_S + 0.6;
  /* The box is put down before whoever speaks, and the camera has the two of them in one line. */
  const { box, round, towards } = line.part === 'crumbs' ? BY_THE_CRUMBS : BY_THE_ACCUSER;
  const [cutTo, cutBack] = [HOME_LOOK_S - BREATH_S / 2, line.to_ + 0.15];
  const cuts: readonly Cut[] = [
    { from: 0, on: 'all' },
    { from: cutTo, on: line.part },
    { from: cutBack, on: 'all' },
  ];
  const parts = ['you', 'accuser', 'clue', 'crumbs'] as const;
  const look = (
    { azimuth, pitch, distance, at: y, fov }: Shot,
    t: number,
    [x, z]: PlanPoint = [0, 0],
  ): ShotKey => ({
    t,
    target: [table.x + x, y, table.z + z],
    azimuth,
    pitch,
    distance,
    ...(fov === undefined ? {} : { fov }),
    cut: true,
  });
  return {
    youEnd: [table.x + AFTERWARDS.you[0], table.z + AFTERWARDS.you[1]],
    scene: {
      id: 'breakfast-home',
      title: 'Breakfast',
      scenarios: [],
      seconds,
      hour: BREAKFAST_HOUR,
      cast: parts.map((part) => {
        const crumbs = cast[part] === wearsCrumbs(cast) ? { crumbs: 1 } : {};
        const eyes: Eyes = [front[0], FACE_M, front[1]];
        const stand = { look: front, eyes, ...crumbs };
        const [sx, sz] = at(line.part);
        const heard: Eyes = [sx, FACE_M, sz];
        const onTheBox: Eyes = [table.x, BOX_M, table.z];
        return {
          id: cast[part],
          blocking: stood(
            part,
            part === line.part
              ? [
                  { ...stand, from: 0, to: line.from, expression: 'happy' as const },
                  {
                    ...stand,
                    from: line.from,
                    to: line.to_,
                    look: at('you'),
                    eyes: openFace(at(part), at('you'), round),
                    clip: line.clip ?? ('talk' as const),
                    fallback: 'talk' as const,
                    ...(line.face === undefined ? {} : { expression: line.face }),
                  },
                  { ...stand, from: line.to_, to: seconds + 60, expression: 'happy' as const },
                ]
              : [
                  { ...stand, from: 0, to: line.from, expression: 'happy' as const },
                  {
                    ...stand,
                    from: line.from,
                    to: line.to_ - 0.5,
                    look: at(line.part),
                    eyes: heard,
                    expression: 'neutral' as const,
                  },
                  {
                    ...stand,
                    from: line.to_ - 0.5,
                    to: seconds + 60,
                    eyes: onTheBox,
                    expression: part === 'you' ? ('deadpan' as const) : ('suspicious' as const),
                  },
                ],
            cuts,
            table,
          ),
        };
      }),
      lines: [
        { who: cast[line.part], from: line.from, to: line.to_, text: line.text, tone: 'say' },
      ],
      doors: [],
      props: [
        {
          id: 'breakfast-box',
          kind: 'cereal-box',
          at: [table.x, TABLE_TOP, table.z],
          turn: BOX_TO_THE_END,
          moves: [
            { from: cutTo, at: [table.x + box[0], TABLE_TOP, table.z + box[1]], turn: round },
            { from: cutBack, at: [table.x, TABLE_TOP, table.z], turn: BOX_TO_THE_END },
          ],
          standing: true,
          label: calledToHisFace(cast.you),
        },
      ],
      fridge: [],
      dressing: [],
      struck: [],
      camera: [
        look(ALL_FOUR, 0),
        look({ ...THE_NAME, azimuth: round, distance: 3.1 }, cutTo, towards),
        look(ALL_FOUR, cutBack),
      ],
    },
  };
}

/* ------------------------------------------------------------------ what it leaves */

const answer = (kind: ChoiceKind, label: string, ripple: RippleDef): ChoiceDef => ({
  kind,
  label,
  landed: { beats: [], ripple },
});

/**
 * The parts, as the engine's roles: the player is the one caught, whoever
 * accuses is in charge, the clue is a witness and the crumbs a bystander.
 */
export const BREAKFAST_ROLES: Readonly<
  Record<BreakfastPart, 'culprit' | 'authority' | 'witness' | 'bystander'>
> = {
  you: 'culprit',
  accuser: 'authority',
  clue: 'witness',
  crumbs: 'bystander',
};

const morning = (when: BreakfastChoice, who: BitRole, line: string): CallbackDef => ({
  afterDays: 1,
  when,
  who,
  beats: [look(who, 'culprit'), say(who, line)],
});

/** What is printed at the top of each form on the fridge. */
export const FRIDGE_FORMS = { victim: 'Victim', suspect: 'Suspect' } as const;

/** What is said about it the next morning. */
const MORNING_AFTER: readonly CallbackDef[] = [
  morning('own-it', 'authority', 'Nothing is missing. Would you like to confess anyway?'),
  morning('excuse', 'authority', 'The victim has not signed. The suspect has.'),
  morning('blame', 'bystander', 'Crumbs. It is growing on me.'),
  morning('amends', 'witness', 'Best record in the flat. One purchase.'),
];

function bit(id: string, you: CharacterId | null): BitDef {
  const labels = new Map(breakfastAnswers(you ?? 'boss').map((one) => [one.kind, one.label]));
  const label = (kind: BreakfastChoice): string => labels.get(kind) ?? '';
  return {
    id,
    title: 'Breakfast',
    family: 'kitchen',
    scenarios: [],
    moment: 'mystery',
    roles: Object.values(BREAKFAST_ROLES).map((role) => ({ role, state: 'any' })),
    when: {},
    setup: [],
    chooser: 'culprit',
    choices: [
      answer('own-it', label('own-it'), {
        bonds: [{ who: 'authority', toward: 'culprit', trust: 6 }],
        fond: { who: 'bystander', about: 'culprit' },
      }),
      answer('excuse', label('excuse'), { scar: 'forms-on-fridge' }),
      answer('blame', label('blame'), {
        nickname: { who: you === 'freeloader' ? 'culprit' : 'bystander', name: 'Crumbs' },
        bonds: [
          { who: 'authority', toward: 'culprit', warmth: 4 },
          ...(you === 'freeloader'
            ? []
            : [{ who: 'bystander' as const, toward: 'culprit' as const, warmth: -3 }]),
        ],
      }),
      answer('amends', label('amends'), {
        bonds: [
          { who: 'witness', toward: 'culprit', warmth: 5, trust: 4 },
          { who: 'authority', toward: 'culprit', warmth: 3 },
          { who: 'bystander', toward: 'culprit', warmth: 3 },
        ],
      }),
    ],
    callbacks: MORNING_AFTER.filter((one) => you !== 'freeloader' || one.when !== 'blame'),
    cooldownDays: 9999,
    weight: 0,
    alreadySaid: true,
  };
}

/** The breakfast, and the breakfast when the crumbs are on the player. Never drawn by the dice. */
export const BREAKFAST_BITS: readonly BitDef[] = [
  bit('breakfast', null),
  bit('breakfast-freeloader', 'freeloader'),
];

export const breakfastBitId = (you: CharacterId): string =>
  you === 'freeloader' ? 'breakfast-freeloader' : 'breakfast';
