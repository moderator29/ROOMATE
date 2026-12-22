/**
 * How a cast listens: every raccoon in earshot looks at whoever is
 * talking, the nearest first and the furthest last (`RIPPLE`), jumps when
 * somebody shouts, and nods as a line lands.
 *
 * Plain code over the voices in `lipFlap.ts` and the positions the caller
 * gives, so the flat, a comedy stage and a film all act the same way. Each
 * listener keeps a little state here: whom he has turned to, when the next
 * turn lands, and the counts his face and head read (`Motion.burst`,
 * `Motion.nod`).
 */

import { RIPPLE } from '@roomate/content';
import { lineOf, talkLevel, talkers } from '../face/lipFlap.ts';
import { LOOK_HEIGHT_M, type Motion } from '../motion.ts';
import { Notices, type Seen } from './notices.ts';

/** The player's own raccoon, whatever his network id: how his voice and his ears are found. */
export const LOCAL_SPEAKER = 'local';

/** Beyond this, metres, a voice is not something to turn round for. */
const EARSHOT_M = 9;
/** Seconds a listener keeps looking after the line has ended, before looking away. */
const LINGER_S = 0.9;

interface Listener {
  /** Whom he is looking at now, and whom he will turn to at `turnAt`. */
  looking: string | null;
  wanted: string | null;
  turnAt: number;
  /** When the line he is looking at ended, for the linger. */
  endedAt: number;
  /** The start of the last line he heard from his speaker: a new one is a new line. */
  lineFrom: number;
  nods: number;
  bursts: number;
  /** A per-listener spread on the ripple, 0 to 1, from his id. */
  spread: number;
  /** What he notices when nobody is talking. */
  readonly notices: Notices;
}

/** A number from 0 to 1 that is always the same for an id. */
function spreadOf(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

export class CastActing {
  private readonly listeners = new Map<string, Listener>();
  /** Where each member stood on his last frame: how the others find a voice. */
  private readonly spots = new Map<string, Seen>();

  private where(id: string): Seen | null {
    return this.spots.get(id) ?? null;
  }

  private listener(id: string): Listener {
    let state = this.listeners.get(id);
    if (state === undefined) {
      state = {
        looking: null,
        wanted: null,
        turnAt: 0,
        endedAt: -1,
        lineFrom: -1,
        nods: 0,
        bursts: 0,
        spread: spreadOf(id),
        notices: new Notices(),
      };
      this.listeners.set(id, state);
    }
    return state;
  }

  /**
   * One frame of one member: notes where he is, and writes his `talk`,
   * `lookAt`, `nod` and `burst` onto his motion.
   */
  act(id: string, motion: Motion, now: number): void {
    const state = this.listener(id);
    const self: Seen = {
      x: motion.x,
      z: motion.z,
      facing: motion.facing,
      doing: motion.clip ?? motion.action,
    };
    this.spots.set(id, self);
    motion.talk = talkLevel(id, now);
    const where = (one: string): Seen | null => this.where(one);
    const heard = talkers(now).find((one) => {
      if (one === id) return false;
      const spot = where(one);
      return spot !== null && Math.hypot(spot.x - self.x, spot.z - self.z) <= EARSHOT_M;
    });
    const speaker = heard ?? null;

    if (speaker !== null && speaker !== state.wanted) {
      /* The ripple: nearer listeners turn sooner. */
      const spot = where(speaker);
      const near =
        spot === null ? 1 : Math.min(1, Math.hypot(spot.x - self.x, spot.z - self.z) / EARSHOT_M);
      const share = Math.min(1, near * 0.75 + state.spread * 0.25);
      state.wanted = speaker;
      state.turnAt = now + RIPPLE.firstSeconds + (RIPPLE.lastSeconds - RIPPLE.firstSeconds) * share;
    }
    if (speaker !== null) state.endedAt = -1;
    else if (state.wanted !== null && state.endedAt < 0) state.endedAt = now;

    if (state.wanted !== null && now >= state.turnAt) state.looking = state.wanted;

    /* A new line from the one he is watching: a shout makes him jump. */
    const line = state.looking === null ? null : lineOf(state.looking);
    if (line !== null && line.from !== state.lineFrom && now >= line.from) {
      if (state.lineFrom >= 0 && state.endedAt < 0) state.nods += 1;
      state.lineFrom = line.from;
      if (line.loud) state.bursts += 1;
    }

    /* The line is over: a nod as it lands, then he looks away. */
    if (state.endedAt >= 0 && now - state.endedAt > LINGER_S) {
      if (state.looking !== null) state.nods += 1;
      state.looking = null;
      state.wanted = null;
      state.endedAt = -1;
      state.lineFrom = -1;
    }

    /* A voice comes first; with nobody talking he looks at what he has just noticed. */
    const noticed = state.notices.step(id, self, this.spots, now);
    const target = where(state.looking ?? noticed ?? '');
    motion.lookAt = target === null ? null : { x: target.x, y: LOOK_HEIGHT_M, z: target.z };
    motion.nod = state.nods;
    motion.burst = state.bursts;
    motion.prick = state.notices.pricks;
  }

  /** Forget a listener who has gone. */
  forget(id: string): void {
    this.listeners.delete(id);
    this.spots.delete(id);
  }
}

/** The flat's one cast: every raccoon drawn there listens through it. */
export const FLAT_CAST = new CastActing();
