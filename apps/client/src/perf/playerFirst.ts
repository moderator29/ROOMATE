/**
 * The player's own raccoon loads before the crowd.
 *
 * The street's crowd asks for all its models in one batch the moment it
 * mounts. Over HTTP/1.1 a browser opens six connections to a host, so on a
 * slow device the player's model queued behind thirteen crowd files and he
 * stood as a capsule for twenty seconds (15 December, `?at=corner-shop`).
 * The crowd now waits while a player rig is mounted and loading, until its
 * model has resolved or `PLAYER_FIRST_WAIT_MS` has run out. A scene with no
 * player (a harness, a gallery) waits for nothing.
 */

import { useEffect, useState, useSyncExternalStore } from 'react';
import { FIRST_PLAYABLE_MARK } from '@roomate/content';

export const PLAYER_FIRST_WAIT_MS = 6000;

let ready = false;
let pending = 0;
/** Whether a player rig has ever mounted. */
let registered = false;
/** Whether the first-playable moment has passed: the player's model drawn and presented. */
let playable = false;
/** Worlds being got ready behind their card (`WorldWarmUp.tsx`): nobody can play in one yet. */
let warming = 0;
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

/** A player rig has mounted and is loading its model. Returns the unmount. */
export function registerPlayerRig(): () => void {
  pending += 1;
  registered = true;
  notify();
  return () => {
    pending -= 1;
    notify();
  };
}

/** Whether the crowd may load now: the player is in, or no player is loading. */
export function crowdMayLoad(): boolean {
  return ready || pending === 0;
}

/**
 * Whether the game's player is in: their model has been drawn (the
 * first-playable mark), or their rig mounted and then went away without a
 * model (a load that failed). Unlike `crowdMayLoad`, a
 * rig that has not mounted yet does not count as "no player": in the game a
 * player is always coming, and on a loaded device their rig's own code can
 * take longer to arrive than the dressing waits.
 */
export function gamePlayerIn(): boolean {
  return playable || (registered && pending === 0 && !ready);
}

/** Called by the player's rig once its model has loaded. Stays true: the file is cached. */
export function markPlayerModelReady(): void {
  if (ready) return;
  ready = true;
  notify();
  if (warming === 0) markFirstPlayable();
}

/**
 * Holds the first-playable moment back while a world is still being got
 * ready behind its loading card: a model that has arrived is not a game
 * somebody can play. Returns the release, which may be called twice.
 */
export function holdPlayable(): () => void {
  let holding = true;
  warming += 1;
  return () => {
    if (!holding) return;
    holding = false;
    warming -= 1;
    if (warming === 0 && ready && !playable) markFirstPlayable();
  };
}

/**
 * Marks the end of the first load (`FIRST_PLAYABLE_MARK`) two frames after
 * the player's model is in and the world is on screen: the first frame draws it, the second has been
 * presented. `perf:first-load` counts what was asked for up to this mark.
 */
function markFirstPlayable(): void {
  const done = (): void => {
    playable = true;
    notify();
  };
  if (typeof requestAnimationFrame !== 'function' || typeof performance.mark !== 'function') {
    done();
    return;
  }
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      /*
       * His model was in already, from choosing him, and his world was only
       * then going behind its card: the mark went up 40 s early, and the
       * dressing came down on top of the loading. The world's release asks again.
       */
      if (warming > 0) return;
      if (performance.getEntriesByName(FIRST_PLAYABLE_MARK).length === 0)
        performance.mark(FIRST_PLAYABLE_MARK);
      done();
    }),
  );
}

/** A player rig is mounted and its model has not arrived yet. */
export function playerLoading(): boolean {
  return pending > 0 && !ready;
}

export function playerModelReady(): boolean {
  return ready;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * True once the crowd may load. Decided after the first commit, so a player
 * rig mounted in the same render has registered by then.
 */
export function usePlayerFirst(waitMs: number = PLAYER_FIRST_WAIT_MS): boolean {
  const free = useSyncExternalStore(subscribe, crowdMayLoad, crowdMayLoad);
  const [committed, setCommitted] = useState(false);
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    setCommitted(true);
    const timer = window.setTimeout(() => setWaited(true), waitMs);
    return () => window.clearTimeout(timer);
  }, [waitMs]);
  return (committed && free) || waited;
}

/**
 * True once the player is in: their model has loaded, or no player rig is
 * loading (a harness, or a rig that failed and unmounted). With
 * `expectPlayer` (the game), a rig that has not mounted yet is waited for
 * too: the 16 December first-load run asked for the dressing 6 s after the
 * flat mounted, before the player's rig had even registered, and counted
 * 9.31 MB as first load. Unlike
 * `usePlayerFirst` there is no timer, so what the game holds back until the
 * player can play (`perf/arriveLate.ts`) is always asked for after the
 * first-playable mark, however slow the device. The first load is then the
 * same set of files on every machine.
 */
export function usePlayerIn(expectPlayer = false): boolean {
  const check = expectPlayer ? gamePlayerIn : crowdMayLoad;
  const free = useSyncExternalStore(subscribe, check, check);
  const [committed, setCommitted] = useState(false);
  useEffect(() => setCommitted(true), []);
  return committed && free;
}
