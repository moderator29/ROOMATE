-- ROOMATE: the character spin, decided and stored on the server.
--
-- The founder's ruling (docs/DECISIONS.md, 14 December late night, and
-- docs/design/SPIN.md): one free spin per account, decided on the server so
-- it cannot be rigged, and a re-spin the player can ask for later on the
-- same rule. Random is always free; nothing here takes money.
--
-- The draw is a commit and reveal, the same arithmetic as
-- packages/sim/src/spin/draw.ts:
--
--   1. spin_begin(): the server draws a 256-bit secret and hands back only
--      sha256(secret). A pending spin is kept until it is revealed, so asking
--      again returns the same commitment: there is nothing to grind.
--   2. spin_reveal(id, seed): the player's device adds its own seed. The
--      character is drawFrom(SPIN_ENTRANTS, sha256("secret:seed:account")).
--      The secret is returned with the answer, so anyone can recompute it.
--
-- Rigging closed off here:
--   - the secret is never readable before the reveal (no select on the table,
--     every read is a function that hides it while the spin is pending);
--   - profiles.character_id is written by spin_reveal and nothing else: the
--     player's own update on profiles loses that column;
--   - a re-spin waits seven days after the last reveal (SPIN_RULES in
--     packages/content/src/spin/rules.ts, checked against this file).
--
-- The pool below must equal SPIN_ENTRANTS in packages/content/src/spin/odds.ts
-- row for row, in order: packages/content/src/spin/server.test.ts fails if not.

create table public.character_spins (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  -- 1 is the account's first spin; every re-spin counts up from there.
  ordinal integer not null,
  secret_hex text not null,
  commit_hex text not null,
  client_seed_hex text,
  digest_hex text,
  character_id text,
  created_at timestamptz not null default now(),
  revealed_at timestamptz,
  constraint character_spins_ordinal_positive check (ordinal >= 1),
  constraint character_spins_secret_shape check (secret_hex ~ '^[0-9a-f]{64}$'),
  constraint character_spins_commit_shape check (commit_hex ~ '^[0-9a-f]{64}$'),
  constraint character_spins_seed_shape check (
    client_seed_hex is null or client_seed_hex ~ '^[0-9a-f]{16,64}$'
  ),
  -- Revealed means all of it: the seed, the digest, the character and the time.
  constraint character_spins_revealed_whole check (
    (revealed_at is null and client_seed_hex is null and digest_hex is null and character_id is null)
    or (revealed_at is not null and client_seed_hex is not null and digest_hex is not null
        and character_id is not null)
  ),
  constraint character_spins_ordinal_once unique (user_id, ordinal)
);

comment on table public.character_spins is
  'Every character spin: commitment, seed, digest and outcome. Read only through spin_state and spin_proofs.';

-- One pending spin per account at a time.
create unique index character_spins_one_pending
  on public.character_spins (user_id) where revealed_at is null;

alter table public.character_spins enable row level security;
-- No policies: nobody reads or writes the table directly. The secret of a
-- pending spin would be the answer.

-- The draw order and weights. Order is part of the draw.
create or replace function public.spin_pool()
returns table (ord integer, character_id text, weight integer)
language sql
immutable
set search_path = ''
as $$
  select * from (values
    (1, 'boss', 20),
    (2, 'banker', 20),
    (3, 'influencer', 20),
    (4, 'cryptodegen', 60),
    (5, 'techbro', 60),
    (6, 'gymbro', 60),
    (7, 'nightowl', 60),
    (8, 'musician', 60),
    (9, 'billpayer', 64),
    (10, 'shopkeeper', 64),
    (11, 'cook', 64),
    (12, 'server', 64),
    (13, 'caretaker', 64),
    (14, 'meterreader', 64),
    (15, 'nurse', 64),
    (16, 'rider', 64),
    (17, 'student', 64),
    (18, 'freeloader', 64)
  ) as pool (ord, character_id, weight)
$$;

-- Seven days between a reveal and the next spin.
create or replace function public.spin_respin_wait()
returns interval
language sql
immutable
set search_path = ''
as $$ select interval '7 days' $$;

-- drawFrom: the digest as one number, reduced across the total weight, then
-- the pool walked in order.
create or replace function public.spin_pick(p_digest_hex text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_hex text := lower(p_digest_hex);
  v_number numeric := 0;
  v_total numeric;
  v_landed numeric;
  v_i integer;
  v_entry record;
begin
  if v_hex is null or v_hex !~ '^[0-9a-f]+$' then
    raise exception 'digest must be hexadecimal' using errcode = '22023';
  end if;
  for v_i in 1 .. char_length(v_hex) loop
    v_number := v_number * 16 + (strpos('0123456789abcdef', substr(v_hex, v_i, 1)) - 1);
  end loop;
  select sum(p.weight) into v_total from public.spin_pool() p;
  v_landed := mod(v_number, v_total);
  for v_entry in select p.character_id, p.weight from public.spin_pool() p order by p.ord loop
    if v_landed < v_entry.weight then
      return v_entry.character_id;
    end if;
    v_landed := v_landed - v_entry.weight;
  end loop;
  raise exception 'the draw fell off the end of the pool';
end;
$$;

-- sha256 of text, as lower-case hex.
create or replace function public.spin_sha256(p_text text)
returns text
language sql
immutable
set search_path = ''
as $$ select encode(sha256(convert_to(p_text, 'UTF8')), 'hex') $$;

-- The caller's spin, as the screens and the game server read it. The secret
-- of a pending spin is never in it.
create or replace function public.spin_state()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_last public.character_spins;
  v_pending public.character_spins;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select * into v_last from public.character_spins s
    where s.user_id = v_user and s.revealed_at is not null
    order by s.ordinal desc limit 1;
  select * into v_pending from public.character_spins s
    where s.user_id = v_user and s.revealed_at is null;
  return jsonb_build_object(
    'characterId', v_last.character_id,
    'spins', coalesce(v_last.ordinal, 0),
    'pending', case when v_pending.id is null then null else jsonb_build_object(
      'spinId', v_pending.id, 'ordinal', v_pending.ordinal, 'commit', v_pending.commit_hex) end,
    'nextSpinAt', case when v_last.id is null then null
      else v_last.revealed_at + public.spin_respin_wait() end
  );
end;
$$;

-- Start a spin: the commitment, or the pending one again.
create or replace function public.spin_begin()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_pending public.character_spins;
  v_last public.character_spins;
  v_secret text;
  v_id bigint;
  v_ordinal integer;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  -- One account, one spin at a time; a second call never makes a new secret.
  perform pg_advisory_xact_lock(hashtextextended('spin:' || v_user::text, 0));

  select * into v_pending from public.character_spins s
    where s.user_id = v_user and s.revealed_at is null;
  if v_pending.id is not null then
    return jsonb_build_object('spinId', v_pending.id, 'ordinal', v_pending.ordinal,
      'commit', v_pending.commit_hex);
  end if;

  select * into v_last from public.character_spins s
    where s.user_id = v_user and s.revealed_at is not null
    order by s.ordinal desc limit 1;
  if v_last.id is not null and v_last.revealed_at + public.spin_respin_wait() > now() then
    raise exception 'too soon' using errcode = 'P0001', hint = 'respin_wait',
      detail = to_char((v_last.revealed_at + public.spin_respin_wait()) at time zone 'UTC',
        'YYYY-MM-DD"T"HH24:MI:SS"Z"');
  end if;

  -- 256 bits from the server's strong random source (gen_random_uuid draws
  -- 122 random bits each), folded through sha256 so the secret is uniform hex.
  v_secret := public.spin_sha256(
    gen_random_uuid()::text || gen_random_uuid()::text || gen_random_uuid()::text);
  v_ordinal := coalesce(v_last.ordinal, 0) + 1;

  insert into public.character_spins (user_id, ordinal, secret_hex, commit_hex)
  values (v_user, v_ordinal, v_secret, public.spin_sha256(v_secret))
  returning id into v_id;

  return jsonb_build_object('spinId', v_id, 'ordinal', v_ordinal,
    'commit', public.spin_sha256(v_secret));
end;
$$;

-- Reveal: the player's seed goes in, the character and the whole proof come out.
create or replace function public.spin_reveal(p_spin_id bigint, p_client_seed text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_seed text := lower(regexp_replace(coalesce(p_client_seed, ''), '^0[xX]', ''));
  v_spin public.character_spins;
  v_digest text;
  v_character text;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if v_seed !~ '^[0-9a-f]{16,64}$' then
    raise exception 'seed shape' using errcode = '22023';
  end if;

  select * into v_spin from public.character_spins s
    where s.id = p_spin_id and s.user_id = v_user and s.revealed_at is null
    for update;
  if v_spin.id is null then
    raise exception 'no such spin' using errcode = 'P0002';
  end if;

  v_digest := public.spin_sha256(v_spin.secret_hex || ':' || v_seed || ':' || v_user::text);
  v_character := public.spin_pick(v_digest);

  update public.character_spins
    set client_seed_hex = v_seed, digest_hex = v_digest, character_id = v_character,
        revealed_at = now()
    where id = v_spin.id;
  update public.profiles set character_id = v_character where id = v_user;

  return jsonb_build_object(
    'spinId', v_spin.id,
    'ordinal', v_spin.ordinal,
    'characterId', v_character,
    'commit', v_spin.commit_hex,
    'secret', v_spin.secret_hex,
    'clientSeed', v_seed,
    'accountId', v_user,
    'digest', v_digest
  );
end;
$$;

-- Every revealed spin of the caller's, with everything needed to check it.
create or replace function public.spin_proofs()
returns table (
  spin_id bigint, ordinal integer, character_id text, commit_hex text, secret_hex text,
  client_seed_hex text, digest_hex text, revealed_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  return query
    select s.id, s.ordinal, s.character_id, s.commit_hex, s.secret_hex, s.client_seed_hex,
           s.digest_hex, s.revealed_at
    from public.character_spins s
    where s.user_id = (select auth.uid()) and s.revealed_at is not null
    order by s.ordinal desc;
end;
$$;

-- profiles.character_id is the spin's to write. The player keeps their own
-- name, handle, personality and last-seen time.
revoke update on public.profiles from authenticated, anon;
grant update (handle, display_name, personality, last_seen_at) on public.profiles to authenticated;

revoke all on public.character_spins from anon, authenticated;
revoke execute on function public.spin_pick(text) from public, anon, authenticated;
revoke execute on function public.spin_sha256(text) from public, anon, authenticated;
revoke execute on function public.spin_state() from public, anon;
revoke execute on function public.spin_begin() from public, anon;
revoke execute on function public.spin_reveal(bigint, text) from public, anon;
revoke execute on function public.spin_proofs() from public, anon;
grant execute on function public.spin_pool() to anon, authenticated;
grant execute on function public.spin_respin_wait() to anon, authenticated;
grant execute on function public.spin_state() to authenticated;
grant execute on function public.spin_begin() to authenticated;
grant execute on function public.spin_reveal(bigint, text) to authenticated;
grant execute on function public.spin_proofs() to authenticated;
