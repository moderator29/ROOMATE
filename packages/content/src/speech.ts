/**
 * What the flat says out loud.
 *
 * Speech bubbles are the thing that makes four raccoons read as roommates
 * rather than as moving props, so these lines are written, not generated.
 * Twelve words or fewer, always. The queue that shows them lives in the
 * client; the rules that choose one live in `packages/sim/src/speech`.
 *
 * 2026-12-05: absorbed the best lines from the orphaned `src/copy/speech.ts`,
 * which nothing imported. This file is the only place the flat's speech
 * lives.
 */

import type { NeedKey } from './needs.js';

/** Why a raccoon opened its mouth. */
export type SpeechTrigger =
  | 'need-low'
  | 'need-critical'
  | 'food-taken'
  | 'chore-done'
  | 'rent-due'
  | 'rent-paid'
  | 'flat-grimy'
  | 'greeting'
  | 'idle'
  | 'mess-noticed'
  | 'mess-cleaned'
  | 'argument'
  | 'waking'
  | 'turning-in';

export interface SpeechLineSet {
  readonly trigger: SpeechTrigger;
  /** Narrows a need-driven trigger to one meter. */
  readonly need?: NeedKey;
  /** At least three, so nobody hears the same line twice in a row. */
  readonly lines: readonly [string, string, string, ...string[]];
}

export const SPEECH: readonly SpeechLineSet[] = [
  {
    trigger: 'need-low',
    need: 'hunger',
    lines: [
      'Is anyone else starving, or is it just me?',
      'I would eat the label off a tin.',
      'My stomach has opinions and it is sharing them.',
      'Name one thing better than food. You cannot.',
    ],
  },
  {
    trigger: 'need-low',
    need: 'energy',
    lines: [
      'I need a nap the size of a weekend.',
      'My legs have clocked off without me.',
      'One more yawn and I am going down.',
      'Wake me when the rent is somebody else’s problem.',
    ],
  },
  {
    trigger: 'need-low',
    need: 'hygiene',
    lines: [
      'I should shower. I will. Later. Probably.',
      'Do not stand downwind of me today.',
      'This hoodie and I have been through things.',
      'The plant leaned away from me. Fair enough.',
    ],
  },
  {
    trigger: 'need-low',
    need: 'social',
    lines: [
      'Does anyone live here, or just me?',
      'I said good morning to the kettle again.',
      'Talk to me. About anything. Please.',
      'I have started explaining my day to the fridge.',
      'I named the houseplant. We are close now.',
    ],
  },
  {
    trigger: 'need-low',
    need: 'sanity',
    lines: [
      'This flat is doing something to my head.',
      'I can hear the fridge thinking.',
      'I need five minutes where nothing beeps.',
    ],
  },
  {
    trigger: 'need-critical',
    need: 'hunger',
    lines: [
      'I am eating something. I am not asking whose.',
      'Feed me or fight me.',
      'Dry pasta is still pasta. Technically.',
    ],
  },
  {
    trigger: 'need-critical',
    need: 'energy',
    lines: [
      'I am sleeping right here. On this floor.',
      'Wake me when the rent is sorted.',
      'Standing up is a skill I have lost.',
    ],
  },
  {
    trigger: 'need-critical',
    need: 'hygiene',
    lines: [
      'Even the plant has moved away from me.',
      'I am a health notice in a hoodie.',
      'Nobody look at me until I have showered.',
    ],
  },
  {
    trigger: 'need-critical',
    need: 'social',
    lines: [
      'I have named all four mugs.',
      'The sofa and I had a real conversation.',
      'Somebody say my name. Out loud. Once.',
    ],
  },
  {
    trigger: 'need-critical',
    need: 'sanity',
    lines: [
      'The wallpaper is making excellent points today.',
      'I am fine. The flat is not.',
      'If the bin speaks again I am leaving.',
    ],
  },
  {
    trigger: 'food-taken',
    lines: [
      "Hey! That's my food!",
      'That had my name on it. In pen.',
      'I counted those. I count everything.',
      'Chewing loudly does not make it yours.',
      'Right. Nothing in this fridge is safe.',
    ],
  },
  {
    trigger: 'chore-done',
    lines: [
      'Done. Somebody write this down.',
      'That is my chore for the week. The month.',
      'Clean flat, clear head, empty soul.',
      'I cleaned. Expect me to mention it all week.',
    ],
  },
  {
    trigger: 'rent-due',
    lines: [
      'Rent. Already. Again.',
      'Everyone check your pockets, properly this time.',
      'The jar is looking a bit thin.',
      'The landlord has been sharpening a clipboard.',
    ],
  },
  {
    trigger: 'rent-paid',
    lines: [
      'Rent is paid. We live another week.',
      'Landlord fed. Flat safe.',
      'That is the scariest bill gone.',
      'Another month in the trenches. Survived.',
    ],
  },
  {
    trigger: 'flat-grimy',
    lines: [
      'This is no longer a flat. It is a situation.',
      'Something in here has started a civilisation.',
      'I am not touching that. Nobody touch that.',
    ],
  },
  {
    trigger: 'greeting',
    lines: [
      'Morning. Do not talk to me yet.',
      'You are up early. Suspicious.',
      'Alright, roomie.',
      'New flatmate. Hide the good snacks.',
      'Welcome in. Your mug is the chipped one.',
    ],
  },
  {
    trigger: 'mess-noticed',
    lines: [
      'The sink is full again. Fascinating.',
      'Someone has built a tower out of plates.',
      'I am looking at the washing up. Pointedly.',
      'Whose bowl is this, and why is it furry?',
      'That is not a sink. That is a project.',
    ],
  },
  {
    trigger: 'mess-cleaned',
    lines: [
      'I washed up. You owe me one.',
      'Sink empty. Do not get used to it.',
      'Cleaned your plates. Again. Noting it.',
    ],
  },
  {
    trigger: 'argument',
    lines: [
      'We are going to talk about those dishes.',
      'I am not your flatmate, I am your cleaner.',
      'Third time this week. I am counting now.',
      'One of us washes up. Guess which one.',
    ],
  },
  {
    trigger: 'waking',
    lines: [
      'Right. Up. Vertical. Nearly.',
      'Who decided mornings were compulsory?',
      'Awake, technically. Functional, no.',
    ],
  },
  {
    trigger: 'turning-in',
    lines: [
      'That is me done. Keep it down.',
      'Bed. Finally. Do not knock.',
      'Do not wake me. I mean it this time.',
    ],
  },
  {
    trigger: 'idle',
    lines: [
      'Good vibes only. Mostly.',
      'One day I will own a sofa like this.',
      'I like it here. I would not say that twice.',
    ],
  },
];

export const SPEECH_TIMING = {
  /** Real seconds a bubble stays up before it fades. */
  holdSeconds: 3.4,
  /** The queue never shows more than this at once, phone included. */
  maxVisible: 2,
  /** Sim minutes before the same raccoon is allowed another unprompted line. */
  idleCooldownMinutes: 45,
} as const;

/**
 * Which container a line is drawn in.
 *
 * The speech-container sheet came back with fifteen shapes and the review
 * passed all fifteen; these are the four the flat can honestly fill today,
 * and each one is chosen by something that is really true rather than for
 * variety:
 *
 * - `say` — out loud, the rounded bubble with a tail. The default.
 * - `think` — the cloud with two trailing dots. Nobody hears it. This is
 *   where a motive goes: a raccoon crossing the kitchen because the sink has
 *   been bothering him since last night is not announcing it to the room.
 * - `shout` — the spiky container. A row, a complaint, a refusal: a line
 *   that has an edge on it.
 * - `whisper` — the dashed container, for a line said while the flat is
 *   asleep. The hour decides it, so it cannot be sprinkled about for effect.
 */
export type SpeechTone = 'say' | 'think' | 'shout' | 'whisper';

/** Hours of the game's own clock during which a line is murmured, not said. */
export const QUIET_HOURS = { from: 23, until: 6 } as const;

/** Whether the flat is asleep at this hour, so a line is whispered. */
export function isQuietHour(hour: number): boolean {
  return hour >= QUIET_HOURS.from || hour < QUIET_HOURS.until;
}
