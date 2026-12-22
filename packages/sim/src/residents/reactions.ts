/**
 * What residents do about the player: look up, say hello once, remember it,
 * step out of the way, and object to being run into or walked over.
 *
 * One small machine per person, stepped with the frame. It reads where
 * people are and how the player is moving; it never moves anybody's day.
 * One hello at a time in the street (`hushS`), because five raccoons
 * waving together is a crowd again.
 *
 * Pure: seconds come in with the step, lines are picked by a seeded roll on
 * the person and how often they have been spoken to.
 */

import {
  RESIDENT_HEEDLESS,
  RESIDENT_MUTTER,
  RESIDENT_MUTTER_EVERY,
  RESIDENT_REACT as R,
  type ResidentDef,
  type ResidentDoing,
  type ResidentGesture,
} from '@roomate/content';
import { createRng, nextRandom, seedFromString } from '../core/rng.js';

/** What one resident remembers of the player. Kept between visits by the client. */
export interface Remembered {
  /** Separate hellos. */
  readonly hellos: number;
  /** Absolute sim minute of the last one. */
  readonly lastHello: number;
  readonly bumps: number;
  readonly lastBump: number;
}

export type ResidentMemory = Readonly<Record<string, Remembered>>;

/** The player as the street sees them; null while they are in something. */
export interface PlayerOnFoot {
  readonly x: number;
  readonly z: number;
  /** Metres a second. */
  readonly speed: number;
  /** The way they are going, radians, 0 is +Z. */
  readonly heading: number;
}

export interface ReactingPerson {
  readonly def: ResidentDef;
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  readonly doing: ResidentDoing | 'walk';
  readonly seated: boolean;
}

interface Doing {
  readonly gesture: ResidentGesture;
  /** Seconds into it. */
  readonly t: number;
  readonly lasts: number;
  readonly line: string | null;
  /** What they look at: the player, or a spot. */
  readonly at: { readonly x: number; readonly z: number } | 'player';
  /** A gesture that follows this one at once. */
  readonly then: 'object' | 'sigh' | null;
}

interface PersonState {
  readonly doing: Doing | null;
  /** Seconds the player has been in sight. */
  readonly seen: number;
  /** Seconds until they will object again, or look up again. */
  readonly rest: number;
  readonly aside: { readonly x: number; readonly z: number };
  /** How much of a sweeper's pile is a pile, 0 to 1. */
  readonly pile: number;
}

export interface ReactionState {
  readonly people: Readonly<Record<string, PersonState>>;
  readonly memory: ResidentMemory;
  /** Seconds before anybody else may say hello. */
  readonly hush: number;
  readonly elapsed: number;
}

/** What to draw over a resident this frame. */
export interface Reaction {
  readonly gesture: ResidentGesture | null;
  readonly gestureS: number;
  /** How long this gesture lasts, so a drawing can ease out of it. */
  readonly gestureLasts: number;
  readonly lookAt: { readonly x: number; readonly z: number } | null;
  readonly say: string | null;
  /** Changes with every new thing said. */
  readonly sayKey: string;
  readonly aside: { readonly x: number; readonly z: number };
  readonly pile: number;
}

const CALM: PersonState = { doing: null, seen: 0, rest: 0, aside: { x: 0, z: 0 }, pile: 1 };
const STRANGER: Remembered = { hellos: 0, lastHello: -1e9, bumps: 0, lastBump: -1e9 };

export function createReactions(memory: ResidentMemory = {}): ReactionState {
  return { people: {}, memory, hush: 0, elapsed: 0 };
}

function pickLine(lines: readonly string[], key: string): string | null {
  const roll = nextRandom(createRng(seedFromString(key))).value;
  return lines[Math.floor(roll * lines.length)] ?? null;
}

function turnTo(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

/** Whether they hold something against the player still. */
export function holdsGrudge(remembered: Remembered | undefined, minute: number): boolean {
  if (remembered === undefined || remembered.bumps === 0) return false;
  /* A clock behind the grudge is a new game: nobody starts one with a grudge. */
  const since = minute - remembered.lastBump;
  return since >= 0 && since < R.grudgeDays * 1440;
}

function helloLine(def: ResidentDef, known: Remembered, minute: number): string | null {
  const { lines } = def;
  const from = holdsGrudge(known, minute)
    ? lines.wary
    : known.hellos >= R.knownAfter
      ? lines.known
      : lines.hello;
  return pickLine(from, `${def.id}:hello:${String(known.hellos)}`);
}

/** The step sideways out of the way of somebody coming straight at them. */
function asideWanted(
  person: ReactingPerson,
  player: PlayerOnFoot | null,
): { x: number; z: number } {
  const still = { x: 0, z: 0 };
  /* Seated people stay seated, walkers already go round, and a sweeper holds the step. */
  if (player === null || person.seated || person.doing === 'walk' || person.doing === 'sweep')
    return still;
  const { lookAheadS, lineM, stepM, fromMps } = R.aside;
  if (player.speed < fromMps) return still;
  const fx = Math.sin(player.heading);
  const fz = Math.cos(player.heading);
  const dx = person.x - player.x;
  const dz = person.z - player.z;
  const ahead = dx * fx + dz * fz;
  const across = dx * fz - dz * fx;
  if (ahead < 0 || ahead > player.speed * lookAheadS + lineM || Math.abs(across) > lineM)
    return still;
  const side = across >= 0 ? 1 : -1;
  return { x: fz * side * stepM, z: -fx * side * stepM };
}

/** Where a sweeper's pile is: at the end of the broom, whichever way they are turned just now. */
export function pilePoint(sweeper: Pick<ReactingPerson, 'x' | 'z' | 'facing'>): {
  x: number;
  z: number;
} {
  return {
    x: sweeper.x + Math.sin(sweeper.facing) * R.pileAheadM,
    z: sweeper.z + Math.cos(sweeper.facing) * R.pileAheadM,
  };
}

/** Telling you off; a sweeper then has the pile to look at, and to start again. */
function objecting(person: ReactingPerson, line: string | null): Doing {
  return {
    gesture: 'object',
    t: 0,
    lasts: R.objectS,
    line,
    at: 'player',
    then: person.doing === 'sweep' ? 'sigh' : null,
  };
}

function sighing(person: ReactingPerson): Doing {
  return { gesture: 'sigh', t: 0, lasts: R.sighS, line: null, at: pilePoint(person), then: null };
}

/** What they say to nobody, in its turn. */
function mutter(person: ReactingPerson, elapsed: number): { say: string | null; key: string } {
  const quiet = { say: null, key: '' };
  if (person.doing === 'walk') return quiet;
  const lines = RESIDENT_MUTTER[person.doing];
  if (lines === undefined) return quiet;
  const { stretchS, showS } = RESIDENT_MUTTER_EVERY;
  const shifted =
    elapsed + nextRandom(createRng(seedFromString(`${person.def.id}:mutter`))).value * stretchS;
  const turn = Math.floor(shifted / stretchS);
  if (shifted - turn * stretchS > showS) return quiet;
  return {
    say: lines[turn % lines.length] ?? null,
    key: `${person.def.id}:mutter:${String(turn)}`,
  };
}

export function stepReactions(
  state: ReactionState,
  input: {
    readonly dt: number;
    /** Absolute sim minute, for what is remembered. */
    readonly minute: number;
    readonly player: PlayerOnFoot | null;
    readonly people: readonly ReactingPerson[];
  },
): { state: ReactionState; reactions: ReadonlyMap<string, Reaction> } {
  const { dt, minute, player } = input;
  const elapsed = state.elapsed + dt;
  let hush = Math.max(0, state.hush - dt);
  /* The same object until somebody has something new to remember, so a save can watch for it. */
  let memory = state.memory;
  const remember = (id: string, what: Remembered): void => {
    memory = { ...memory, [id]: what };
  };
  const next: Record<string, PersonState> = {};
  let fuss: { x: number; z: number; by: string } | null = null;

  /* Nearest first: whoever is closest is the one who speaks. */
  const distance = (p: ReactingPerson): number =>
    player === null ? Infinity : Math.hypot(p.x - player.x, p.z - player.z);
  const people = [...input.people].sort(
    (a, b) => distance(a) - distance(b) || (a.def.id < b.def.id ? -1 : 1),
  );

  for (const person of people) {
    const { def } = person;
    const was = state.people[def.id] ?? CALM;
    const d = distance(person);
    const known = memory[def.id] ?? STRANGER;
    let rest = Math.max(0, was.rest - dt);
    let doing: Doing | null = was.doing === null ? null : { ...was.doing, t: was.doing.t + dt };
    if (doing !== null && doing.t >= doing.lasts) {
      doing =
        doing.then === 'object'
          ? objecting(person, doing.line)
          : doing.then === 'sigh'
            ? sighing(person)
            : null;
    }

    const upset =
      doing?.gesture === 'startle' || doing?.gesture === 'object' || doing?.gesture === 'sigh';
    const speed = player?.speed ?? 0;
    const heap = pilePoint(person);
    const through =
      person.doing === 'sweep' &&
      player !== null &&
      speed > R.overWorkMps &&
      Math.hypot(player.x - heap.x, player.z - heap.z) < R.overWorkM;
    if (!upset && rest === 0) {
      const bumped = d < R.bumpM && speed > R.bumpMps;
      if (bumped || through) {
        const line = pickLine(def.lines.object, `${def.id}:object:${String(known.bumps)}`);
        doing = bumped
          ? { gesture: 'startle', t: 0, lasts: R.startleS, line, at: 'player', then: 'object' }
          : objecting(person, line);
        remember(def.id, { ...known, bumps: known.bumps + 1, lastBump: minute });
        rest = R.objectRestS;
        fuss = { x: person.x, z: person.z, by: def.id };
      }
    }

    const toPlayer = player === null ? 0 : Math.atan2(player.x - person.x, player.z - person.z);
    const inSight =
      d < R.noticeM &&
      person.doing !== 'walk' &&
      !RESIDENT_HEEDLESS.has(person.doing) &&
      Math.abs(turnTo(person.facing, toPlayer)) < R.noticeHalfAngle;
    let seen = inSight ? was.seen + dt : 0;
    const sinceHello = minute - known.lastHello;
    const due = sinceHello < 0 || sinceHello >= R.greetEveryMinutes;
    if (inSight && doing === null && rest === 0 && due) {
      const ready = seen >= R.beatS[def.personality] && d < R.greetM && hush === 0;
      if (ready) {
        doing = {
          /* Somebody with a grudge says so, and keeps their paw down. */
          gesture: holdsGrudge(known, minute) ? 'notice' : 'wave',
          t: 0,
          lasts: R.waveS,
          line: helloLine(def, known, minute),
          at: 'player',
          then: null,
        };
        remember(def.id, { ...known, hellos: known.hellos + 1, lastHello: minute });
        hush = R.hushS;
      } else {
        doing = { gesture: 'notice', t: 0, lasts: dt, line: null, at: 'player', then: null };
        seen = Math.max(seen, dt);
      }
    }

    /* Swept up again only once they are back at it. */
    const pile = through
      ? Math.max(R.pileLeft, was.pile - R.pileGoesPerS * dt)
      : doing === null
        ? Math.min(1, was.pile + dt / R.resweepS)
        : was.pile;

    const want = asideWanted(person, player);
    const k = 1 - Math.exp(-R.aside.easePerS * dt);
    next[def.id] = {
      doing,
      seen,
      rest,
      aside: {
        x: was.aside.x + (want.x - was.aside.x) * k,
        z: was.aside.z + (want.z - was.aside.z) * k,
      },
      pile,
    };
  }

  /* A fuss turns heads: the near ones first, and nobody who is having one of their own. */
  if (fuss !== null) {
    for (const person of people) {
      const { id } = person.def;
      const now = next[id];
      if (now === undefined || id === fuss.by || person.doing === 'walk') continue;
      if (
        RESIDENT_HEEDLESS.has(person.doing) ||
        now.doing?.gesture === 'object' ||
        now.doing?.gesture === 'sigh'
      )
        continue;
      const d = Math.hypot(person.x - fuss.x, person.z - fuss.z);
      if (d > R.witnessM) continue;
      next[id] = {
        ...now,
        doing: {
          gesture: 'witness',
          t: -d * R.witnessDelayPerM,
          lasts: R.witnessS,
          line: null,
          at: { x: fuss.x, z: fuss.z },
          then: null,
        },
      };
    }
  }

  const reactions = new Map<string, Reaction>();
  for (const person of people) {
    const now = next[person.def.id];
    if (now === undefined) continue;
    const { doing } = now;
    const live = doing !== null && doing.t >= 0 ? doing : null;
    const said =
      live !== null && live.line !== null
        ? { say: live.line, key: `${person.def.id}:${live.line}` }
        : live === null
          ? mutter(person, elapsed)
          : { say: null, key: '' };
    reactions.set(person.def.id, {
      gesture: live?.gesture ?? null,
      gestureS: live?.t ?? 0,
      gestureLasts: live?.lasts ?? 0,
      lookAt:
        live === null || player === null
          ? null
          : live.at === 'player'
            ? { x: player.x, z: player.z }
            : live.at,
      say: said.say,
      sayKey: said.key,
      aside: now.aside,
      pile: now.pile,
    });
  }
  return { state: { people: next, memory, hush, elapsed }, reactions };
}
