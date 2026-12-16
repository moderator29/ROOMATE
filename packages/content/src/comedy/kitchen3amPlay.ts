/**
 * The 3am kitchen thief, as the game plays it (`KITCHEN_3AM` is the film).
 *
 * The film's first fourteen seconds are the setup: the sneak, the raid, the
 * sauce, the catch. In the game the player is the thief, so the scene
 * freezes on the catch (`KITCHEN_3AM_FREEZE`) and the player picks one of
 * the library's five answers (`COMEDY-LIBRARY.md` §4): own it, an excuse,
 * blame a flatmate, run, or cook breakfast. Each plays its own ending here,
 * then control comes back. What the answer does to the flat (bonds,
 * grudges, the larder) is the desk's, from the `midnight-thief` bit.
 *
 * It is cast by role, not by name, because the flat is whoever lives in it:
 * the thief is the player's raccoon, the owner and the one who wanders in
 * are the roommates the desk cast. The owner's comebacks are his own
 * (`OWNER_VOICE`), so a Bill-Payer and a Boss Lady never say the same thing.
 */

import type { CharacterId } from '../characters.js';
import type { SpeechTone } from '../speech.js';
import { KITCHEN_3AM } from './kitchen3am.js';
import type { CulpritChoice } from './types.js';
import type { Blocking, DirectedLine, DirectedScene, PlanPoint, ShotKey } from './directed.js';

/** Seconds into the scene it freezes for the choice: the catch. */
export const KITCHEN_3AM_FREEZE = 14.4;

/** Seconds the screen takes to dip and come back when control returns. */
export const KITCHEN_3AM_HANDBACK = 0.6;

export type Kitchen3amRole = 'thief' | 'owner' | 'third';

export interface Kitchen3amCast {
  readonly thief: CharacterId;
  readonly owner: CharacterId;
  /** Nobody else is home: the blame has nobody to land on but the cat. */
  readonly third: CharacterId | null;
}

const ROLES: readonly Kitchen3amRole[] = ['thief', 'owner', 'third'];

/** Which raccoon of the film plays which role. */
const FILM_ROLE: Readonly<Record<Kitchen3amRole, CharacterId>> = {
  thief: 'freeloader',
  owner: 'gymbro',
  third: 'billpayer',
};

/* Marks, from the film. */
const EATING: PlanPoint = [8.65, 1.62];
const CATCH: PlanPoint = [10.15, 2.3];
const HANDING: PlanPoint = [9.4, 2.0];
const HOB: PlanPoint = [10.25, 1.3];
const THIRD_STOP: PlanPoint = [9.25, 2.75];
const OFFSTAGE_THIRD: PlanPoint = [1.0, 5.5];
const BEDROOM_RUN: readonly PlanPoint[] = [EATING, [9.0, 2.4], [9.3, 4.2], [9.3, 5.5], [9.9, 5.5]];
const OWNER_SLIPS: PlanPoint = [9.25, 3.7];

const E = KITCHEN_3AM_FREEZE;

/** Seconds a bubble takes to fade once its line ends (`BUBBLE_OUT` on the stage), so the accusation is gone before the answers slide in. */
const BUBBLE_GONE = 0.25;
/** Where the owner watches breakfast from: beside the hob, west of it, clear of the camera's line. */
const BESIDE_HOB: PlanPoint = [9.35, 2.0];

/** Reading time for a line: 60 ms a letter, never under 1.6 s (COM-145). */
export function readSeconds(text: string): number {
  return Math.max(1.6, text.length * 0.06);
}
const WRAP = ['sandwich-wrap'] as const;

/** An owner's own comebacks, one per ending. */
interface OwnerVoice {
  readonly accuse: string;
  readonly ownIt: string;
  readonly excuseLanded: string;
  readonly blameLanded: string;
  readonly run: string;
  readonly amends: string;
}

const DEFAULT_VOICE: OwnerVoice = {
  accuse: 'That was mine. It had my name on it.',
  ownIt: 'Tomorrow. Labelled. Twice.',
  excuseLanded: 'That is... actually fair.',
  blameLanded: 'You? At this hour?',
  run: 'Come back with my wrap!',
  amends: 'With eggs?',
};

export const OWNER_VOICE: Readonly<Partial<Record<CharacterId, OwnerVoice>>> = {
  billpayer: {
    ...DEFAULT_VOICE,
    ownIt: 'Tomorrow. With a receipt.',
    blameLanded: 'You? I trusted you with the bills.',
    run: 'That wrap was in the budget!',
    amends: 'Is that in the budget?',
  },
  bosslady: {
    ...DEFAULT_VOICE,
    ownIt: 'Tomorrow. I am adding it to the rota.',
    excuseLanded: 'Fine. Kitchen meeting at eight.',
    blameLanded: 'You. My office. Eight sharp.',
    run: 'Running is a second offence!',
    amends: 'Eggs. Properly scrambled. I will inspect.',
  },
  boss: {
    ...DEFAULT_VOICE,
    ownIt: 'Tomorrow. Before my alarm.',
    excuseLanded: 'Hm. Very thorough of you.',
    run: 'I know where you sleep!',
    amends: 'With extra toast.',
  },
  freeloader: {
    ...DEFAULT_VOICE,
    ownIt: 'Fine. Tomorrow. Probably.',
    excuseLanded: 'Respect, honestly.',
    amends: 'Can I have two?',
  },
  gymbro: {
    ...DEFAULT_VOICE,
    ownIt: 'You owe me forty grams of protein.',
    amends: 'Six egg whites. Mine.',
  },
};

export function ownerVoice(owner: CharacterId): OwnerVoice {
  return OWNER_VOICE[owner] ?? DEFAULT_VOICE;
}

/** A beat written by role: `look` names a role, not a raccoon. */
type RoleBeat = Omit<Blocking, 'look'> & { readonly look?: Kitchen3amRole | PlanPoint };

/** One ending, by role, its times in seconds from the start of the scene. */
interface Ending {
  readonly seconds: number;
  readonly thief: readonly RoleBeat[];
  readonly owner: readonly RoleBeat[];
  readonly third: readonly RoleBeat[];
  readonly lines: readonly RoleLine[];
  readonly camera: readonly ShotKey[];
}

interface RoleLine {
  readonly who: Kitchen3amRole;
  readonly from: number;
  readonly to: number;
  readonly text: string;
  readonly tone: SpeechTone;
}

const THIRD_ASLEEP: readonly RoleBeat[] = [
  { from: 0, to: E + 20, at: OFFSTAGE_THIRD, facing: 90, expression: 'asleep' },
];

function ownIt(voice: OwnerVoice): Ending {
  return {
    seconds: 9,
    thief: [
      {
        from: E,
        to: E + 1.6,
        path: [EATING, HANDING],
        expression: 'guilty',
        carry: WRAP,
        sauce: 1,
      },
      {
        from: E + 1.6,
        to: E + 3.2,
        at: HANDING,
        look: 'owner',
        clip: 'hand-over',
        expression: 'guilty',
        carry: WRAP,
        sauce: 1,
      },
      {
        from: E + 3.2,
        to: E + 6.4,
        at: HANDING,
        look: 'owner',
        clip: 'talk',
        expression: 'embarrassed',
        sauce: 1,
      },
      {
        from: E + 6.4,
        to: E + 9,
        at: HANDING,
        look: 'owner',
        clip: 'shrug',
        expression: 'embarrassed',
        sauce: 0.4,
      },
    ],
    owner: [
      { from: E, to: E + 1.6, at: CATCH, look: 'thief', clip: 'hands-hips', expression: 'angry' },
      {
        from: E + 1.6,
        to: E + 3.2,
        at: CATCH,
        look: 'thief',
        clip: 'receive',
        expression: 'frustrated',
        carry: WRAP,
      },
      {
        from: E + 3.2,
        to: E + 6.4,
        at: CATCH,
        look: 'thief',
        clip: 'listen',
        expression: 'frustrated',
        carry: WRAP,
      },
      {
        from: E + 6.4,
        to: E + 9,
        at: CATCH,
        look: 'thief',
        clip: 'talk',
        expression: 'neutral',
        carry: WRAP,
      },
    ],
    third: THIRD_ASLEEP,
    lines: [
      {
        who: 'thief',
        from: E + 3.3,
        to: E + 6.1,
        text: 'Sorry. I will replace it tomorrow.',
        tone: 'say',
      },
      { who: 'owner', from: E + 6.5, to: E + 8.8, text: voice.ownIt, tone: 'say' },
    ],
    camera: [
      { t: E + 0.6, target: [9.4, 0.95, 2.0], azimuth: 10, pitch: 28, distance: 4.4 },
      { t: E + 6, target: [9.6, 1.0, 2.1], azimuth: 14, pitch: 25, distance: 3.6 },
      { t: E + 9, target: [9.5, 0.9, 2.2], azimuth: 18, pitch: 30, distance: 4.6 },
    ],
  };
}

function excuse(voice: OwnerVoice, landed: boolean): Ending {
  const beats: RoleBeat[] = [
    {
      from: E,
      to: E + 3.2,
      at: EATING,
      look: 'owner',
      clip: 'hide-behind-back',
      expression: 'guilty',
      sauce: 1,
    },
    {
      from: E + 3.2,
      to: E + 5.6,
      at: EATING,
      look: 'owner',
      clip: 'talk',
      fallback: 'wave',
      expression: 'smug',
      sauce: 1,
    },
    {
      from: E + 5.6,
      to: E + 8.4,
      at: EATING,
      look: 'owner',
      clip: 'talk',
      expression: 'smug',
      sauce: 1,
    },
  ];
  const thief: RoleBeat[] = landed
    ? [
        ...beats,
        {
          from: E + 8.4,
          to: E + 11.5,
          at: EATING,
          look: 'owner',
          clip: 'shrug',
          expression: 'smug',
          sauce: 1,
        },
      ]
    : [
        ...beats,
        // Caught with it on his face: he turns it to us, deadpan.
        {
          from: E + 8.4,
          to: E + 10.2,
          at: EATING,
          facing: 18,
          expression: 'embarrassed',
          sauce: 1,
        },
        {
          from: E + 10.2,
          to: E + 11.5,
          at: EATING,
          look: 'owner',
          clip: 'shrug',
          expression: 'embarrassed',
          sauce: 1,
        },
      ];
  return {
    seconds: 11.5,
    thief,
    owner: [
      {
        from: E,
        to: E + 3.2,
        at: CATCH,
        look: 'thief',
        clip: 'argue',
        fallback: 'push',
        expression: 'angry',
      },
      {
        from: E + 3.2,
        to: E + 5.6,
        at: CATCH,
        look: 'thief',
        clip: 'hands-hips',
        expression: 'surprised',
      },
      {
        from: E + 5.6,
        to: E + 8.4,
        at: CATCH,
        look: 'thief',
        clip: 'listen',
        expression: 'frustrated',
      },
      landed
        ? {
            from: E + 8.4,
            to: E + 11.5,
            at: CATCH,
            look: 'thief',
            clip: 'eye-roll',
            expression: 'side-eye',
          }
        : {
            from: E + 8.4,
            to: E + 11.5,
            at: CATCH,
            look: 'thief',
            clip: 'argue-point',
            fallback: 'push',
            expression: 'angry',
          },
    ],
    third: THIRD_ASLEEP,
    lines: [
      {
        who: 'thief',
        from: E + 0.4,
        to: E + 3.0,
        text: 'I am only testing your food. Safety first.',
        tone: 'say',
      },
      { who: 'owner', from: E + 3.4, to: E + 5.0, text: 'At 3am?', tone: 'say' },
      {
        who: 'thief',
        from: E + 5.7,
        to: E + 8.3,
        text: "Food poisoning doesn't respect office hours.",
        tone: 'say',
      },
      landed
        ? { who: 'owner', from: E + 8.6, to: E + 11.2, text: voice.excuseLanded, tone: 'say' }
        : {
            who: 'owner',
            from: E + 8.6,
            to: E + 11.2,
            text: 'You have sauce all over your face.',
            tone: 'shout',
          },
    ],
    camera: [
      { t: E + 0.8, target: [9.35, 0.95, 2.0], azimuth: 8, pitch: 29, distance: 4.7 },
      // Push in on the founder's line, then tighter on the sauce: the evidence.
      { t: E + 6.2, target: [8.8, 1.0, 1.75], azimuth: 16, pitch: 24, distance: 3.0 },
      { t: E + 9.4, target: [9.05, 0.95, 1.8], azimuth: 14, pitch: 26, distance: 3.0 },
      { t: E + 11.5, target: [9.35, 0.95, 2.0], azimuth: 12, pitch: 29, distance: 4.6 },
    ],
  };
}

function blame(voice: OwnerVoice, landed: boolean, third: boolean): Ending {
  const thirdBeats: RoleBeat[] = third
    ? [
        { from: 0, to: E, at: OFFSTAGE_THIRD, facing: 90, expression: 'asleep' },
        {
          from: E,
          to: E + 5,
          path: [OFFSTAGE_THIRD, [9.2, 5.5], [9.15, 4.0], THIRD_STOP],
          expression: 'sleepy',
          gesture: 'yawn',
        },
        {
          from: E + 5,
          to: E + 7.8,
          at: THIRD_STOP,
          look: 'thief',
          clip: 'double-take',
          expression: 'surprised',
        },
        landed
          ? {
              from: E + 7.8,
              to: E + 12,
              at: THIRD_STOP,
              look: 'owner',
              clip: 'shrug',
              expression: 'sleepy',
            }
          : {
              from: E + 7.8,
              to: E + 12,
              at: THIRD_STOP,
              look: 'owner',
              clip: 'talk',
              expression: 'frustrated',
            },
      ]
    : [...THIRD_ASLEEP];
  return {
    seconds: 12,
    thief: [
      {
        from: E,
        to: E + 5,
        at: EATING,
        look: 'owner',
        clip: 'hide-behind-back',
        expression: 'guilty',
        sauce: 1,
      },
      {
        from: E + 5,
        to: E + 7.8,
        at: EATING,
        look: third ? 'third' : THIRD_STOP,
        clip: 'argue-point',
        fallback: 'push',
        expression: 'smug',
        sauce: 1,
      },
      {
        from: E + 7.8,
        to: E + 12,
        at: EATING,
        look: 'owner',
        expression: landed ? 'smug' : 'embarrassed',
        sauce: 1,
      },
    ],
    owner: [
      { from: E, to: E + 5, at: CATCH, look: 'thief', clip: 'hands-hips', expression: 'angry' },
      {
        from: E + 5,
        to: E + 7.8,
        at: CATCH,
        look: third ? 'third' : THIRD_STOP,
        expression: 'surprised',
        gesture: 'notice',
      },
      landed
        ? {
            from: E + 7.8,
            to: E + 12,
            at: CATCH,
            look: third ? 'third' : THIRD_STOP,
            clip: 'argue-point',
            fallback: 'push',
            expression: 'angry',
          }
        : {
            from: E + 7.8,
            to: E + 12,
            at: CATCH,
            look: 'thief',
            clip: 'facepalm',
            expression: 'frustrated',
          },
    ],
    third: thirdBeats,
    lines: [
      {
        who: 'thief',
        from: E + 5.1,
        to: E + 7.7,
        text: 'I caught them. I was confiscating it.',
        tone: 'say',
      },
      landed
        ? { who: 'owner', from: E + 8, to: E + 11.6, text: voice.blameLanded, tone: 'shout' }
        : {
            who: third ? 'third' : 'owner',
            from: E + 8,
            to: E + 11.6,
            text: third ? 'I have been asleep for hours.' : 'Nobody else is home.',
            tone: 'say',
          },
    ],
    camera: [
      { t: E + 1, target: [9.35, 0.95, 2.2], azimuth: 8, pitch: 31, distance: 5.2 },
      { t: E + 5.5, target: [9.2, 0.95, 2.4], azimuth: 4, pitch: 30, distance: 5.4 },
      { t: E + 12, target: [9.3, 0.95, 2.3], azimuth: 10, pitch: 28, distance: 4.8 },
    ],
  };
}

function run(voice: OwnerVoice): Ending {
  return {
    seconds: 8,
    thief: [
      {
        from: E,
        to: E + 0.6,
        at: EATING,
        look: 'owner',
        clip: 'double-take',
        expression: 'surprised',
        carry: WRAP,
        sauce: 1,
      },
      { from: E + 0.6, to: E + 3.4, path: BEDROOM_RUN, expression: 'smug', carry: WRAP, sauce: 1 },
      {
        from: E + 3.4,
        to: E + 8,
        at: BEDROOM_RUN[BEDROOM_RUN.length - 1] ?? EATING,
        facing: 90,
        expression: 'smug',
        carry: WRAP,
        sauce: 1,
      },
    ],
    owner: [
      {
        from: E,
        to: E + 1.2,
        at: CATCH,
        look: 'thief',
        expression: 'surprised',
        gesture: 'notice',
      },
      { from: E + 1.2, to: E + 3.0, path: [CATCH, [9.4, 2.9], OWNER_SLIPS], expression: 'angry' },
      {
        from: E + 3.0,
        to: E + 6.2,
        at: OWNER_SLIPS,
        facing: 0,
        clip: 'slip-fall',
        expression: 'surprised',
      },
      {
        from: E + 6.2,
        to: E + 8,
        at: OWNER_SLIPS,
        look: [9.9, 5.5],
        clip: 'hands-hips',
        expression: 'frustrated',
      },
    ],
    third: THIRD_ASLEEP,
    lines: [{ who: 'owner', from: E + 1.4, to: E + 3.6, text: voice.run, tone: 'shout' }],
    camera: [
      { t: E + 0.8, target: [9.2, 0.9, 2.6], azimuth: 12, pitch: 34, distance: 5.6 },
      { t: E + 4, target: [9.3, 0.8, 3.6], azimuth: 8, pitch: 36, distance: 6.0 },
      { t: E + 8, target: [9.3, 0.8, 3.7], azimuth: 10, pitch: 34, distance: 5.2 },
    ],
  };
}

function amends(voice: OwnerVoice): Ending {
  return {
    seconds: 10,
    thief: [
      {
        from: E,
        to: E + 1.8,
        path: [EATING, [9.4, 1.6], HOB],
        expression: 'embarrassed',
        sauce: 1,
      },
      {
        from: E + 1.8,
        to: E + 6,
        at: HOB,
        facing: 180,
        clip: 'cook',
        fallback: 'carry',
        action: 'stand-use',
        expression: 'happy',
        sauce: 1,
      },
      {
        from: E + 6,
        to: E + 8,
        at: HOB,
        look: 'owner',
        clip: 'talk',
        expression: 'happy',
        sauce: 1,
      },
      {
        from: E + 8,
        to: E + 10,
        at: HOB,
        look: 'owner',
        clip: 'shrug',
        expression: 'happy',
        sauce: 0.6,
      },
    ],
    /*
     * The owner steps round to the island's end, beside the hob rather than
     * between it and the room, so the shot has both faces and the pan.
     */
    owner: [
      {
        from: E,
        to: E + 1.4,
        at: CATCH,
        look: 'thief',
        clip: 'hands-hips',
        expression: 'surprised',
      },
      {
        from: E + 1.4,
        to: E + 2.2,
        path: [CATCH, BESIDE_HOB],
        look: 'thief',
        expression: 'surprised',
      },
      {
        from: E + 2.2,
        to: E + 6,
        at: BESIDE_HOB,
        look: 'thief',
        clip: 'listen',
        expression: 'hungry',
      },
      { from: E + 6, to: E + 8, at: BESIDE_HOB, look: 'thief', clip: 'talk', expression: 'happy' },
      {
        from: E + 8,
        to: E + 10,
        at: BESIDE_HOB,
        look: 'thief',
        clip: 'laugh',
        expression: 'happy',
      },
    ],
    third: THIRD_ASLEEP,
    lines: [
      {
        who: 'thief',
        from: E + 2.2,
        to: E + 5.4,
        text: 'Breakfast. For everyone. On me.',
        tone: 'say',
      },
      { who: 'owner', from: E + 6.1, to: E + 7.9, text: voice.amends, tone: 'say' },
      { who: 'thief', from: E + 8.1, to: E + 9.8, text: 'With eggs.', tone: 'say' },
    ],
    camera: [
      { t: E + 1, target: [9.8, 0.95, 1.8], azimuth: 12, pitch: 30, distance: 4.8 },
      { t: E + 6, target: [9.9, 1.0, 1.6], azimuth: 14, pitch: 26, distance: 3.9 },
      { t: E + 10, target: [9.85, 0.95, 1.7], azimuth: 16, pitch: 30, distance: 4.6 },
    ],
  };
}

/** The film's part for a role, up to the catch, its blocking cut at the freeze. */
function introOf(role: Kitchen3amRole): readonly RoleBeat[] {
  const film = KITCHEN_3AM.cast.find((member) => member.id === FILM_ROLE[role]);
  const beats = (film?.blocking ?? []).filter((beat) => beat.from < E);
  return beats.map((beat): RoleBeat => {
    const { look, ...rest } = beat.to > E ? { ...beat, to: E } : beat;
    if (look === undefined) return rest;
    if (typeof look !== 'string') return { ...rest, look };
    const role = ROLES.find((one) => FILM_ROLE[one] === look);
    return role === undefined ? rest : { ...rest, look: role };
  });
}

/**
 * The film's lines up to the catch, and the owner's accusation, which
 * lands just before the freeze: a bubble left hanging would sit under the
 * answers sheet.
 */
function introLines(voice: OwnerVoice): readonly RoleLine[] {
  const filmLines: RoleLine[] = KITCHEN_3AM.lines
    .filter((line) => line.to < E && line.who === FILM_ROLE.thief)
    .map((line) => ({ ...line, who: 'thief' }));
  return [
    ...filmLines,
    {
      who: 'owner',
      from: E - readSeconds(voice.accuse) - BUBBLE_GONE,
      to: E - BUBBLE_GONE,
      text: voice.accuse,
      tone: 'shout',
    },
  ];
}

const INTRO_CAMERA: readonly ShotKey[] = KITCHEN_3AM.camera.filter((key) => key.t < E);

function endingFor(
  choice: CulpritChoice,
  voice: OwnerVoice,
  landed: boolean,
  third: boolean,
): Ending {
  switch (choice) {
    case 'own-it':
      return ownIt(voice);
    case 'excuse':
      return excuse(voice, landed);
    case 'blame':
      return blame(voice, landed, third);
    case 'run':
      return run(voice);
    case 'amends':
      return amends(voice);
  }
}

/**
 * Every line held long enough to read (`readSeconds`), but never into the
 * same speaker's next line, nor past `cap` (the freeze, for the intro).
 */
function readable(lines: readonly RoleLine[], cap: number): RoleLine[] {
  return lines.map((line) => {
    const next = lines
      .filter((other) => other.who === line.who && other.from > line.from)
      .reduce((soonest, other) => Math.min(soonest, other.from), Infinity);
    const to = Math.min(Math.max(line.to, line.from + readSeconds(line.text)), next, cap);
    return { ...line, to: Math.max(line.to, to) };
  });
}

/** A role beat with its `look` turned into the raccoon playing that role. */
function castBeat(beat: RoleBeat, ids: Readonly<Record<Kitchen3amRole, CharacterId>>): Blocking {
  const { look, ...rest } = beat;
  if (look === undefined) return rest;
  return { ...rest, look: typeof look === 'string' ? ids[look] : look };
}

export interface Kitchen3amPlay {
  readonly scene: DirectedScene;
  /** Where the thief stands when it ends: where the player gets control back. */
  readonly thiefEnds: PlanPoint;
}

/**
 * The scene as the game plays it, cast. With no ending it runs up to the
 * catch and holds there; with one, it plays on to that ending's last beat.
 */
export function kitchen3amPlay(
  cast: Kitchen3amCast,
  ending: { readonly choice: CulpritChoice; readonly landed: boolean } | null,
): Kitchen3amPlay {
  const voice = ownerVoice(cast.owner);
  const hasThird = cast.third !== null;
  const ids: Record<Kitchen3amRole, CharacterId> = {
    thief: cast.thief,
    owner: cast.owner,
    // No third raccoon: a stand-in id that no beat of a shown actor points at.
    third: cast.third ?? cast.owner,
  };
  const tail = ending === null ? null : endingFor(ending.choice, voice, ending.landed, hasThird);
  const part = (role: Kitchen3amRole): readonly Blocking[] => {
    const intro = role === 'third' ? THIRD_ASLEEP.map((b) => ({ ...b, to: E })) : introOf(role);
    const after = tail === null ? [] : tail[role];
    const own = role === 'third' && tail !== null ? after : [...intro, ...after];
    return own.map((beat) => castBeat(beat, ids));
  };
  const lines: DirectedLine[] = [
    ...readable(introLines(voice), E - BUBBLE_GONE),
    ...readable(tail?.lines ?? [], Infinity),
  ].map((line) => ({
    who: ids[line.who],
    from: line.from,
    to: line.to,
    text: line.text,
    tone: line.tone,
  }));
  const thiefPart = part('thief');
  const last = thiefPart[thiefPart.length - 1];
  const thiefEnds: PlanPoint = last?.at ?? last?.path?.[last.path.length - 1] ?? EATING;
  const members = [
    { id: cast.thief, blocking: thiefPart },
    { id: cast.owner, blocking: part('owner') },
    ...(cast.third === null ? [] : [{ id: cast.third, blocking: part('third') }]),
  ];
  /*
   * The freeze frames the thief and the owner in the left of the screen:
   * the five answers slide in from the right edge and must not cover
   * either face.
   */
  const freezeKey: ShotKey = {
    t: E,
    target: [10.5, 0.95, 2.1],
    azimuth: 6,
    pitch: 30,
    distance: 5.4,
  };
  return {
    scene: {
      ...KITCHEN_3AM,
      id: 'kitchen-3am-play',
      seconds:
        tail === null ? E : Math.max(E + tail.seconds, ...lines.map((l) => l.to + BUBBLE_GONE)),
      cast: members,
      lines,
      doors: [{ objectId: 'fridge', opens: 6.7, shuts: tail === null ? E + 60 : E + 1.2 }],
      props: [],
      camera: [...INTRO_CAMERA, freezeKey, ...(tail?.camera ?? [])],
    },
    thiefEnds,
  };
}
