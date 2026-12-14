/**
 * The shape of the ROOMATE database, as the browser is allowed to see it.
 *
 * Trimmed by hand from the project's generated types to the seven tables and
 * three functions the client touches, so the file can be read in one sitting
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
  readonly updated_at: string;
};

/** What `buy_item` and `sell_item` hand back: the only balance that counts. */
export type TillRow = {
  readonly new_balance_minor: number;
  readonly owned_count: number;
};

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
    character_id?: string | null;
    personality?: string | null;
  };
  Update: {
    display_name?: string;
    handle?: string | null;
    character_id?: string | null;
    personality?: string | null;
  };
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
    };
    Views: Record<never, never>;
    Functions: {
      buy_item: { Args: { the_item: string }; Returns: TillRow[] };
      sell_item: { Args: { the_item: string }; Returns: TillRow[] };
      send_coin: { Args: { to_profile: string; amount_minor: number }; Returns: number };
      /** Its answer is checked with zod in `lib/streak.ts`. */
      keep_streak_day: { Args: { p_zone_minutes: number }; Returns: unknown };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
