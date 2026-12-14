/**
 * The staff side, as a staff member's browser may touch it.
 *
 * The browser decides nothing here. Which tabs a role sees comes from
 * `staff_me`, which answers from the same `staff_role_can` every policy and
 * every staff function uses; a tab that is hidden is also refused by the
 * server, and a tab that is shown can still be refused. Every write goes
 * through one audited function, and every row that comes back is parsed.
 */

import { z } from 'zod';
import {
  STAFF_PERMISSIONS,
  STAFF_ROLES,
  SUPPORT_LIMITS,
  TICKET_KINDS,
  TICKET_STATUSES,
  t,
  type StaffPermission,
  type StaffRoleId,
  type TicketKind,
  type TicketStatus,
} from '@roomate/content';
import { supabase } from './supabase.ts';
import { unconfiguredRefusal, type Refusal } from './messages.ts';
import type { Result } from './economy.ts';
import {
  eventFrom,
  eventSchema,
  isNetworkError,
  type DbError,
  type TicketEvent,
} from './support.ts';

export interface StaffMe {
  readonly role: StaffRoleId;
  readonly can: Readonly<Record<StaffPermission, boolean>>;
}

export interface QueueTicket {
  readonly id: number;
  readonly userId: string;
  readonly kind: TicketKind;
  readonly summary: string;
  readonly detail: string;
  readonly context: Readonly<Record<string, string>>;
  readonly status: TicketStatus;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface Overview {
  readonly byStatus: Readonly<Partial<Record<TicketStatus, number>>>;
  readonly byKindOpen: Readonly<Partial<Record<TicketKind, number>>>;
  readonly oldestOpenAt: string | null;
  readonly players: number;
}

export interface FoundPlayer {
  readonly id: string;
  readonly handle: string | null;
  readonly displayName: string;
  readonly createdAt: string;
  readonly lastSeenAt: string | null;
}

export interface LedgerMove {
  readonly id: number;
  readonly amountMinor: number;
  readonly reason: string;
  readonly at: string;
}

export interface EconomyOverview {
  readonly wallets: number;
  readonly totalMinor: number;
  readonly lastDay: readonly {
    readonly reason: string;
    readonly count: number;
    readonly sumMinor: number;
  }[];
}

export interface StaffMember {
  readonly userId: string;
  readonly role: StaffRoleId;
  readonly handle: string | null;
  readonly displayName: string;
  readonly grantedAt: string;
}

export interface AuditEntry {
  readonly id: number;
  readonly at: string;
  readonly actorRole: string;
  readonly action: string;
  readonly targetKind: string;
  readonly targetId: string;
  readonly before: unknown;
  readonly after: unknown;
}

/** The copilot's switch, as `copilot_config` holds it (Lane 24b's migration). */
export interface CopilotSwitch {
  readonly modelEnabled: boolean;
  readonly reason: string | null;
  readonly updatedAt: string | null;
}

/** One anonymous player's copilot use today: counts only, never text. */
export interface CopilotUse {
  readonly playerKey: string;
  readonly questions: number;
  readonly modelQuestions: number;
  readonly fallbacks: number;
  readonly refusedTools: number;
  readonly lastAt: string;
}

export interface CopilotDay {
  readonly day: string;
  readonly config: CopilotSwitch;
  readonly totals: {
    readonly players: number;
    readonly questions: number;
    readonly modelQuestions: number;
  };
  readonly players: readonly CopilotUse[];
}

const roleSchema = z.enum(STAFF_ROLES);
const kindSchema = z.enum(TICKET_KINDS);
const statusSchema = z.enum(TICKET_STATUSES);
const count = z.number().int().nonnegative();

const meSchema = z.object({
  role: roleSchema,
  can: z.object(
    Object.fromEntries(STAFF_PERMISSIONS.map((p) => [p, z.boolean()])) as Record<
      StaffPermission,
      z.ZodBoolean
    >,
  ),
});

const queueSchema = z.object({
  id: z.number().int(),
  user_id: z.string(),
  kind: kindSchema,
  summary: z.string(),
  detail: z.string(),
  context: z.record(z.string(), z.unknown()),
  status: statusSchema,
  created_at: z.string(),
  updated_at: z.string(),
});

const overviewSchema = z.object({
  byStatus: z.record(z.string(), count),
  byKindOpen: z.record(z.string(), count),
  oldestOpenAt: z.string().nullable(),
  players: count,
});

const playerSchema = z.object({
  id: z.string(),
  handle: z.string().nullable(),
  display_name: z.string(),
  created_at: z.string(),
  last_seen_at: z.string().nullable(),
});

const ledgerSchema = z.object({
  id: z.number().int(),
  amount_minor: z.number().int(),
  reason: z.string(),
  created_at: z.string(),
});

const economySchema = z.object({
  wallets: count,
  totalMinor: z.number().int(),
  lastDayByReason: z.record(z.string(), z.object({ count, sumMinor: z.number().int() })),
});

const staffSchema = z.object({
  user_id: z.string(),
  role: roleSchema,
  handle: z.string().nullable(),
  display_name: z.string(),
  granted_at: z.string(),
});

const auditSchema = z.object({
  id: z.number().int(),
  at: z.string(),
  actor_role: z.string(),
  action: z.string(),
  target_kind: z.string(),
  target_id: z.string(),
  before: z.unknown(),
  after: z.unknown(),
});

const daySchema = z.object({
  day: z.string(),
  config: z
    .object({
      modelEnabled: z.boolean(),
      reason: z.string().nullable(),
      updatedAt: z.string().nullable(),
    })
    .nullable(),
  totals: z.object({ players: count, questions: count, modelQuestions: count }),
  players: z.array(
    z.object({
      playerKey: z.string(),
      questions: count,
      modelQuestions: count,
      fallbacks: count,
      refusedTools: count,
      lastAt: z.string(),
    }),
  ),
});

/** Why a staff call said no, in one line the screen can show. */
export function staffRefusal(error: DbError): Refusal {
  if (isNetworkError(error)) return { message: t('help.error.network'), retryable: true };
  const message = error.message ?? '';
  if (error.code === '42501') return { message: t('admin.error.denied'), retryable: false };
  if (message === 'last super admin') return { message: t('admin.error.last'), retryable: false };
  if (message === 'nothing to change') {
    return { message: t('admin.error.nothing'), retryable: false };
  }
  if (error.code === '22023') return { message: t('admin.error.invalid'), retryable: false };
  if (error.code === 'P0002') return { message: t('admin.error.missing'), retryable: false };
  return { message: t('admin.error.generic'), retryable: true };
}

function failed(error?: DbError): Result<never> {
  return { ok: false, refusal: staffRefusal(error ?? {}) };
}

/** The caller's role and what it may do, or null for a player who is not staff. */
export async function fetchStaffMe(): Promise<Result<StaffMe | null>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  const { data, error } = await client.rpc('staff_me');
  if (error !== null) return failed(error);
  if (data === null) return { ok: true, value: null };
  const me = meSchema.safeParse(data);
  return me.success ? { ok: true, value: me.data } : failed();
}

export async function fetchOverview(): Promise<Result<Overview>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  const { data, error } = await client.rpc('staff_overview');
  if (error !== null) return failed(error);
  const parsed = overviewSchema.safeParse(data);
  if (!parsed.success) return failed();
  return {
    ok: true,
    value: {
      byStatus: pick(parsed.data.byStatus, TICKET_STATUSES),
      byKindOpen: pick(parsed.data.byKindOpen, TICKET_KINDS),
      oldestOpenAt: parsed.data.oldestOpenAt,
      players: parsed.data.players,
    },
  };
}

/** Keep only the keys content knows: a new status on the server is not drawn as nonsense. */
function pick<K extends string>(
  record: Readonly<Record<string, number>>,
  keys: readonly K[],
): Partial<Record<K, number>> {
  const out: Partial<Record<K, number>> = {};
  for (const key of keys) {
    const value = record[key];
    if (value !== undefined) out[key] = value;
  }
  return out;
}

/** The context a player shared, as strings only: anything else is not shown. */
function contextStrings(context: Readonly<Record<string, unknown>>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(context)) {
    if (typeof value === 'string' && value !== '') out[key] = value;
  }
  return out;
}

/**
 * The queue the caller's role works on, oldest first within each status,
 * the statuses that need someone first. Row level security filters by
 * role; the kind filter is the screen's.
 */
export async function fetchQueue(
  kind: TicketKind | null,
  statuses: readonly TicketStatus[],
): Promise<Result<readonly QueueTicket[]>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  let query = client
    .from('support_tickets')
    .select('id, user_id, kind, summary, detail, context, status, created_at, updated_at')
    .in('status', [...statuses])
    .order('created_at', { ascending: true })
    .limit(SUPPORT_LIMITS.page);
  if (kind !== null) query = query.eq('kind', kind);
  const { data, error } = await query;
  if (error !== null) return failed(error);
  const rows = z.array(queueSchema).safeParse(data);
  if (!rows.success) return failed();
  const order = (status: TicketStatus): number => TICKET_STATUSES.indexOf(status);
  return {
    ok: true,
    value: rows.data
      .map((row) => ({
        id: row.id,
        userId: row.user_id,
        kind: row.kind,
        summary: row.summary,
        detail: row.detail,
        context: contextStrings(row.context),
        status: row.status,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }))
      .sort((a, b) => order(a.status) - order(b.status)),
  };
}

export async function fetchTicketHistory(
  ticketId: number,
): Promise<Result<readonly TicketEvent[]>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  const { data, error } = await client
    .from('support_ticket_events')
    .select('id, ticket_id, at, kind, to_status, note, by_staff')
    .eq('ticket_id', ticketId)
    .order('id', { ascending: true });
  if (error !== null) return failed(error);
  const rows = z.array(eventSchema).safeParse(data);
  return rows.success ? { ok: true, value: rows.data.map(eventFrom) } : failed();
}

/** Move a ticket, or reply on it when the status stays. Logged by the server. */
export async function setTicketStatus(
  ticketId: number,
  status: TicketStatus,
  note: string,
): Promise<Result<true>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  const { error } = await client.rpc('staff_set_ticket_status', {
    p_ticket: ticketId,
    p_status: status,
    p_note: note.trim(),
  });
  return error === null ? { ok: true, value: true } : failed(error);
}

export async function findPlayers(query: string): Promise<Result<readonly FoundPlayer[]>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  const { data, error } = await client.rpc('staff_find_players', { p_query: query.trim() });
  if (error !== null) return failed(error);
  const rows = z.array(playerSchema).safeParse(data);
  if (!rows.success) return failed();
  return {
    ok: true,
    value: rows.data.map((row) => ({
      id: row.id,
      handle: row.handle,
      displayName: row.display_name,
      createdAt: row.created_at,
      lastSeenAt: row.last_seen_at,
    })),
  };
}

export async function fetchPlayerLedger(playerId: string): Promise<Result<readonly LedgerMove[]>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  const { data, error } = await client.rpc('staff_player_ledger', { p_player: playerId });
  if (error !== null) return failed(error);
  const rows = z.array(ledgerSchema).safeParse(data);
  if (!rows.success) return failed();
  return {
    ok: true,
    value: rows.data.map((row) => ({
      id: row.id,
      amountMinor: row.amount_minor,
      reason: row.reason,
      at: row.created_at,
    })),
  };
}

export async function fetchEconomy(): Promise<Result<EconomyOverview>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  const { data, error } = await client.rpc('staff_economy_overview');
  if (error !== null) return failed(error);
  const parsed = economySchema.safeParse(data);
  if (!parsed.success) return failed();
  return {
    ok: true,
    value: {
      wallets: parsed.data.wallets,
      totalMinor: parsed.data.totalMinor,
      lastDay: Object.entries(parsed.data.lastDayByReason)
        .map(([reason, moved]) => ({ reason, count: moved.count, sumMinor: moved.sumMinor }))
        .sort((a, b) => b.count - a.count),
    },
  };
}

export async function fetchStaff(): Promise<Result<readonly StaffMember[]>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  const { data, error } = await client.rpc('staff_list');
  if (error !== null) return failed(error);
  const rows = z.array(staffSchema).safeParse(data);
  if (!rows.success) return failed();
  return {
    ok: true,
    value: rows.data.map((row) => ({
      userId: row.user_id,
      role: row.role,
      handle: row.handle,
      displayName: row.display_name,
      grantedAt: row.granted_at,
    })),
  };
}

export async function grantRole(userId: string, role: StaffRoleId): Promise<Result<true>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  const { error } = await client.rpc('staff_grant_role', { p_user: userId, p_role: role });
  return error === null ? { ok: true, value: true } : failed(error);
}

export async function revokeRole(userId: string): Promise<Result<true>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  const { error } = await client.rpc('staff_revoke_role', { p_user: userId });
  return error === null ? { ok: true, value: true } : failed(error);
}

/** The audit log, newest first, a page at a time. */
export async function fetchAudit(beforeId: number | null): Promise<Result<readonly AuditEntry[]>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  let query = client
    .from('staff_audit_log')
    .select('id, at, actor_role, action, target_kind, target_id, before, after')
    .order('id', { ascending: false })
    .limit(SUPPORT_LIMITS.page);
  if (beforeId !== null) query = query.lt('id', beforeId);
  const { data, error } = await query;
  if (error !== null) return failed(error);
  const rows = z.array(auditSchema).safeParse(data);
  if (!rows.success) return failed();
  return {
    ok: true,
    value: rows.data.map((row) => ({
      id: row.id,
      at: row.at,
      actorRole: row.actor_role,
      action: row.action,
      targetKind: row.target_kind,
      targetId: row.target_id,
      before: row.before,
      after: row.after,
    })),
  };
}

/** Today's copilot use and the switch, in one logged read (`staff_copilot_usage`). */
export async function fetchCopilotDay(): Promise<Result<CopilotDay>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  const { data, error } = await client.rpc('staff_copilot_usage', {});
  if (error !== null) return failed(error);
  const parsed = daySchema.safeParse(data);
  if (!parsed.success) return failed();
  const { config, ...rest } = parsed.data;
  return {
    ok: true,
    value: {
      ...rest,
      // A missing row reads as off, as `copilot_model_enabled` reads it.
      config: config ?? { modelEnabled: false, reason: null, updatedAt: null },
    },
  };
}

/** Turn the model on or off for every player, with a reason (logged). */
export async function setCopilotModel(enabled: boolean, reason: string): Promise<Result<true>> {
  const client = supabase();
  if (client === null) return { ok: false, refusal: unconfiguredRefusal() };
  const { error } = await client.rpc('staff_set_copilot_model', {
    p_enabled: enabled,
    p_reason: reason.trim(),
  });
  return error === null ? { ok: true, value: true } : failed(error);
}
