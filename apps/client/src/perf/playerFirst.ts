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

export const PLAYER_FIRST_WAIT_MS = 6000;

let ready = false;
let pending = 0;
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

/** A player rig has mounted and is loading its model. Returns the unmount. */
export function registerPlayerRig(): () => void {
  pending += 1;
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

/** Called by the player's rig once its model has loaded. Stays true: the file is cached. */
export function markPlayerModelReady(): void {
  if (ready) return;
  ready = true;
  notify();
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
