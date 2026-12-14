/**
 * Nosy on the phone: the conversation so far.
 *
 * View state only. Every answer is worked out by the knowledge layer in
 * `packages/sim/src/copilot` from the game's own records; this keeps the
 * turns so the app shows what was asked and what came back. Kept for the
 * session and never sent anywhere (`docs/design/COPILOT.md` §8): nothing
 * here leaves the device.
 */

import { create } from 'zustand';
import type { CopilotAnswer } from '@roomate/sim';

export type NosyTurn =
  | { readonly id: number; readonly from: 'you'; readonly text: string }
  | { readonly id: number; readonly from: 'nosy'; readonly answer: CopilotAnswer };

/** Turns kept, oldest dropped first, so a long session stays light. */
const KEPT = 40;

interface NosyStore {
  readonly turns: readonly NosyTurn[];
  readonly add: (question: string, answer: CopilotAnswer) => void;
  readonly clear: () => void;
}

let seq = 0;

export const useNosy = create<NosyStore>((set, get) => ({
  turns: [],
  add: (question, answer) => {
    seq += 2;
    const asked: NosyTurn = { id: seq - 1, from: 'you', text: question };
    const said: NosyTurn = { id: seq, from: 'nosy', answer };
    set({ turns: [...get().turns, asked, said].slice(-KEPT) });
  },
  clear: () => {
    set({ turns: [] });
  },
}));
