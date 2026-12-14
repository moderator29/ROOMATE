/**
 * What the game knows, for a help ticket, and nothing more.
 *
 * Five fields, every one shown to the player before they send: the build,
 * the device class, the screen size, the place and the last action. Never
 * a balance, a token, a message or anything typed elsewhere: those are not
 * read here at all, so they cannot leak by accident.
 */

import { create } from 'zustand';
import type { TicketContext } from '../lib/support.ts';
import { useGameStore } from '../game/store.ts';
import { usePlace } from '../world/place/placeStore.ts';

/** Phone, tablet or desktop, from the short side and the pointer. */
export function deviceClass(
  width: number,
  height: number,
  coarse: boolean,
): TicketContext['device'] {
  const short = Math.min(width, height);
  if (short < 500) return 'phone';
  if (coarse && short < 1100) return 'tablet';
  return 'desktop';
}

export interface ContextInputs {
  readonly build: string;
  readonly width: number;
  readonly height: number;
  readonly coarse: boolean;
  readonly place: string;
  readonly lastAction: string;
}

export function contextFrom(inputs: ContextInputs): TicketContext {
  return {
    version: inputs.build,
    device: deviceClass(inputs.width, inputs.height, inputs.coarse),
    screen: `${String(Math.round(inputs.width))}x${String(Math.round(inputs.height))}`,
    place: inputs.place,
    lastAction: inputs.lastAction,
  };
}

/** The build this page came from: a short commit on a deploy, else `local`. */
export function buildId(): string {
  const raw: unknown = import.meta.env['VITE_BUILD_ID'];
  return typeof raw === 'string' && raw !== '' ? raw : 'local';
}

interface LastActionStore {
  /** The last action the player started, as its card named it. */
  readonly line: string;
}

/**
 * The last action, remembered after it ends: by the time a player opens
 * Help, the action that went wrong has usually finished or been cancelled.
 */
export const useLastAction = create<LastActionStore>(() => ({ line: '' }));

/** Starts remembering. Called once by the shell; returns the stop. */
export function rememberLastAction(): () => void {
  return useGameStore.subscribe((state, before) => {
    const action = state.action;
    if (action === null || action.interactionId === before.action?.interactionId) return;
    const line = action.objectName === null ? action.tag : `${action.tag}: ${action.objectName}`;
    useLastAction.setState({ line });
  });
}

/** What the game knows right now. */
export function gatherContext(): TicketContext {
  return contextFrom({
    build: buildId(),
    width: window.innerWidth,
    height: window.innerHeight,
    coarse: window.matchMedia('(pointer: coarse)').matches,
    place: usePlace.getState().place,
    lastAction: useLastAction.getState().line,
  });
}
