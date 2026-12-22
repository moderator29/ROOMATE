/**
 * The comedy engine's dials (`docs/design/COMEDY.md` §3.5). The engine in
 * `packages/sim/src/comedy/` holds none of its own.
 */

import type { CharacterId } from '../characters.js';
import type { ChoiceKind, FlatScar } from './types.js';

export const COMEDY_TUNING = {
  /** At most this many bits a day. A flat funny every ten seconds stops being funny. */
  maxPerDay: 3,
  /** Sim minutes of real quiet after a bit before the next may start. */
  quietMinutes: 150,
  /** The director looks for a bit this often, in sim minutes. */
  checkEveryMinutes: 10,
  /** And takes the chance this often when one is eligible. */
  takeChance: 0.3,
  /**
   * Alone, no bit starts while the player is still arriving: until this many
   * seconds of play on this visit, and until they have walked this far. The
   * first look then falls `settleMinutes` later or more, at a minute of the
   * flat's own, so two flats do not open on the same second.
   */
  arrival: { quietSeconds: 20, walkedMetres: 1, settleMinutes: 3 },
  /** The hour a bit may come back from another day: over breakfast, not at midnight. */
  callbackHour: 7,
  /**
   * Sim minutes left alone after a job a player chose is done, so a scene
   * lands on a player looking at a clean sink and never on the last wipe.
   */
  afterJobMinutes: 2,
  /** How well a character fits a role nobody wrote them into. */
  defaultFit: 1,
  /** A real player is this much more likely to be cast in a role they fit. */
  playerFit: 6,
  /**
   * A bit that uses what is already happening is preferred by this much:
   * the culprit is already in the room the bit starts in.
   */
  alreadyHappening: 3,
  /** Sim minutes a choice waits before the engine answers in character. */
  choiceTimeoutMinutes: 8,
  /**
   * Alone, real seconds the flat's clock holds once the choice sheet is up
   * (COM-150). The clock also holds while the setup is read, so the timeout
   * above only starts to run once the player has had this long to read.
   */
  choiceReadSeconds: 20,
  /** An excuse lands at this chance before the room is read. */
  excuseBase: 0.45,
  /** Each time this culprit did it before, the room believes them this much less. */
  excusePerRepeat: 0.15,
  /** A blame lands at this chance, less the blamed one's trust in the room. */
  blameBase: 0.4,
  /** Marks older than this many days are forgotten. */
  memoryDays: 14,
  /** Repeats inside this many days escalate the bit. */
  escalationDays: 7,
  /** A nickname is used for this many days after it is earned. */
  nicknameDays: 7,
  /** At most this many nicknames per person; the newest wins. */
  nicknamesPerPerson: 3,
  /** Clip logs a flat keeps for Clip it: the latest bits, newest last. */
  clipsKept: 12,
} as const;

/** How long each scar stays on the flat, in days. */
export const SCAR_DAYS: Readonly<Record<FlatScar, number>> = {
  'fridge-lock': 5,
  'fridge-camera': 4,
  'rota-on-wall': 7,
  'forms-on-fridge': 7,
  'thermostat-sign': 3,
  'smoke-stain': 2,
  'bathroom-timer': 4,
  'remote-on-a-string': 6,
};

/** How long each beat holds, in milliseconds, before the next. */
export const BEAT_MS = {
  move: 2400,
  enter: 900,
  exit: 1400,
  look: 500,
  use: 1200,
  eat: 1600,
  freeze: 700,
  hide: 600,
  gesture: 1100,
  say: 2200,
  emote: 600,
  face: 300,
  slip: 500,
  fall: 900,
  getUp: 900,
  chase: 3000,
  prop: 200,
  catchCam: 1100,
  sting: 300,
  wait: 800,
  choice: 0,
  chip: 700,
} as const;

/**
 * How each character answers when the engine answers for them: weights per
 * choice. The Freeloader excuses and runs off; the Bill-Payer owns it.
 */
export const CHOICE_LEANING: Readonly<
  Partial<Record<CharacterId, Readonly<Partial<Record<ChoiceKind, number>>>>>
> = {
  bosslady: { 'own-it': 1, excuse: 1, blame: 3, amends: 1, confront: 5, snitch: 2, film: 1 },
  boss: { excuse: 4, blame: 4, run: 1, 'own-it': 0.5, confront: 4, 'join-in': 2, snitch: 1 },
  billpayer: { 'own-it': 4, amends: 3, excuse: 0.5, 'let-go': 3, confront: 2, snitch: 2 },
  freeloader: { excuse: 5, run: 3, blame: 2, 'own-it': 0.5, 'join-in': 5, 'let-go': 2 },
  gymbro: { run: 3, 'own-it': 2, confront: 3, 'join-in': 2 },
  influencer: { excuse: 3, film: 6, 'join-in': 2 },
  cryptodegen: { excuse: 4, blame: 2, film: 2, 'let-go': 2 },
  nightowl: { run: 2, excuse: 2, 'let-go': 4 },
};

/** The weight of an answer nobody leans to: every answer is possible. */
export const CHOICE_LEANING_FLOOR = 0.5;

/**
 * How readily each character swallows an excuse, as a multiplier on the
 * chance it lands. The same excuse works on the Freeloader and dies on the
 * Bill-Payer.
 */
export const EXCUSE_EAR: Readonly<Partial<Record<CharacterId, number>>> = {
  bosslady: 0.5,
  boss: 0.8,
  billpayer: 0.35,
  freeloader: 1.8,
  gymbro: 1.3,
  influencer: 1.1,
  cryptodegen: 1.4,
  nightowl: 1,
};
