/**
 * The sounds of things that happen, as opposed to things that are pressed.
 *
 * The founder, 9 December: "No sound for button click or anything. Game
 * sound." A control answers the thumb with a buzz and no sound (the ui bus
 * is silent, `ui/feedback.ts` holds it). An *event* is the world telling the
 * player something: a message arrives, somebody knocks, coins land after the
 * server said they moved, a goal is done, the day turns. Those may sound,
 * and this is the one table of them, so a lane names what happened and
 * Lane 16 decides what it sounds like (`playEvent` in `audio/events.ts`).
 *
 * Nothing here may be the answer to a tap: an event is played when the
 * thing happened (a server event, a timer in the world), never from a
 * button's handler. Money is announced only after the transaction is real.
 */

import type { AudioLevelName } from '../audio.js';

export const GAME_EVENTS = [
  'message-arrives',
  'call-arrives',
  'someone-at-door',
  'coins-land',
  'gift-lands',
  'goal-done',
  'level-up',
  'day-turns',
  'hour-turns',
  'need-low',
  'need-critical',
  'world-notice',
  'ticket-printed',
  'connection-lost',
] as const;

export type GameEvent = (typeof GAME_EVENTS)[number];

export interface GameEventSound {
  readonly sound: AudioLevelName;
  /** A multiplier on the sound's own level. */
  readonly gain: number;
}

export const GAME_EVENT_SOUNDS: Readonly<Record<GameEvent, GameEventSound>> = {
  /** A flatmate's message on the phone: the phone's own buzz on the table. */
  'message-arrives': { sound: 'phoneBuzz', gain: 0.8 },
  'call-arrives': { sound: 'phoneRing', gain: 0.9 },
  'someone-at-door': { sound: 'knock', gain: 1 },
  /** Only after the server says the money moved. */
  'coins-land': { sound: 'coin', gain: 1 },
  'gift-lands': { sound: 'coinsPour', gain: 1 },
  'goal-done': { sound: 'goal', gain: 1 },
  'level-up': { sound: 'confetti', gain: 0.9 },
  'day-turns': { sound: 'shopBell', gain: 0.8 },
  'hour-turns': { sound: 'hour', gain: 0.8 },
  'need-low': { sound: 'needLow', gain: 1 },
  'need-critical': { sound: 'alarm', gain: 0.8 },
  /** Something in the world worth a glance: rent due, the shop closing. */
  'world-notice': { sound: 'noticeChime', gain: 1 },
  /** A ticket coming out of the machine: the machine's doing, not the button's. */
  'ticket-printed': { sound: 'ticketPrint', gain: 1 },
  /** The one thing a player must know without looking. */
  'connection-lost': { sound: 'error', gain: 1 },
};
