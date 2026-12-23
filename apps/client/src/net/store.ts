/**
 * The view state the interface reads: who is in the flat, how the connection
 * is doing, and the last round trip. Positions never come through here — they
 * change ten times a second and live in refs, so a patch never re-renders the
 * React tree.
 */

import { create } from 'zustand';
import type { CoinReceived, CoinResult, HoldView, Reach, SocialRefused } from '@roomate/shared';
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
  /** What the server says they have to give, in minor units. */
  readonly coinsMinor: number;
  readonly openTo: Reach;
  /** True while their microphone is on for live voice. */
  readonly liveMic: boolean;
  /** Whether a gift of Coin can land with them. */
  readonly takesCoin: boolean;
  /** What they have on: worn item ids joined by a space, so a change is one compare. */
  readonly worn: string;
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
  /** Who has which seat here, or null while the server cannot give one. Replaced only when it changes. */
  holds: readonly HoldView[] | null;
  /** Round trip in ms, eased so the number does not jitter. */
  ping: number;
  fridgeOpen: boolean;
  toasts: readonly Toast[];
  /**
   * Who this player has muted, as the client knows it.
   *
   * The server holds the list that matters and enforces it in both
   * directions; this copy is only so the interface can stop drawing their
   * lines the instant the mute is tapped, rather than a round trip later.
   */
  muted: readonly string[];
  /** The last refusal the server sent, for the sheet that asked. */
  refused: SocialRefused | null;
  setStatus: (status: ConnectionStatus, failure?: Failure) => void;
  setRoom: (code: string, selfId: string) => void;
  setRoommates: (roommates: readonly Roommate[]) => void;
  setHolds: (holds: readonly HoldView[] | null) => void;
  setFridgeOpen: (open: boolean) => void;
  reportPing: (ms: number) => void;
  pushToast: (text: string, tone?: Toast['tone']) => void;
  dropToast: (id: number) => void;
  mute: (sessionId: string) => void;
  unmute: (sessionId: string) => void;
  setRefused: (refused: SocialRefused | null) => void;
  /** The answer to this player's last Coin send, until the sheet reads it. */
  coinResult: CoinResult | null;
  /** The last Coin somebody sent this player. */
  coinReceived: CoinReceived | null;
  setCoinResult: (result: CoinResult | null) => void;
  setCoinReceived: (received: CoinReceived | null) => void;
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
  holds: null,
  ping: 0,
  fridgeOpen: false,
  toasts: [],
  muted: [],
  refused: null,
  setStatus: (status, failure) => set({ status, failure: failure ?? null }),
  setRoom: (code, selfId) => set({ code, selfId }),
  setRoommates: (roommates) => set({ roommates }),
  setHolds: (holds) =>
    set((state) => (JSON.stringify(state.holds) === JSON.stringify(holds) ? state : { holds })),
  setFridgeOpen: (fridgeOpen) => set({ fridgeOpen }),
  reportPing: (ms) =>
    set((state) => ({
      ping: state.ping === 0 ? ms : Math.round(state.ping + (ms - state.ping) * PING_SMOOTHING),
    })),
  pushToast: (text, tone = 'info') =>
    set((state) => ({ toasts: [...state.toasts, { id: nextToastId++, text, tone }] })),
  dropToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
  mute: (sessionId) =>
    set((state) =>
      state.muted.includes(sessionId) ? state : { muted: [...state.muted, sessionId] },
    ),
  unmute: (sessionId) => set((state) => ({ muted: state.muted.filter((id) => id !== sessionId) })),
  setRefused: (refused) => set({ refused }),
  coinResult: null,
  coinReceived: null,
  setCoinResult: (coinResult) => set({ coinResult }),
  setCoinReceived: (coinReceived) => set({ coinReceived }),
}));
