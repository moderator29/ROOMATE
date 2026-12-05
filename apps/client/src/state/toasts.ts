/**
 * Short confirmations, shown over whatever screen the player is on.
 *
 * A toast is never how the player finds out something failed badly — that is
 * the error screen's job. This is for "Saved", "Copied", "Not yet".
 */

import { create } from 'zustand';

export type ToastTone = 'info' | 'success' | 'warning';

export interface Toast {
  readonly id: number;
  readonly message: string;
  readonly tone: ToastTone;
}

/** How long a toast stays up before it fades, in milliseconds. */
export const TOAST_LIFETIME_MS = 2600;

interface ToastStore {
  readonly toasts: readonly Toast[];
  readonly push: (message: string, tone?: ToastTone) => void;
  readonly dismiss: (id: number) => void;
}

let nextId = 1;

export const useToasts = create<ToastStore>((set, get) => ({
  toasts: [],

  push: (message, tone = 'info') => {
    const id = nextId++;
    set({ toasts: [...get().toasts, { id, message, tone }] });
    window.setTimeout(() => {
      get().dismiss(id);
    }, TOAST_LIFETIME_MS);
  },

  dismiss: (id) => {
    set({ toasts: get().toasts.filter((t) => t.id !== id) });
  },
}));
