/**
 * What Nosy's sheet is showing: open or not, the conversation, and the one
 * action waiting on a confirm. A view, never a rule: answers come from the
 * knowledge layer in `packages/sim/src/copilot`.
 */

import { create } from 'zustand';
import type { CopilotSuggestionId } from '@roomate/content';
import {
  EMPTY_HINT_LEDGER,
  recordHint,
  type CopilotAnswer,
  type CopilotProposal,
  type HintLedger,
  type SimClock,
} from '@roomate/sim';

export type NosyTurn =
  | { readonly id: number; readonly from: 'player'; readonly text: string }
  | { readonly id: number; readonly from: 'nosy'; readonly answer: CopilotAnswer };

export type NosyPanel = 'chat' | 'privacy';

export interface NosyStore {
  readonly open: boolean;
  readonly panel: NosyPanel;
  readonly turns: readonly NosyTurn[];
  /** A consequential proposal shown on the confirm card, or null. */
  readonly confirming: CopilotProposal | null;
  readonly hint: CopilotSuggestionId | null;
  readonly ledger: HintLedger;
  readonly setOpen: (open: boolean, keepHistory: boolean) => void;
  readonly setPanel: (panel: NosyPanel) => void;
  readonly add: (question: string, answer: CopilotAnswer) => void;
  readonly clear: () => void;
  readonly askConfirm: (proposal: CopilotProposal) => void;
  readonly dismissConfirm: () => void;
  readonly showHint: (id: CopilotSuggestionId, clock: SimClock) => void;
  readonly dropHint: () => void;
}

let nextId = 1;

export const useNosy = create<NosyStore>((set, get) => ({
  open: false,
  panel: 'chat',
  turns: [],
  confirming: null,
  hint: null,
  ledger: EMPTY_HINT_LEDGER,

  setOpen: (open, keepHistory) => {
    set({
      open,
      panel: 'chat',
      confirming: null,
      hint: null,
      ...(open && !keepHistory ? { turns: [] } : {}),
    });
  },
  setPanel: (panel) => {
    set({ panel, confirming: null });
  },
  add: (question, answer) => {
    const asked: NosyTurn = { id: nextId++, from: 'player', text: question };
    const said: NosyTurn = { id: nextId++, from: 'nosy', answer };
    set({ turns: [...get().turns, asked, said], confirming: null });
  },
  clear: () => {
    set({ turns: [], confirming: null });
  },
  askConfirm: (proposal) => {
    set({ confirming: proposal });
  },
  dismissConfirm: () => {
    set({ confirming: null });
  },
  showHint: (id, clock) => {
    set({ hint: id, ledger: recordHint(get().ledger, id, clock) });
  },
  dropHint: () => {
    set({ hint: null });
  },
}));
