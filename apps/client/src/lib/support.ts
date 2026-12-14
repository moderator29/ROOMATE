/**
 * Help and reports, as the player's browser is allowed to touch them.
 *
 * - **A ticket exists only once `submit_support_ticket` returned its id.**
 *   Nothing here, and no screen, says "sent" before that.
 * - **A player reads their own tickets and their public history, nothing
 *   else.** Row level security keeps it so; this file only asks.
 * - **Every row off the wire is parsed.** A shape the screen did not expect
 *   is a failed read, offered again, never a half-drawn list.
 */

import { z } from 'zod';
import {
  SUPPORT_LIMITS,
  TICKET_KINDS,
  TICKET_STATUSES,
  t,
  type TicketKind,
  type TicketStatus,
} from '@roomate/content';
import type { Json } from './database.types.ts';
import { supabase } from './supabase.ts';
import { unconfiguredRefusal, type Refusal } from './messages.ts';
import type { Result } from './economy.ts';

/** What a ticket carries about the game, when the player agreed to share it. */
export interface TicketContext {
  readonly version: string;
  readonly device: 'phone' | 'tablet' | 'desktop';
  readonly screen: string;
  readonly place: string;
  readonly lastAction: string;
}

export interface TicketDraft {
  readonly kind: TicketKind;
  readonly summary: string;
  readonly detail: string;
  /** Null when the player unticked "Include what the game knows". */
  readonly context: TicketContext | null;
}

export interface TicketEvent {
  readonly id: number;
  readonly at: string;
  readonly kind: 'opened' | 'status' | 'reply';
  readonly toStatus: TicketStatus | null;
  readonly note: string;
  readonly byStaff: boolean;
}

export interface Ticket {
  readonly id: number;
  readonly kind: TicketKind;
  readonly summary: string;
  readonly detail: string;
  readonly status: TicketStatus;
  readonly createdAt: string;
  readonly updatedAt: string;
  /** Oldest first: the order a conversation is read in. */
  readonly events: readonly TicketEvent[];
}

const kindSchema = z.enum(TICKET_KINDS);
const statusSchema = z.enum(TICKET_STATUSES);

export const eventSchema = z.object({
  id: z.number().int(),
  ticket_id: z.number().int(),
  at: z.string(),
  kind: z.enum(['opened', 'status', 'reply']),
  to_status: statusSchema.nullable(),
  note: z.string(),
  by_staff: z.boolean(),
});

export const ticketSchema = z.object({
  id: z.number().int(),
  kind: kindSchema,
  summary: z.string(),
  detail: z.string(),
  status: statusSchema,
  created_at: z.string(),
  updated_at: z.string(),
});

type EventRow = z.infer<typeof eventSchema>;
type TicketRow = z.infer<typeof ticketSchema>;

export function eventFrom(row: EventRow): TicketEvent {
  return {
    id: row.id,
    at: row.at,
    kind: row.kind,
    toStatus: row.to_status,
    note: row.note,
    byStaff: row.by_staff,
  };
}

export function ticketFrom(row: TicketRow, events: readonly EventRow[]): Ticket {
  return {
    id: row.id,
    kind: row.kind,
    summary: row.summary,
    detail: row.detail,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    events: events
      .filter((event) => event.ticket_id === row.id)
      .sort((a, b) => a.id - b.id)
      .map(eventFrom),
  };
}

/** The shape a database refusal arrives in. */
export interface DbError {
  readonly code?: string;
  readonly message?: string;
  readonly hint?: string;
}

/** True when the call never reached the server. */
export function isNetworkError(error: DbError): boolean {
  const message = error.message ?? '';
  return (error.code ?? '') === '' && /fetch|network|load failed/i.test(message);
}

/** Why `submit_support_ticket` said no, in words the player can act on. */
export function submitRefusal(error: DbError): Refusal {
  if (isNetworkError(error)) return { message: t('help.error.network'), retryable: true };
  if (error.code === 'P0001' && error.hint === 'rate') {
    return { message: t('help.error.rate'), retryable: false };
  }
  if (error.code === '42501') return { message: t('help.error.signedout'), retryable: false };
  if (error.code === '22023' && error.message === 'summary length') {
    return { message: t('help.error.short'), retryable: false };
  }
  return { message: t('help.error.generic'), retryable: true };
}

/** Whether a draft would pass the database's own checks. */
export function draftReady(draft: TicketDraft): boolean {
  const summary = draft.summary.trim().length;
  return (
    summary >= SUPPORT_LIMITS.summaryMin &&
    summary <= SUPPORT_LIMITS.summaryMax &&
    draft.detail.trim().length <= SUPPORT_LIMITS.detailMax
  );
}

/**
 * Send a ticket. Resolves with the id the database gave it: that id is the
 * only proof the ticket exists, and the only thing a screen may confirm.
 */
export async function submitTicket(draft: TicketDraft): Promise<Result<number>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  const context: Json =
    draft.context === null
      ? {}
      : {
          version: draft.context.version,
          device: draft.context.device,
          screen: draft.context.screen,
          place: draft.context.place,
          lastAction: draft.context.lastAction,
        };
  const { data, error } = await client.rpc('submit_support_ticket', {
    p_kind: draft.kind,
    p_summary: draft.summary.trim(),
    p_detail: draft.detail.trim(),
    p_context: context,
  });
  if (error !== null) return { ok: false, refusal: submitRefusal(error) };
  const id = z.number().int().positive().safeParse(data);
  if (!id.success) return { ok: false, refusal: submitRefusal({}) };
  return { ok: true, value: id.data };
}

function readFailed(error?: DbError): Result<never> {
  if (error !== undefined && isNetworkError(error)) {
    return { ok: false, refusal: { message: t('help.error.network'), retryable: true } };
  }
  return { ok: false, refusal: { message: t('help.mine.error'), retryable: true } };
}

/** The player's own tickets, newest first, each with its history. */
export async function fetchMyTickets(): Promise<Result<readonly Ticket[]>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  const session = await client.auth.getSession();
  const userId = session.data.session?.user.id;
  if (userId === undefined) return { ok: false, refusal: submitRefusal({ code: '42501' }) };
  const tickets = await client
    .from('support_tickets')
    .select('id, kind, summary, detail, status, created_at, updated_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(SUPPORT_LIMITS.page);
  if (tickets.error !== null) return readFailed(tickets.error);
  const rows = z.array(ticketSchema).safeParse(tickets.data);
  if (!rows.success) return readFailed();
  if (rows.data.length === 0) return { ok: true, value: [] };

  const events = await client
    .from('support_ticket_events')
    .select('id, ticket_id, at, kind, to_status, note, by_staff')
    .in(
      'ticket_id',
      rows.data.map((row) => row.id),
    )
    .order('id', { ascending: true });
  if (events.error !== null) return readFailed(events.error);
  const history = z.array(eventSchema).safeParse(events.data);
  if (!history.success) return readFailed();
  return { ok: true, value: rows.data.map((row) => ticketFrom(row, history.data)) };
}

/** The newest staff event on a ticket, which is what "unread" is measured by. */
export function newestStaffEvent(ticket: Ticket): number {
  return ticket.events.reduce(
    (newest, event) => (event.byStaff && event.id > newest ? event.id : newest),
    0,
  );
}
