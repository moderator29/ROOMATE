/**
 * The view state the interface reads: who is in the flat, how the connection
 * is doing, and the last round trip. Positions never come through here — they
 * change ten times a second and live in refs, so a patch never re-renders the
 * React tree.
 */

import { create } from 'zustand';
import type { ConnectionStatus, Failure, NetPlayer } from './connection.ts';

/** One line in the Roommates panel. */
export interface Roommate {
  readonly sessionId: string;
  readonly name: string;
  readonly characterId: NetPlayer['characterId'];
  readonly level: number;
  readonly isHost: boolean;
  readonly connected: boolean;
  readonly isYou: boolean;
}

export interface Toast {
  readonly id: number;
  readonly text: string;
  readonly tone: 'info' | 'good' | 'bad';
}

interface NetStore {
  status: ConnectionStatus;
  failure: Failure | null;
  code: string;
  selfId: string;
  roommates: readonly Roommate[];
  /** Round trip in ms, eased so the number does not jitter. */
  ping: number;
  fridgeOpen: boolean;
  toasts: readonly Toast[];
  setStatus: (status: ConnectionStatus, failure?: Failure) => void;
  setRoom: (code: string, selfId: string) => void;
  setRoommates: (roommates: readonly Roommate[]) => void;
  setFridgeOpen: (open: boolean) => void;
  reportPing: (ms: number) => void;
  pushToast: (text: string, tone?: Toast['tone']) => void;
  dropToast: (id: number) => void;
}

let nextToastId = 1;

/** Ease the ping towards each new reading, so the indicator never flickers. */
const PING_SMOOTHING = 0.3;

export const useNetStore = create<NetStore>((set) => ({
  status: 'idle',
  failure: null,
  code: '',
  selfId: '',
  roommates: [],
  ping: 0,
  fridgeOpen: false,
  toasts: [],
  setStatus: (status, failure) => set({ status, failure: failure ?? null }),
  setRoom: (code, selfId) => set({ code, selfId }),
  setRoommates: (roommates) => set({ roommates }),
  setFridgeOpen: (fridgeOpen) => set({ fridgeOpen }),
  reportPing: (ms) =>
    set((state) => ({
      ping: state.ping === 0 ? ms : Math.round(state.ping + (ms - state.ping) * PING_SMOOTHING),
    })),
  pushToast: (text, tone = 'info') =>
    set((state) => ({ toasts: [...state.toasts, { id: nextToastId++, text, tone }] })),
  dropToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));
