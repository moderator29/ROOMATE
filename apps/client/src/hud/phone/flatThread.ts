/**
 * The flat's thread, derived from the flat.
 *
 * The founder's rule for the phone is that an app ships when the screen
 * behind it is real, and the fastest way to fake a messaging app is to
 * write twenty lines of banter into a file. So nothing here is written in
 * advance: every message has a **condition that is checked against the
 * simulation**, and a message is sent only while its condition holds. The
 * rent line appears because rent really is due in three days; the mess line
 * appears because `cleanliness` really has fallen under the threshold; the
 * chores line appears because the household counter really did pass ten.
 *
 * Two consequences worth stating, because they are the point:
 *
 * - A message **arrives while you are doing something else**, because the
 *   state it reads changes while you play. That is the unread mark on the
 *   phone key, and it costs no timer and no push.
 * - A message is **stable**: its id is built from the day and the fact it
 *   reports, so the same fact on the same day is the same message, however
 *   many times this runs. Marking it read means something.
 *
 * Once sent, a message stays: `state/flatLog.ts` keeps what the thread has
 * shown, so yesterday's rent nag is still in the chat today (Lane F, wave
 * 90). This file decides what is sent; the log remembers it.
 *
 * It decides nothing about the simulation and reads no clock of its own.
 */

import { t, type CharacterId } from '@roomate/content';

/** Who is talking, and what they said. */
export interface FlatMessage {
  readonly id: string;
  /** The roommate it is from. The player's own lines are not in here yet. */
  readonly from: CharacterId;
  readonly text: string;
  /** Minute of the game's day it was sent, 0 to 1439. */
  readonly minute: number;
  /** The day of the game it was sent on, counting from 1. */
  readonly day: number;
}

/** Everything the thread needs, and nothing it does not. */
export interface FlatFacts {
  readonly day: number;
  readonly minuteOfDay: number;
  readonly daysUntilRent: number;
  /** 0 to 100, higher is cleaner. */
  readonly cleanliness: number;
  readonly choresDone: number;
  /** The open quest, as a flatmate texts about it, or null. */
  readonly quest: { readonly id: string; readonly nudge: string } | null;
  /** Who is in the flat to be talking. Empty means nobody writes. */
  readonly roommates: readonly CharacterId[];
}

/** The flatmate who chases the rent, when he lives here. */
const RENT_CHASER: CharacterId = 'billpayer';

/** Under this the flat is visibly a state, and somebody says so. */
const MESSY_BELOW = 45;

/** Chores are remarked on when the counter passes one of these. */
const CHORE_MARKS = [5, 10, 25, 50] as const;

/**
 * When each kind of line was sent, in minutes of the game's day.
 *
 * Fixed rather than "now" on purpose: a message whose timestamp is whatever
 * moment the player happened to open the phone is a message that was
 * written by the phone. These are the hours a flatmate would actually send
 * them — the rent reminder with the morning, the complaint after supper.
 */
const SENT_AT = {
  welcome: 8 * 60 + 10,
  rent: 9 * 60 + 5,
  mess: 20 * 60 + 40,
  quest: 11 * 60 + 30,
  chores: 18 * 60 + 15,
} as const;

/** The highest chore mark the counter has passed, or null. */
function choreMark(done: number): number | null {
  let passed: number | null = null;
  for (const mark of CHORE_MARKS) if (done >= mark) passed = mark;
  return passed;
}

/**
 * The thread as it stands, oldest first.
 *
 * Messages dated later in the day than the clock are not shown: a flatmate
 * who has not sent it yet has not sent it.
 */
export function flatThread(facts: FlatFacts): readonly FlatMessage[] {
  const { roommates } = facts;
  if (roommates.length === 0) return [];
  /*
   * The Bill-Payer chases the rent: it is who he is (Lane F, wave 90). If he
   * is not in this flat, or is the player, whoever is first does it, so the
   * same voice keeps the same subject all game.
   */
  const chaser = roommates.includes(RENT_CHASER) ? RENT_CHASER : (roommates[0] as CharacterId);
  const other = roommates.find((id) => id !== chaser) ?? chaser;

  const out: FlatMessage[] = [];
  const say = (id: string, from: CharacterId, text: string, minute: number, day: number): void => {
    if (day === facts.day && minute > facts.minuteOfDay) return;
    out.push({ id: `${String(day)}-${id}`, from, text, minute, day });
  };

  if (facts.day === 1) {
    say('welcome', chaser, t('phone.msg.welcome'), SENT_AT.welcome, 1);
  }

  if (facts.daysUntilRent <= 0) {
    say('rent-today', chaser, t('phone.msg.rent.today'), SENT_AT.rent, facts.day);
  } else if (facts.daysUntilRent === 1) {
    say('rent-tomorrow', chaser, t('phone.msg.rent.tomorrow'), SENT_AT.rent, facts.day);
  } else if (facts.daysUntilRent <= 3) {
    const days = String(facts.daysUntilRent);
    say(`rent-${days}`, chaser, t('phone.msg.rent.soon', { days }), SENT_AT.rent, facts.day);
  }

  if (facts.quest !== null) {
    say(`quest-${facts.quest.id}`, other, facts.quest.nudge, SENT_AT.quest, facts.day);
  }

  if (facts.cleanliness < MESSY_BELOW) {
    say('mess', other, t('phone.msg.mess'), SENT_AT.mess, facts.day);
  }

  const mark = choreMark(facts.choresDone);
  if (mark !== null) {
    say(
      `chores-${String(mark)}`,
      chaser,
      t('phone.msg.chores', { count: mark }),
      SENT_AT.chores,
      facts.day,
    );
  }

  return out.sort((a, b) => a.day - b.day || a.minute - b.minute);
}
