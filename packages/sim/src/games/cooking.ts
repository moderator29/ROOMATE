/**
 * The cooking game's rules, pure: a board, a pan and a plate.
 *
 * The pieces are the whole of it. A tap on the board makes one, its size is
 * how well the tap was timed, and that same piece goes in the pan, browns by
 * its size and where it sat, and lands on the plate as it came out.
 *
 * The first load goes in the pan while the next is still being cut, so there
 * are two things to look after and one thumb: food that passes the knife
 * while he stirs stays in one lump, and food in the pan while he cuts
 * catches. Whole ticks from a seed, plain arithmetic only.
 *
 * Nothing here reads or changes the larder: how well he cooks is for show.
 */

import {
  COOKING,
  COOK_CUTS,
  COOK_CUTS_SPARE,
  GAME_KIT,
  type BeatGrade,
  type CookFault,
  type FoodTag,
  type RecipeDef,
} from '@roomate/content';
import type { GameInput, GameRules } from './kit.js';
import { createRng, nextInt, nextRandom, type RngState } from '../core/rng.js';

/** One load on the board. */
export interface BoardLoad {
  /** What it is, by its id in the shop. Only ever for how it looks. */
  readonly itemId: string;
  /** How many perfect slices long it is. */
  readonly length: number;
}

export interface CookPiece {
  /** Which load it was cut from. */
  readonly load: number;
  /** 1 is a perfect slice. */
  readonly size: number;
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
  /** 0 raw, 1 golden, and on up to charcoal. */
  readonly done: number;
  /** Ticks since it went in. */
  readonly age: number;
  /** Ticks it has sat still. */
  readonly sat: number;
  /** Over the side, and on the floor. */
  readonly over: boolean;
}

export type CookEvent =
  | { readonly kind: 'cut'; readonly size: number; readonly run: number }
  /** The knife came down on wood. */
  | { readonly kind: 'board' }
  | { readonly kind: 'paw' }
  | { readonly kind: 'tip-in'; readonly load: number }
  | { readonly kind: 'over'; readonly piece: number }
  | { readonly kind: 'burnt'; readonly piece: number }
  | { readonly kind: 'gas'; readonly up: boolean }
  | { readonly kind: 'plated'; readonly smoke: boolean };

export interface CookState {
  readonly phase: 'cook' | 'plate';
  readonly tick: number;
  /** The tick it went on the plate, or -1 while it is still cooking. */
  readonly platedAt: number;
  readonly board: readonly BoardLoad[];
  /** The load at the knife; past the last one, the board is empty. */
  readonly load: number;
  /** Ticks since this load started towards the knife. */
  readonly loadTick: number;
  /** Where the last cut in this load was, in slices from its front. */
  readonly lastCut: number;
  /** The sizes cut from this load so far, waiting to go in. */
  readonly cut: readonly number[];
  readonly run: number;
  readonly bestRun: number;
  /** What is in the pan, or was. On a cold plate, what is on the plate. */
  readonly pieces: readonly CookPiece[];
  readonly spoon: { readonly x: number; readonly y: number };
  /** The tick a flatmate turns the gas up on. */
  readonly helpAt: number;
  /** Whether the recipe is cooked at all, or only cut up. */
  readonly heated: boolean;
  readonly rng: RngState;
  /** What happened on this tick. */
  readonly events: readonly CookEvent[];
}

/** What came out of the cupboards for it: `cookPlan`'s picks say this and more. */
export interface Bought {
  readonly itemId: string;
  readonly count: number;
}

/**
 * What goes on the board for a recipe, load by load. How many loads and how
 * long is the recipe's alone; what they are is what he bought, one of each
 * before any twice. With nothing worth a knife, the flat finds something.
 */
export function boardFor(def: RecipeDef, bought: readonly Bought[] = []): readonly BoardLoad[] {
  const { chop } = COOKING;
  const worth: readonly FoodTag[] = chop.tags;
  const tags = def.needs
    .flatMap((slot) => Array.from({ length: slot.count }, () => slot.tag))
    .filter((tag) => worth.includes(tag))
    .slice(0, chop.mostLoads);
  const only = tags[0];
  if (only !== undefined) while (tags.length < chop.leastLoads) tags.push(only);
  const share = Math.round(chop.slices / Math.max(1, tags.length));
  const length = Math.max(chop.leastSlices, Math.min(chop.mostSlices, share));
  const cuttable = bought.filter((one) => one.itemId in COOK_CUTS);
  const most = Math.max(0, ...cuttable.map((one) => one.count));
  const items = Array.from({ length: most }, (_, nth) =>
    cuttable.filter((one) => one.count > nth).map((one) => one.itemId),
  ).flat();
  return tags.map((tag, i) => ({
    itemId: items[i % Math.max(1, items.length)] ?? COOK_CUTS_SPARE[tag],
    length,
  }));
}

/** What goes in out of its tin or packet, never cut: each thing once. */
export function tippedIn(bought: readonly Bought[]): readonly string[] {
  const whole = bought.filter((one) => !(one.itemId in COOK_CUTS)).map((one) => one.itemId);
  return [...new Set(whole)];
}

export interface CookSetup {
  readonly board: readonly BoardLoad[];
  /** False for a plate made cold on the counter. */
  readonly heated: boolean;
}

export function createCooking(setup: CookSetup, seed: number): CookState {
  const { help } = COOKING.pan;
  const roll = nextInt(createRng(seed), help.spreadTicks);
  return {
    phase: 'cook',
    tick: 0,
    platedAt: -1,
    board: setup.board,
    load: 0,
    loadTick: 0,
    lastCut: 0,
    cut: [],
    run: 0,
    bestRun: 0,
    pieces: [],
    spoon: { x: 0, y: 0 },
    helpAt: help.fromTick + roll.value,
    heated: setup.heated,
    rng: roll.state,
    events: [],
  };
}

/** The number for this load, from a list that may be shorter than the board. */
function forLoad(list: readonly number[], load: number): number {
  return list[Math.min(load, list.length - 1)] ?? 1;
}

/** How much of the load has passed the knife, in slices. Below nothing, it is on its way. */
export function fedPast(state: Pick<CookState, 'load' | 'loadTick'>): number {
  const { leadTicks, beatTicks } = COOKING.chop;
  return (state.loadTick - forLoad(leadTicks, state.load)) / forLoad(beatTicks, state.load);
}

/** The board is clear: what was cut goes in the pan, each to its own place. */
function tipIn(state: CookState, sizes: readonly number[]): CookState {
  let rng = state.rng;
  const pieces = sizes.map((size): CookPiece => {
    let x = 0;
    let y = 0;
    /* A place in a round pan: draw in the square until one lands in the circle. */
    for (let i = 0; i < 12; i += 1) {
      const across = nextRandom(rng);
      const down = nextRandom(across.state);
      rng = down.state;
      x = (across.value * 2 - 1) * 72;
      y = (down.value * 2 - 1) * 72;
      if (x * x + y * y <= 72 * 72) break;
      x = 0;
      y = 0;
    }
    return {
      load: state.load,
      size,
      x,
      y,
      vx: 0,
      vy: 0,
      done: 0,
      age: 0,
      sat: 0,
      over: false,
    };
  });
  return {
    ...state,
    load: state.load + 1,
    loadTick: 0,
    lastCut: 0,
    cut: [],
    pieces: [...state.pieces, ...pieces],
    rng,
    events: [...state.events, { kind: 'tip-in', load: state.load }],
  };
}

function stepBoard(before: CookState, input: GameInput): CookState {
  const { chop } = COOKING;
  const on = before.board[before.load];
  if (on === undefined) return before;
  const events: CookEvent[] = [...before.events];
  const state = { ...before, loadTick: before.loadTick + 1 };
  let { run, bestRun, lastCut, cut } = state;
  const past = fedPast(state);
  let ended = past >= on.length;

  if (input.tap && !ended && past > -0.5) {
    const size = past - lastCut;
    if (past <= chop.tooSoon || size <= chop.tooSoon) {
      events.push({ kind: 'board' });
      run = 0;
    } else if (on.length - past < chop.pawShare) {
      /* His paw was holding that bit. He lets go of it, and it is not seen again. */
      events.push({ kind: 'paw' });
      run = 0;
      if (past - lastCut > 1) cut = [...cut, size];
      lastCut = on.length;
      ended = true;
    } else {
      run = Math.abs(size - 1) <= chop.even ? run + 1 : 0;
      bestRun = Math.max(bestRun, run);
      cut = [...cut, size];
      lastCut = past;
      events.push({ kind: 'cut', size, run });
    }
  }
  const next: CookState = { ...state, run, bestRun, lastCut, cut, events };
  if (!ended) return next;
  /* What is left goes in as it is, up to and including the whole thing. */
  const left = on.length - lastCut;
  return tipIn(next, left > 0 ? [...cut, left] : cut);
}

export function gasUp(state: Pick<CookState, 'tick' | 'helpAt'>): boolean {
  return state.tick >= state.helpAt && state.tick < state.helpAt + COOKING.pan.help.lastsTicks;
}

/** How hot the pan is here for something stuck there: 0 to 1, and more with the gas up. */
export function panHeat(state: Pick<CookState, 'tick' | 'helpAt'>, x: number, y: number): number {
  const { hot, coolest, coolFrom, help } = COOKING.pan;
  const dx = x - hot.x;
  const dy = y - hot.y;
  const near = 1 - Math.min(1, Math.sqrt(dx * dx + dy * dy) / coolFrom);
  return (coolest + (1 - coolest) * near * near) * (gasUp(state) ? help.heat : 1);
}

/** Radius of a piece in the pan: a lump is bigger, but not as much bigger as it is heavier. */
export function pieceRadius(size: number): number {
  return COOKING.pan.pieceRadius * Math.max(0.55, Math.min(1.9, 0.45 + 0.55 * size));
}

type Loose = { -readonly [K in keyof CookPiece]: CookPiece[K] };

/** Pieces do not sit inside each other: each pair is eased apart. */
function shoulder(pieces: readonly Loose[]): void {
  for (let i = 0; i < pieces.length; i += 1) {
    const a = pieces[i];
    if (a === undefined || a.over) continue;
    for (let j = i + 1; j < pieces.length; j += 1) {
      const b = pieces[j];
      if (b === undefined || b.over) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const room = (pieceRadius(a.size) + pieceRadius(b.size)) * 0.82;
      const apart = Math.sqrt(dx * dx + dy * dy);
      if (apart >= room || apart === 0) continue;
      const push = ((room - apart) / apart) * 0.12;
      a.x -= dx * push;
      a.y -= dy * push;
      b.x += dx * push;
      b.y += dy * push;
    }
  }
}

/** The spoon, chasing the thumb round the pan. */
function spoonTo(from: CookState['spoon'], input: GameInput): CookState['spoon'] {
  const { pan } = COOKING;
  const { handSteps } = GAME_KIT;
  let x = (Math.max(-handSteps, Math.min(handSteps, input.x)) / handSteps) * pan.spoonReach;
  let y = (Math.max(-handSteps, Math.min(handSteps, input.y)) / handSteps) * pan.spoonReach;
  const out = Math.sqrt(x * x + y * y);
  if (out > pan.spoonReach) {
    x *= pan.spoonReach / out;
    y *= pan.spoonReach / out;
  }
  const dx = x - from.x;
  const dy = y - from.y;
  const far = Math.sqrt(dx * dx + dy * dy);
  const step = far > pan.spoonSpeed ? pan.spoonSpeed / far : 1;
  return { x: from.x + dx * step, y: from.y + dy * step };
}

function stepPan(before: CookState, input: GameInput): CookState {
  const { pan, done } = COOKING;
  const events: CookEvent[] = [...before.events];
  const gas = gasUp(before);
  const spoon = spoonTo(before.spoon, input);
  const svx = spoon.x - before.spoon.x;
  const svy = spoon.y - before.spoon.y;
  const turned = pan.turnedHeat * (gas ? pan.help.heat : 1);
  const pieces: Loose[] = before.pieces.map((piece) => ({ ...piece, age: piece.age + 1 }));

  pieces.forEach((piece, index) => {
    if (piece.over || piece.age <= pan.tipInTicks) return;
    const dx = piece.x - spoon.x;
    const dy = piece.y - spoon.y;
    const reach = pan.spoonRadius + pieceRadius(piece.size);
    const near = Math.sqrt(dx * dx + dy * dy);
    if (near < reach) {
      /* The nearer the spoon, the more of its speed; a lump takes more moving. */
      const share = Math.min(1, (pan.grab * (1 - near / reach) * 2) / (0.6 + 0.4 * piece.size));
      piece.vx += (svx - piece.vx) * share;
      piece.vy += (svy - piece.vy) * share;
    }
    piece.x += piece.vx;
    piece.y += piece.vy;
    const speed = Math.sqrt(piece.vx * piece.vx + piece.vy * piece.vy);
    const edge = 100 - pieceRadius(piece.size) * 0.7;
    const out = Math.sqrt(piece.x * piece.x + piece.y * piece.y);
    if (out > edge) {
      const outward = (piece.vx * piece.x + piece.vy * piece.y) / out;
      if (outward > pan.overSpeed) {
        piece.over = true;
        events.push({ kind: 'over', piece: index });
        return;
      }
      piece.x *= edge / out;
      piece.y *= edge / out;
      if (outward > 0) {
        piece.vx -= (outward * 1.2 * piece.x) / edge;
        piece.vy -= (outward * 1.2 * piece.y) / edge;
      }
    }
    piece.vx *= pan.slide;
    piece.vy *= pan.slide;
    piece.sat = speed < pan.stillSpeed ? piece.sat + 1 : 0;
    const caught = Math.min(1, piece.sat / pan.catchTicks);
    const heat = turned + (panHeat(before, piece.x, piece.y) - turned) * caught;
    const was = piece.done;
    piece.done += (pan.brown * forLoad(pan.quick, piece.load) * heat) / (0.35 + 0.65 * piece.size);
    if (was < done.burnt && piece.done >= done.burnt) events.push({ kind: 'burnt', piece: index });
  });
  shoulder(pieces);
  return { ...before, spoon, pieces, events };
}

/** How brown the pan is altogether, by weight. Everything on the floor is nothing in the pan. */
export function browned(pieces: readonly CookPiece[]): number {
  let weight = 0;
  let sum = 0;
  for (const piece of pieces) {
    if (piece.over) continue;
    weight += piece.size;
    sum += piece.size * piece.done;
  }
  return weight === 0 ? COOKING.done.smoke : sum / weight;
}

/** Whether the board is empty and the last of it has had a moment in the pan. */
export function canPlate(state: CookState): boolean {
  const last = state.pieces[state.pieces.length - 1];
  return (
    state.phase === 'cook' &&
    state.load >= state.board.length &&
    (last === undefined || last.age >= COOKING.pan.plateAfterTicks)
  );
}

/** One tick: the knife reads the tap, the spoon reads the thumb. */
export function stepCooking(before: CookState, input: GameInput): CookState {
  if (before.phase === 'plate') return { ...before, tick: before.tick + 1, events: [] };
  let state: CookState = { ...before, tick: before.tick + 1, events: [] };
  if (state.heated && gasUp(state) !== gasUp(before)) {
    state = { ...state, events: [{ kind: 'gas', up: gasUp(state) }] };
  }
  state = stepBoard(state, input);
  const empty = state.load >= state.board.length;
  if (!state.heated) {
    return empty
      ? {
          ...state,
          phase: 'plate',
          platedAt: state.tick,
          events: [...state.events, { kind: 'plated', smoke: false }],
        }
      : state;
  }
  state = stepPan(state, input);
  const asked = input.act && canPlate(state);
  const last = state.pieces[state.pieces.length - 1];
  const smoke =
    empty &&
    ((last?.age ?? 0) >= COOKING.pan.mostTicks || browned(state.pieces) >= COOKING.done.smoke);
  if (!asked && !smoke) return state;
  return {
    ...state,
    phase: 'plate',
    platedAt: state.tick,
    events: [...state.events, { kind: 'plated', smoke: !asked }],
  };
}

/** A recipe as the games kit runs one. It is over once the plate has had its moment. */
export function cookingRules(setup: CookSetup): GameRules<CookState, CookEvent> {
  const { chop, pan } = COOKING;
  const board = setup.board.reduce(
    (sum, on, i) => sum + forLoad(chop.leadTicks, i) + on.length * forLoad(chop.beatTicks, i),
    0,
  );
  return {
    create: (seed) => createCooking(setup, seed),
    step: stepCooking,
    events: (state) => state.events,
    done: (state) => state.phase === 'plate' && state.tick - state.platedAt >= COOKING.plateTicks,
    mostTicks: Math.ceil(board) + pan.mostTicks + COOKING.plateTicks + 1,
  };
}

export interface CookedPlate {
  readonly golden: number;
  readonly pale: number;
  readonly burnt: number;
  /** On the floor. */
  readonly over: number;
  readonly bestRun: number;
  readonly grade: BeatGrade;
  /** What went most wrong, for the flatmate to bring up; null when it is a good plate. */
  readonly fault: CookFault | null;
}

/** What is on the plate: by weight for the grade, by count for the eye. */
export function cookedPlate(state: Pick<CookState, 'pieces' | 'heated' | 'bestRun'>): CookedPlate {
  const { done, grades, notices, chop } = COOKING;
  const count = { golden: 0, pale: 0, burnt: 0, over: 0 };
  const lost: Record<CookFault, number> = { burnt: 0, raw: 0, floor: 0, lumps: 0 };
  let good = 0;
  let all = 0;
  for (const { size, done: brown, over } of state.pieces) {
    all += size;
    if (over) {
      count.over += 1;
      lost.floor += size;
    } else if (state.heated && brown >= done.burnt) {
      count.burnt += 1;
      lost.burnt += size;
    } else if (state.heated ? brown >= done.golden : size <= chop.lump) {
      count.golden += 1;
      good += size;
    } else {
      count.pale += 1;
      /* A raw lump is the knife's fault, not the pan's. */
      lost[size > chop.lump ? 'lumps' : 'raw'] += size;
    }
  }
  const share = all === 0 ? 0 : good / all;
  const grade: BeatGrade = share >= grades.good ? 'good' : share >= grades.fine ? 'fine' : 'poor';
  let fault: CookFault | null = null;
  let most = 0;
  if (grade !== 'good') {
    for (const one of ['floor', 'burnt', 'lumps', 'raw'] as const) {
      const seen = lost[one] * notices[one];
      if (seen > most) {
        most = seen;
        fault = one;
      }
    }
  }
  return { ...count, bestRun: state.bestRun, grade, fault };
}
