-- The server purse (docs/team/purse-contract.md, docs/DECISIONS.md 22 Dec 2026).
--
-- NEVER RUN AGAINST THE HOSTED PROJECT. Written on 22 December 2026 on a
-- machine with no Postgres server, so its author never ran it by hand, and
-- nobody has applied it anywhere a player can reach. The only place it has
-- run is CI, which applies every migration to a throwaway Postgres 16 and
-- runs tools/db/purse.test.sql: that passed on the commit that added this
-- file. A plain Postgres with a stub for Supabase's auth is not Supabase.
-- Apply it to the hosted project only on the user's word, after the test
-- plan at the bottom of this file.
--
-- What it is for. The game server keeps one purse per player: the coins, the
-- ledger, what is owned and worn, the spin. Today it keeps them as files on
-- its own disk (apps/server/src/purse/store.ts, FilePurseStore), which is
-- safe for one server process and no more. These two tables are the same
-- record for many processes: the store's two calls, read and write-if-the-
-- version-matches, become purse_read and purse_write.
--
-- Scale: minor units, 100 to a Coin, the game's own (packages/content
-- money.ts). Not the whole-Coin scale of public.wallets.
--
-- What it does not do. It drops nothing. public.wallets, public.ledger,
-- public.inventory, public.shop_items, buy_item, sell_item, send_coin and
-- character_spins are the older purse and spin; they are left exactly as they
-- are, because dropping a table is not undone by a later migration and the
-- client's account screens still call them. A later migration retires them
-- once nothing reads them.
--
-- ROW LEVEL SECURITY, AND WHY THERE ARE NO POLICIES
--
-- Both tables have row level security switched on and not one policy. With
-- RLS on and no policy, the anon and authenticated roles (every browser, with
-- or without a signed-in player) can read no row and write no row, whatever
-- table privileges they hold; and they are given no table privileges either,
-- so the refusal does not rest on RLS alone.
--
-- A player is not given "read your own purse" here, on purpose:
--   * the row holds the secret of a spin that has been begun and not
--     revealed, which is the answer to the spin;
--   * it holds the hash of a guest's secret;
--   * a guest has no auth.uid() at all, so a policy on auth.uid() could never
--     serve them, and a purse that works one way for accounts and another for
--     guests is two purses.
-- A player reads their purse from the game server (GET /purse, or the room's
-- purse message), which checks who they are and leaves those fields out.
--
-- Who can use them: the two functions below, and nothing else. They are
-- SECURITY DEFINER with an empty search_path, and EXECUTE is revoked from
-- PUBLIC, anon and authenticated and granted to service_role and to
-- roomate_game, a role with no login that exists so the game server can be
-- given a database user of its own instead of the service-role key.
-- WHICH OF THE TWO THE SERVER USES IS NOT DECIDED: docs/DEPLOY.md says the
-- service-role key never goes on the game server's host, so the likely answer
-- is a login role that is a member of roomate_game. That needs the user.

create table public.purses (
  -- 'u_<auth user id>' for an account, 'g_<random>' for a guest.
  player_id text primary key,
  -- Goes up by one on every write. purse_write refuses a stale one.
  version bigint not null,
  opened_at timestamptz not null,
  -- The balance, repeated from the newest ledger line so it can be read and
  -- checked without the ledger.
  balance_minor bigint not null,
  -- The whole record as the game server keeps it, less the ledger lines,
  -- which are rows of purse_ledger: inventory, receipts, flat things, spin,
  -- once keys, debts owed to other purses, the claim flag, a guest's hash.
  body jsonb not null,
  updated_at timestamptz not null default now(),
  constraint purses_player_id_shape check (player_id ~ '^[ug]_[A-Za-z0-9_-]{8,64}$'),
  constraint purses_version_positive check (version >= 1),
  constraint purses_balance_not_negative check (balance_minor >= 0),
  constraint purses_body_is_object check (jsonb_typeof(body) = 'object')
);

comment on table public.purses is
  'One purse per player, kept by the game server. Read and written only through purse_read and purse_write.';

create table public.purse_ledger (
  player_id text not null references public.purses (player_id) on delete cascade,
  -- The simulation's own line number within the wallet: 1, 2, 3.
  txn_id integer not null,
  kind text not null,
  -- Always positive; kind says which way it went.
  amount_minor bigint not null,
  balance_after bigint not null,
  day integer not null,
  minute_of_day integer not null,
  counterparty text not null default '',
  note text not null default '',
  -- The press this line answered, and what it was for.
  intent_id text not null,
  mark_type text not null,
  mark_id text not null,
  mark_count integer not null,
  -- Which line of its intent this is. Almost always 0: one press, one line.
  intent_line integer not null default 0,
  at timestamptz not null,
  primary key (player_id, txn_id),
  constraint purse_ledger_kind check (
    kind in ('earn', 'spend', 'transfer-out', 'transfer-in', 'refund', 'rent', 'bill', 'save', 'unsave')
  ),
  constraint purse_ledger_amount_positive check (amount_minor > 0),
  constraint purse_ledger_balance_not_negative check (balance_after >= 0),
  constraint purse_ledger_txn_positive check (txn_id >= 1),
  -- One press, once, for ever: the rule the file store keeps by looking the
  -- id up, kept here by the database itself.
  constraint purse_ledger_intent_once unique (player_id, intent_id, intent_line)
);

comment on table public.purse_ledger is
  'Every line of every purse''s ledger, with the press it answered. Written only by purse_write.';

alter table public.purses enable row level security;
alter table public.purse_ledger enable row level security;
-- No policies, on purpose: see the header.

revoke all on public.purses from public, anon, authenticated;
revoke all on public.purse_ledger from public, anon, authenticated;

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'roomate_game') then
    create role roomate_game nologin noinherit;
  end if;
end;
$$;

-- One purse as the game server reads it: the row, and every ledger line in
-- order. Null when there is no such purse.
create or replace function public.purse_read(p_player text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'playerId', p.player_id,
    'version', p.version,
    'openedAt', (extract(epoch from p.opened_at) * 1000)::bigint,
    'balanceMinor', p.balance_minor,
    'body', p.body,
    'ledger', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', l.txn_id,
            'kind', l.kind,
            'amountMinor', l.amount_minor,
            'balanceAfter', l.balance_after,
            'day', l.day,
            'minuteOfDay', l.minute_of_day,
            'counterparty', l.counterparty,
            'note', l.note,
            'intentId', l.intent_id,
            'markType', l.mark_type,
            'markId', l.mark_id,
            'markCount', l.mark_count,
            'at', (extract(epoch from l.at) * 1000)::bigint
          )
          order by l.txn_id
        )
        from public.purse_ledger l
        where l.player_id = p.player_id
      ),
      '[]'::jsonb
    )
  )
  from public.purses p
  where p.player_id = p_player
$$;

-- Write a purse if nobody else has written it since it was read.
--
-- p_expected is the version the caller read, or null when there must be no
-- purse yet. p_lines are the ledger's newest lines: at least every line added
-- since that version; lines already stored are skipped. Returns
-- false, having changed nothing, when the stored version is not the expected
-- one: the caller reads again and decides again. Everything happens in the
-- one statement's transaction, so a balance, its lines and what is owned can
-- never be written apart.
create or replace function public.purse_write(
  p_player text,
  p_expected bigint,
  p_version bigint,
  p_opened_at timestamptz,
  p_balance_minor bigint,
  p_body jsonb,
  p_lines jsonb
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rows integer;
  v_last bigint;
  v_line jsonb;
  v_seen jsonb := '{}'::jsonb;
  v_intent text;
  v_n integer;
  v_have integer;
  v_count integer;
begin
  if p_version is null or p_version <> coalesce(p_expected, 0) + 1 then
    raise exception 'a purse is written one version at a time' using errcode = '22023';
  end if;

  if p_expected is null then
    insert into public.purses (player_id, version, opened_at, balance_minor, body)
    values (p_player, p_version, p_opened_at, p_balance_minor, p_body)
    on conflict (player_id) do nothing;
  else
    update public.purses
      set version = p_version,
          balance_minor = p_balance_minor,
          body = p_body,
          updated_at = now()
      where player_id = p_player and version = p_expected;
  end if;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    return false;
  end if;

  -- The caller sends its newest lines, some of which are already here. Only
  -- the ones past the newest stored line are written.
  select coalesce(max(l.txn_id), 0) into v_have
    from public.purse_ledger l
    where l.player_id = p_player;

  for v_line in select * from jsonb_array_elements(coalesce(p_lines, '[]'::jsonb)) loop
    continue when (v_line ->> 'id')::integer <= v_have;
    v_intent := v_line ->> 'intentId';
    -- Lines of one press written in this call are numbered 0, 1, 2 after
    -- whatever that press already has, so a press sent twice collides on
    -- purse_ledger_intent_once and the whole write is undone.
    v_n := coalesce((v_seen ->> v_intent)::integer, 0);
    v_seen := jsonb_set(v_seen, array[v_intent], to_jsonb(v_n + 1));
    insert into public.purse_ledger (
      player_id, txn_id, kind, amount_minor, balance_after, day, minute_of_day,
      counterparty, note, intent_id, mark_type, mark_id, mark_count, intent_line, at
    ) values (
      p_player,
      (v_line ->> 'id')::integer,
      v_line ->> 'kind',
      (v_line ->> 'amountMinor')::bigint,
      (v_line ->> 'balanceAfter')::bigint,
      (v_line ->> 'day')::integer,
      (v_line ->> 'minuteOfDay')::integer,
      coalesce(v_line ->> 'counterparty', ''),
      coalesce(v_line ->> 'note', ''),
      v_intent,
      v_line ->> 'markType',
      v_line ->> 'markId',
      (v_line ->> 'markCount')::integer,
      v_n,
      to_timestamp((v_line ->> 'at')::double precision / 1000)
    );
  end loop;

  -- The ledger has no gaps: lines are numbered 1, 2, 3. A caller that added
  -- more lines than it sent is refused rather than left with a hole.
  select count(*), coalesce(max(l.txn_id), 0) into v_count, v_have
    from public.purse_ledger l
    where l.player_id = p_player;
  if v_count <> v_have then
    raise exception 'a purse''s ledger must have no gaps' using errcode = '23514';
  end if;

  -- The balance on the row must be the balance the newest line states. A
  -- caller that got its arithmetic wrong is refused here, not believed.
  select l.balance_after into v_last
    from public.purse_ledger l
    where l.player_id = p_player
    order by l.txn_id desc
    limit 1;
  if v_last is distinct from p_balance_minor then
    raise exception 'a purse''s balance must be its newest ledger line''s' using errcode = '23514';
  end if;

  return true;
end;
$$;

revoke all on function public.purse_read(text) from public, anon, authenticated;
revoke all on function public.purse_write(text, bigint, bigint, timestamptz, bigint, jsonb, jsonb)
  from public, anon, authenticated;
grant execute on function public.purse_read(text) to service_role, roomate_game;
grant execute on function public.purse_write(text, bigint, bigint, timestamptz, bigint, jsonb, jsonb)
  to service_role, roomate_game;

-- TEST PLAN, for whoever applies this.
--
-- Before applying:
--   1. CI is green on the commit being applied: its database job applies
--      every migration to a fresh Postgres 16 and runs tools/db/purse.test.sql.
--   2. On a Supabase BRANCH or a scratch project, never the live one:
--      `supabase db push` (or paste this file into the SQL editor).
-- On that scratch database, as each role:
--   3. anon and authenticated: `select * from public.purses` and
--      `select * from public.purse_ledger` return no rows and inserts fail;
--      `select public.purse_read('u_...')` fails with permission denied.
--   4. service_role (or a login in roomate_game): purse_write with
--      p_expected null creates a purse; the same call again returns false.
--   5. purse_write with the right p_expected returns true and adds the
--      lines; with a stale p_expected returns false and adds nothing.
--   6. Two sessions write the same purse from the same version at once:
--      exactly one returns true.
--   7. A line with an intent id the purse already has fails with a unique
--      violation and the purse's version is unchanged.
--   8. A balance that is not the newest line's balance_after is refused.
--   9. Run the Supabase advisors (security and performance) and read every
--      finding: RLS on, no policy, is expected here and explained above.
-- After applying to the live project (only on the user's word):
--  10. Point ONE staging game server at it, play a purchase, a gift and a
--      spin, restart the server, and confirm the purse is as it was.
--  11. Only then move the production game server off PURSE_DIR.
-- To undo before any player data is in it:
--   drop function public.purse_write(text, bigint, bigint, timestamptz, bigint, jsonb, jsonb);
--   drop function public.purse_read(text);
--   drop table public.purse_ledger; drop table public.purses;
