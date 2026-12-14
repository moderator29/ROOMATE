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
  | {
      readonly id: number;
      readonly from: 'nosy';
      readonly answer: CopilotAnswer;
      /** Model prose shown in place of the answer's own lines, or null. */
      readonly prose: string | null;
      /** A note above the answer when the engine could not finish, or null. */
      readonly note: string | null;
    };

/** A question in flight: what was asked, and the prose so far. */
export interface NosyPending {
  readonly question: string;
  readonly prose: string;
}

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
  readonly pending: NosyPending | null;
  readonly setPending: (pending: NosyPending | null) => void;
  readonly add: (
    question: string,
    answer: CopilotAnswer,
    prose?: string | null,
    note?: string | null,
  ) => void;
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
  pending: null,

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
  setPending: (pending) => {
    set({ pending });
  },
  add: (question, answer, prose = null, note = null) => {
    const asked: NosyTurn = { id: nextId++, from: 'player', text: question };
    const said: NosyTurn = { id: nextId++, from: 'nosy', answer, prose, note };
    set({ turns: [...get().turns, asked, said], confirming: null, pending: null });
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
