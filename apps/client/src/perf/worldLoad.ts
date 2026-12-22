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
}));

/* What the last progress said, to tell a new count from the same one again. */
let counted = '';

/** A new world is on its way: the bar starts again. */
export function beginWorld(stage: 'code' | 'files'): void {
  counted = '';
  useWorldLoad.setState((now) => ({
    stage,
    fraction: stage === 'code' ? 0 : SHARE.code,
    news: now.news + 1,
    failed: false,
  }));
}

/** How much of a stage is done. `total` 0 means nothing was asked for yet. */
export function worldProgress(stage: 'files' | 'shaders', done: number, total: number): void {
  const now = useWorldLoad.getState();
  if (now.stage === 'ready') return;
  const part = total === 0 ? 0 : Math.min(1, done / total);
  const reached =
    stage === 'files' ? SHARE.code + SHARE.files * part : 1 - SHARE.shaders * (1 - part);
  const count = `${stage} ${String(done)}`;
  if (count === counted) return;
  counted = count;
  useWorldLoad.setState({
    stage,
    fraction: Math.max(now.fraction, reached),
    news: now.news + 1,
  });
}

/** One of its files will not come. The rest still may, and may be enough. */
export function worldFailed(): void {
  if (worldPending()) useWorldLoad.setState({ failed: true });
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
  const { stage, curtainUp, veilUp } = useWorldLoad.getState();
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

/*
 * Places whose own code or shell is still on its way. A place fetched when it
 * is walked to is no file to three.js's loading manager, so the wait for
 * files saw a quiet moment and opened the door on a mall not yet there, and
 * its people came in seconds after him (22 December).
 */
let coming = 0;

/** A place is on its way from now until the returned call, which may be made twice. */
export function placeComing(): () => void {
  coming += 1;
  let here = false;
  return () => {
    if (here) return;
    here = true;
    coming -= 1;
  };
}

/** Whether the place itself is still to come: nothing else of it can be waited for yet. */
export function placeOnItsWay(): boolean {
  return coming > 0;
}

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

export function setWarming(on: boolean): void {
  warming = on;
  if (on) return;
  const due = [...waiting];
  waiting.clear();
  for (const take of due) take();
}
