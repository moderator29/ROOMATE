/**
 * How far along the world is, for the card that hides it until it is ready.
 *
 * Three real things are counted, in the order they happen: the code (here
 * or not), the files the scene asked for (loaded over asked), and the
 * shaders the phone has to build for it (built over needed). Nothing is
 * guessed and nothing is timed. The bar only moves forward: when a scene
 * asks for more files half way through, it waits rather than going back.
 *
 * No three.js here: the loading card reads this before the 3D has arrived.
 */

import { create } from 'zustand';

export type WorldStage = 'code' | 'files' | 'shaders' | 'ready';

export interface WorldLoad {
  readonly stage: WorldStage;
  /** 0 to 1, only ever forward until the next `begin`. */
  readonly fraction: number;
  /** The flat's curtain (`hud/Curtain.tsx`) is over the room: true until it has fully lifted. */
  readonly curtainUp: boolean;
  /** The loading card (`app/GameReveal.tsx`) is over the world: true until it has fully lifted, not only until the world is ready. */
  readonly veilUp: boolean;
  /** Goes up each time anything at all arrives, even when the bar cannot move for it. */
  readonly news: number;
  /** A file asked for since `begin` will not come. */
  readonly failed: boolean;
  /** The place's own code will not come: there is nothing left to wait for. */
  readonly lost: boolean;
}

/** What share of the bar each stage fills, in order. */
const SHARE = { code: 0.2, files: 0.55, shaders: 0.25 } as const;

export const useWorldLoad = create<WorldLoad>(() => ({
  stage: 'code',
  fraction: 0,
  curtainUp: false,
  veilUp: false,
  news: 0,
  failed: false,
  lost: false,
}));

/** The things that can move while a world is got ready, each with its own count. */
type Moving = 'files' | 'shaders' | 'textures' | 'first use';

/* The most of each so far, to tell something new from the same count said again. */
const most = new Map<Moving, number>();

/** A new world is on its way: the bar starts again. */
export function beginWorld(stage: 'code' | 'files'): void {
  most.clear();
  useWorldLoad.setState((now) => ({
    stage,
    fraction: stage === 'code' ? 0 : SHARE.code,
    news: now.news + 1,
    failed: false,
    lost: false,
  }));
}

/**
 * So many of these are done. More than before is news: a wait in which files,
 * shaders, textures or first draws still move is slow, never stuck.
 */
export function worldMoved(what: Moving, done: number): void {
  if (!worldPending() || done <= (most.get(what) ?? -1)) return;
  most.set(what, done);
  useWorldLoad.setState((now) => ({ news: now.news + 1 }));
}

/** How much of a stage is done. `total` 0 means nothing was asked for yet. */
export function worldProgress(stage: 'files' | 'shaders', done: number, total: number): void {
  const now = useWorldLoad.getState();
  if (now.stage === 'ready') return;
  const part = total === 0 ? 0 : Math.min(1, done / total);
  const reached =
    stage === 'files' ? SHARE.code + SHARE.files * part : 1 - SHARE.shaders * (1 - part);
  if (done <= (most.get(stage) ?? -1)) return;
  useWorldLoad.setState({ stage, fraction: Math.max(now.fraction, reached) });
  worldMoved(stage, done);
}

/** One of its files will not come. The rest still may, and may be enough. */
export function worldFailed(): void {
  if (worldPending()) useWorldLoad.setState({ failed: true });
}

/** The place itself will not come, however long anybody waits. */
export function worldLost(): void {
  if (worldPending()) useWorldLoad.setState({ lost: true });
}

export function worldReady(): void {
  useWorldLoad.setState({ stage: 'ready', fraction: 1 });
}

/**
 * Whether the player can see the room: no loading card, no curtain, and a
 * world behind them. The one answer to "may anything be shown or asked yet,
 * and does his time count": the tour, the flat's scenes and the camera's
 * first look all wait for it.
 */
export function roomInSight(): boolean {
  return seen(useWorldLoad.getState());
}

/** Whether a card or a curtain is over the world, ready or not. */
export function worldCovered(): boolean {
  const { curtainUp, veilUp } = useWorldLoad.getState();
  return curtainUp || veilUp;
}

/** The same answer for a component, which is drawn again when it changes. */
export function useRoomInSight(): boolean {
  return useWorldLoad(seen);
}

function seen({ stage, curtainUp, veilUp }: WorldLoad): boolean {
  return stage === 'ready' && !curtainUp && !veilUp;
}

/** Whether a world is still being got ready. */
export function worldPending(): boolean {
  return useWorldLoad.getState().stage !== 'ready';
}

/*
 * Whether the scene is being held undrawn. Plain, not store state: the post
 * stack reads it every frame, and it owns the frame whatever holds it.
 */
let held = false;

export function holdDrawing(on: boolean): void {
  held = on;
}

export function drawingHeld(): boolean {
  return held;
}

/** Counts things still on their way: `began` returns what says one is here, which may be said twice. */
function onTheWay(): { readonly began: () => () => void; readonly any: () => boolean } {
  let left = 0;
  return {
    began: () => {
      left += 1;
      let here = false;
      return () => {
        if (here) return;
        here = true;
        left -= 1;
      };
    },
    any: () => left > 0,
  };
}

/*
 * Places whose own code or shell is still on its way. A place fetched when it
 * is walked to is no file to three.js's loading manager, so the wait for
 * files saw a quiet moment and opened the door on a mall not yet there, and
 * its people came in seconds after him (22 December).
 */
const places = onTheWay();

/**
 * THE PLACE ITSELF is on its way until the returned call. Its door stays shut
 * however long that is, and offers another try when nothing moves. For what
 * he could not stand in the place without: its floor and its walls.
 */
export const placeComing = places.began;

/** Whether the place itself is still to come: nothing else of it can be waited for yet. */
export const placeOnItsWay = places.any;

const fillings = onTheWay();

/**
 * Something that FILLS the place is on its way until the returned call:
 * shelves, people, plants. It is waited for as a late file is, a few seconds,
 * then the door opens without it and it appears when it comes.
 */
export const fillingComing = fillings.began;

/** Whether anything that fills the place is still to come. */
export const fillingOnItsWay = fillings.any;

/*
 * Pictures a scene takes of itself, a mirror for its glass, draw everything
 * in it at once. Behind the card they wait until each shader has been drawn
 * with, or they undo the point of using them a few at a time.
 */
let warming = false;
const waiting = new Set<() => void>();

/** Runs `take` now, or once the world being got ready can bear it. Returns what calls it off. */
export function whenWarm(take: () => void): () => void {
  if (!warming) {
    take();
    return () => undefined;
  }
  waiting.add(take);
  return () => {
    waiting.delete(take);
  };
}

/** Whether a canvas is getting its world ready behind the door right now. Never true where there is no door. */
export function gettingReady(): boolean {
  return warming;
}

export function setWarming(on: boolean): void {
  warming = on;
  if (on) return;
  const due = [...waiting];
  waiting.clear();
  for (const take of due) take();
}
