/**
 * The shape of the ROOMATE database, as the browser is allowed to see it.
 *
 * Trimmed by hand from the project's generated types to the tables and
 * functions the client touches, so the file can be read in one sitting
 * and a query against a table nobody meant to expose fails to compile. The
 * money columns are `number` here because PostgREST sends JSON numbers; they
 * are integer minor units on both sides and nothing divides them.
 *
 * Regenerate against the live project when the schema moves. Row level
 * security, not this file, is what keeps a player out of someone else's
 * wallet: these types only describe what a query can ask for.
 */

export type ShopItemRow = {
  readonly id: string;
  readonly name: string;
  readonly blurb: string | null;
  readonly category: string;
  readonly price_minor: number;
  readonly sell_minor: number;
  readonly slot: string | null;
  readonly is_listed: boolean;
  readonly sort_order: number;
};

export type WalletRow = {
  readonly profile_id: string;
  readonly balance_minor: number;
  readonly updated_at: string;
};

export type LedgerRow = {
  readonly id: number;
  readonly profile_id: string;
  readonly amount_minor: number;
  readonly reason: string;
  readonly counterparty_id: string | null;
  readonly created_at: string;
};

export type InventoryRow = {
  readonly profile_id: string;
  readonly item_id: string;
  readonly count: number;
  readonly equipped: boolean;
  readonly acquired_at: string;
};

export type NotificationRow = {
  readonly id: number;
  readonly profile_id: string;
  readonly kind: string;
  readonly title: string;
  readonly body: string | null;
  readonly weight: string;
  readonly read_at: string | null;
  readonly created_at: string;
};

export type ProfileRow = {
  readonly id: string;
  readonly handle: string | null;
  readonly display_name: string;
  readonly character_id: string | null;
  readonly personality: string | null;
  readonly created_at: string;
  readonly updated_at: string;
  readonly last_seen_at: string | null;
};

/** The real-day streak (`20261214230000_roomate_daily_streaks.sql`). */
export type StreakRow = {
  readonly profile_id: string;
  readonly current: number;
  readonly best: number;
  readonly last_day: number;
  readonly rest_week: number;
  readonly zone_minutes: number;
  readonly zone_changed_day: number;
  /** Never falls (20261222160000_roomate_days_played.sql). */
  readonly days_played: number;
  readonly updated_at: string;
};

/** What `buy_item` and `sell_item` hand back: the only balance that counts. */
export type TillRow = {
  readonly new_balance_minor: number;
  readonly owned_count: number;
};

/** A help request or report. Written only by `submit_support_ticket`. */
export type SupportTicketRow = {
  readonly id: number;
  readonly user_id: string;
  readonly kind: string;
  readonly summary: string;
  readonly detail: string;
  readonly context: Json;
  readonly status: string;
  readonly created_at: string;
  readonly updated_at: string;
};

/** The public history of a ticket: opened, status changes, staff replies. */
export type SupportTicketEventRow = {
  readonly id: number;
  readonly ticket_id: number;
  readonly at: string;
  readonly kind: string;
  readonly from_status: string | null;
  readonly to_status: string | null;
  readonly note: string;
  readonly by_staff: boolean;
};

export type StaffMemberRow = {
  readonly user_id: string;
  readonly role: string;
  readonly granted_by: string | null;
  readonly granted_at: string;
};

export type StaffAuditRow = {
  readonly id: number;
  readonly at: string;
  readonly actor_id: string | null;
  readonly actor_role: string;
  readonly action: string;
  readonly target_kind: string;
  readonly target_id: string;
  readonly before: Json | null;
  readonly after: Json | null;
};

/** Any JSON value, as PostgREST sends a `jsonb` column. */
export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

type ReadOnlyTable<Row> = {
  Row: Row;
  /** No policy lets a player write these, so the type says so too. */
  Insert: never;
  Update: never;
  Relationships: [];
  ComputedFields: never;
};

type ProfileTable = {
  Row: ProfileRow;
  Insert: {
    id: string;
    display_name?: string;
    handle?: string | null;
    personality?: string | null;
  };
  Update: {
    display_name?: string;
    handle?: string | null;
    personality?: string | null;
  };
  Relationships: [];
  ComputedFields: never;
};

export type SaveStateRow = {
  readonly profile_id: string;
  readonly level: number;
  readonly xp: number;
  readonly day: number;
  readonly district: string | null;
  readonly state: Json;
  readonly updated_at: string;
};

/**
 * The player's own cloud save: they write it, and only theirs (RLS). Level and
 * xp are the server's: a player's write of them is kept out by the database.
 */
type SaveStateTable = {
  Row: SaveStateRow;
  Insert: {
    profile_id: string;
    day: number;
    district?: string | null;
    state: Json;
  };
  Update: { day?: number; district?: string | null; state?: Json };
  Relationships: [];
  ComputedFields: never;
};

type NotificationTable = {
  Row: NotificationRow;
  Insert: never;
  Update: { read_at?: string | null };
  Relationships: [];
  ComputedFields: never;
};

export type Database = {
  __InternalSupabase: { PostgrestVersion: '17.1' };
  public: {
    Tables: {
      profiles: ProfileTable;
      wallets: ReadOnlyTable<WalletRow>;
      ledger: ReadOnlyTable<LedgerRow>;
      inventory: ReadOnlyTable<InventoryRow>;
      shop_items: ReadOnlyTable<ShopItemRow>;
      notifications: NotificationTable;
      streaks: ReadOnlyTable<StreakRow>;
      save_states: SaveStateTable;
      support_tickets: ReadOnlyTable<SupportTicketRow>;
      support_ticket_events: ReadOnlyTable<SupportTicketEventRow>;
      staff_members: ReadOnlyTable<StaffMemberRow>;
      staff_audit_log: ReadOnlyTable<StaffAuditRow>;
    };
    Views: Record<never, never>;
    Functions: {
      buy_item: { Args: { the_item: string }; Returns: TillRow[] };
      sell_item: { Args: { the_item: string }; Returns: TillRow[] };
      send_coin: { Args: { to_profile: string; amount_minor: number }; Returns: number };
      /** Its answer is checked with zod in `lib/streak.ts`. */
      keep_streak_day: { Args: { p_zone_minutes: number }; Returns: unknown };
      submit_support_ticket: {
        Args: { p_kind: string; p_summary: string; p_detail: string; p_context: Json };
        Returns: number;
      };
      staff_me: { Args: Record<string, never>; Returns: Json };
      staff_overview: { Args: Record<string, never>; Returns: Json };
      staff_set_ticket_status: {
        Args: { p_ticket: number; p_status: string; p_note: string };
        Returns: undefined;
      };
      staff_find_players: {
        Args: { p_query: string };
        Returns: {
          id: string;
          handle: string | null;
          display_name: string;
          created_at: string;
          last_seen_at: string | null;
        }[];
      };
      staff_economy_overview: { Args: Record<string, never>; Returns: Json };
      staff_player_ledger: {
        Args: { p_player: string };
        Returns: {
          id: number;
          amount_minor: number;
          reason: string;
          counterparty_id: string | null;
          created_at: string;
        }[];
      };
      staff_list: {
        Args: Record<string, never>;
        Returns: {
          user_id: string;
          role: string;
          handle: string | null;
          display_name: string;
          granted_at: string;
        }[];
      };
      staff_grant_role: { Args: { p_user: string; p_role: string }; Returns: undefined };
      staff_revoke_role: { Args: { p_user: string }; Returns: undefined };
      spin_pool: {
        Args: Record<string, never>;
        Returns: { ord: number; character_id: string; weight: number }[];
      };
      spin_state: { Args: Record<string, never>; Returns: Json };
      spin_begin: { Args: Record<string, never>; Returns: Json };
      spin_reveal: { Args: { p_spin_id: number; p_client_seed: string }; Returns: Json };
      spin_proofs: {
        Args: Record<string, never>;
        Returns: {
          spin_id: number;
          ordinal: number;
          character_id: string;
          commit_hex: string;
          secret_hex: string;
          client_seed_hex: string;
          digest_hex: string;
          revealed_at: string;
        }[];
      };
      copilot_model_enabled: { Args: Record<string, never>; Returns: boolean };
      staff_set_copilot_model: { Args: { p_enabled: boolean; p_reason: string }; Returns: Json };
      staff_copilot_usage: { Args: { p_day?: string }; Returns: Json };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
