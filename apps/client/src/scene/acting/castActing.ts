/**
 * How a cast listens: every raccoon in earshot looks at whoever is
 * talking, the nearest first and the furthest last (`RIPPLE`), jumps when
 * somebody shouts, and nods as a line lands. Who talks looks at whom he is
 * talking to (`TALK_EYES`).
 *
 * Plain code over the voices in `lipFlap.ts` and the positions the caller
 * gives, so the flat, a comedy stage and a film all act the same way. Each
 * listener keeps a little state here: whom he has turned to, when the next
 * turn lands, and the counts his face and head read (`Motion.burst`,
 * `Motion.nod`).
 */

import { RIPPLE, TALK_EYES } from '@roomate/content';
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
  /** Whom he last listened to, and when: what he says next is said to him. */
  heard: string | null;
  heardAt: number;
  /** Whom he is saying his own line to, and when that line began. */
  telling: string | null;
  tellingFrom: number;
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

/** Whom he is talking with, or for a moment now and then a little to one side of him. */
function glancing(self: Seen, at: Seen, clock: number): NonNullable<Motion['lookAt']> {
  const { everySeconds, seconds, yaw } = TALK_EYES.glance;
  const turns = Math.floor(clock / everySeconds);
  const aside = clock - turns * everySeconds < seconds ? (turns % 2 === 0 ? yaw : -yaw) : 0;
  const [dx, dz] = [at.x - self.x, at.z - self.z];
  const [sin, cos] = [Math.sin(aside), Math.cos(aside)];
  return {
    x: self.x + dx * cos + dz * sin,
    y: LOOK_HEIGHT_M,
    z: self.z + dz * cos - dx * sin,
  };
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
        heard: null,
        heardAt: -Infinity,
        telling: null,
        tellingFrom: -1,
        nods: 0,
        bursts: 0,
        spread: spreadOf(id),
        notices: new Notices(),
      };
      this.listeners.set(id, state);
    }
    return state;
  }

  /** How far off somebody in earshot and not behind him is, or null. */
  private inFront(self: Seen, one: string | null): number | null {
    const spot = one === null ? null : this.where(one);
    if (spot === null) return null;
    const [dx, dz] = [spot.x - self.x, spot.z - self.z];
    const metres = Math.hypot(dx, dz);
    if (metres > EARSHOT_M || metres < 1e-3) return null;
    const ahead = (dx * Math.sin(self.facing) + dz * Math.cos(self.facing)) / metres;
    return ahead < Math.cos(TALK_EYES.withinYaw) ? null : metres;
  }

  /** Whom a line he starts now is for: the one he is answering, or the nearest he can see. */
  private toldTo(id: string, self: Seen, state: Listener, now: number): string | null {
    const answers = now - state.heardAt < TALK_EYES.answerSeconds;
    if (answers && this.inFront(self, state.heard) !== null) return state.heard;
    let nearest: string | null = null;
    let least = Infinity;
    for (const one of this.spots.keys()) {
      const metres = one === id ? null : this.inFront(self, one);
      if (metres === null || metres >= least) continue;
      least = metres;
      nearest = one;
    }
    return nearest;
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
    if (speaker !== null) {
      state.heard = speaker;
      state.heardAt = now;
    }

    /* His own line: he says it to somebody, until it is said. */
    const own = talkers(now).includes(id) ? lineOf(id) : null;
    if (own === null) state.telling = null;
    else if (own.from !== state.tellingFrom || this.inFront(self, state.telling) === null) {
      /* A new line, or he can no longer see whom he said it to. */
      state.tellingFrom = own.from;
      state.telling = this.toldTo(id, self, state, now);
    }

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
    const talkingWith = state.telling ?? state.looking;
    const target = where(talkingWith ?? noticed ?? '');
    motion.lookAt =
      target === null
        ? null
        : talkingWith === null
          ? { x: target.x, y: LOOK_HEIGHT_M, z: target.z }
          : glancing(self, target, now + state.spread * TALK_EYES.glance.everySeconds);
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
