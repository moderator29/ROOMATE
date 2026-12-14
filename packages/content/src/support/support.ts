/**
 * Help, reports and the staff side: the lists and limits both ends share.
 *
 * Every value here mirrors a check in
 * `supabase/migrations/20261214170000_roomate_support_and_staff.sql`. The
 * database is what refuses; these let a screen say so before the player
 * presses Send. `support.test.ts` reads the migration and fails if the two
 * drift apart.
 */

/** What a ticket is about, in the order the Help screen offers them. */
export const TICKET_KINDS = [
  'bug',
  'interaction',
  'visual',
  'question',
  'feedback',
  'behaviour',
  'assistance',
] as const;
export type TicketKind = (typeof TICKET_KINDS)[number];

/** Where a ticket has got to. */
export const TICKET_STATUSES = [
  'open',
  'in_review',
  'waiting_on_player',
  'resolved',
  'closed',
] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

/** The five staff roles, highest first. */
export const STAFF_ROLES = [
  'super_admin',
  'admin',
  'moderator',
  'support',
  'community_manager',
] as const;
export type StaffRoleId = (typeof STAFF_ROLES)[number];

/** What a staff role may do. `staff_me` answers each of these. */
export const STAFF_PERMISSIONS = [
  'tickets.read',
  'tickets.update',
  'players.read',
  'economy.read',
  'audit.read',
  'staff.manage',
  'copilot.read',
  'copilot.manage',
] as const;
export type StaffPermission = (typeof STAFF_PERMISSIONS)[number];

export const SUPPORT_LIMITS = {
  summaryMin: 3,
  summaryMax: 120,
  detailMax: 2000,
  /** The flood guard: tickets per player per hour. */
  perHour: 5,
  /** A staff note or reply. */
  noteMax: 1000,
  /** A reason for switching the copilot. */
  reasonMin: 3,
  reasonMax: 200,
  /** A player search. */
  queryMin: 2,
  queryMax: 40,
  /** Tickets a player's list or a staff queue reads at once. */
  page: 30,
} as const;
