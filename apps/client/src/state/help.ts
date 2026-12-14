/**
 * Help and Report, as the shell holds it: the draft being written, the send
 * in flight, the player's own tickets, and which staff replies they have
 * read.
 *
 * Three promises it keeps:
 *
 * - **Sent means saved.** `sentId` is set from the id the database returned
 *   and from nothing else. There is no optimistic row and no "Sent" toast
 *   on a timer.
 * - **A failure keeps what was typed.** The draft is cleared only by a send
 *   that came back with an id.
 * - **Read marks are this device's.** Which replies a player has seen lives
 *   in localStorage (`roomate.help.v1`), so the Help row can carry a dot
 *   until they open the ticket. The tickets themselves live on the server.
 */

import { create } from 'zustand';
import { z } from 'zod';
import type { TicketKind } from '@roomate/content';
import type { Refusal } from '../lib/messages.ts';
import {
  draftReady,
  fetchMyTickets,
  newestStaffEvent,
  submitTicket,
  type Ticket,
  type TicketContext,
} from '../lib/support.ts';

const STORAGE_KEY = 'roomate.help.v1';

const savedSchema = z.object({
  /** Ticket id to the newest staff event id the player has seen on it. */
  seen: z.record(z.string(), z.number().int().nonnegative()).catch({}),
});

type Seen = Readonly<Record<string, number>>;

function readSeen(): Seen {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return {};
    const parsed = savedSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data.seen : {};
  } catch {
    return {};
  }
}

function writeSeen(seen: Seen): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ seen }));
  } catch {
    // A browser that refuses storage only loses the dot, never a ticket.
  }
}

export interface HelpDraft {
  readonly kind: TicketKind | null;
  readonly summary: string;
  readonly detail: string;
  /** "Include what the game knows", ticked by default. */
  readonly share: boolean;
}

const EMPTY_DRAFT: HelpDraft = { kind: null, summary: '', detail: '', share: true };

export type TicketsState =
  | { readonly status: 'idle' }
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly list: readonly Ticket[] }
  | { readonly status: 'failed'; readonly refusal: Refusal };

export interface HelpStore {
  readonly draft: HelpDraft;
  readonly sending: boolean;
  readonly refusal: Refusal | null;
  /** The id of the ticket the last send created: the confirmation's only source. */
  readonly sentId: number | null;
  readonly tickets: TicketsState;
  readonly seen: Seen;
  readonly edit: (change: Partial<HelpDraft>) => void;
  /** Sends the draft with `shown`, the context the player was shown, if they share it. */
  readonly send: (shown: TicketContext) => Promise<boolean>;
  readonly loadTickets: () => Promise<void>;
  readonly markRead: (ticket: Ticket) => void;
  readonly dismissSent: () => void;
  readonly reset: () => void;
}

/** Whether a ticket carries a staff reply the player has not opened. */
export function isUnread(ticket: Ticket, seen: Seen): boolean {
  const newest = newestStaffEvent(ticket);
  return newest > 0 && newest > (seen[String(ticket.id)] ?? 0);
}

export const useHelp = create<HelpStore>((set, get) => ({
  draft: EMPTY_DRAFT,
  sending: false,
  refusal: null,
  sentId: null,
  tickets: { status: 'idle' },
  seen: readSeen(),

  edit: (change) => {
    set({ draft: { ...get().draft, ...change }, refusal: null, sentId: null });
  },

  send: async (shown) => {
    const { draft, sending } = get();
    if (sending || draft.kind === null) return false;
    const ticketDraft = {
      kind: draft.kind,
      summary: draft.summary,
      detail: draft.detail,
      context: draft.share ? shown : null,
    };
    if (!draftReady(ticketDraft)) return false;
    set({ sending: true, refusal: null, sentId: null });
    const sent = await submitTicket(ticketDraft);
    if (!sent.ok) {
      set({ sending: false, refusal: sent.refusal });
      return false;
    }
    set({ sending: false, sentId: sent.value, draft: EMPTY_DRAFT });
    void get().loadTickets();
    return true;
  },

  loadTickets: async () => {
    if (get().tickets.status !== 'ready') set({ tickets: { status: 'loading' } });
    const read = await fetchMyTickets();
    set({
      tickets: read.ok
        ? { status: 'ready', list: read.value }
        : { status: 'failed', refusal: read.refusal },
    });
  },

  markRead: (ticket) => {
    const newest = newestStaffEvent(ticket);
    const key = String(ticket.id);
    if (newest === 0 || (get().seen[key] ?? 0) >= newest) return;
    const seen = { ...get().seen, [key]: newest };
    writeSeen(seen);
    set({ seen });
  },

  dismissSent: () => {
    set({ sentId: null });
  },

  reset: () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Nothing stored, nothing to clear.
    }
    set({
      draft: EMPTY_DRAFT,
      sending: false,
      refusal: null,
      sentId: null,
      tickets: { status: 'idle' },
      seen: {},
    });
  },
}));

/** How many of the player's tickets carry a reply they have not read. */
export function unreadCount(tickets: TicketsState, seen: Seen): number {
  if (tickets.status !== 'ready') return 0;
  return tickets.list.filter((ticket) => isUnread(ticket, seen)).length;
}
