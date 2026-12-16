-- ROOMATE: accounts, login first (founder, 16 December; docs/DECISIONS.md).
--
-- Sign up with email and password, then a 4-digit code by email; choose a
-- username; sign in with the username or the email; reset a forgotten
-- password with a 4-digit code. The route that does all of it is
-- `api/auth/[action].ts` (engine: `packages/accounts`), and it is the only
-- caller of everything below: every function here is executable by the
-- service role and nobody else, and the code table has no policy at all.
--
-- Written for the founder to apply. Not applied by the lane that wrote it.

-- 1. Usernames live on profiles.handle, the column already meant as "the
--    stable public name". Letters, numbers, underscore and dot, 3 to 20,
--    no dot at either end or twice in a row, at least one letter. The case
--    the player typed is kept for show; uniqueness ignores it.

alter table public.profiles drop constraint if exists profiles_handle_shape;
alter table public.profiles drop constraint if exists profiles_handle_key;

alter table public.profiles add constraint profiles_handle_shape check (
  handle is null
  or (
    handle ~ '^[A-Za-z0-9_.]{3,20}$'
    and handle !~ '(^\.|\.$|\.\.)'
    and handle ~ '[A-Za-z]'
  )
) not valid;
-- `not valid`: checked on every new or changed handle from now on, without
-- failing the migration over a handle written under the older rule. A later
-- `validate constraint` can check the old rows once they are looked at.

create unique index if not exists profiles_handle_lower_key on public.profiles (lower(handle));

comment on column public.profiles.handle is
  'The username. Written only by accounts_claim_username (the account route), unique ignoring case.';

-- A player may no longer write their own handle: the route checks the
-- reserved and unkind lists first, and the database cannot. They keep
-- their display name, personality and last-seen time (20261215020000).
revoke update on public.profiles from authenticated, anon;
grant update (display_name, personality, last_seen_at) on public.profiles to authenticated;

-- 2. The emailed codes. Only ever a keyed hash: the pepper it is keyed with
--    lives in the route's environment, never here. A network address is
--    kept hashed the same way, for the per-address send limit.

create table public.email_codes (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  purpose text not null,
  code_hash text not null,
  salt text not null,
  ip_hash text,
  attempts smallint not null default 0,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  consumed_at timestamptz,
  constraint email_codes_email_lower check (email = lower(email) and char_length(email) <= 254),
  constraint email_codes_purpose check (purpose in ('signup', 'reset', 'reset_grant')),
  constraint email_codes_hash_shape check (code_hash ~ '^[0-9a-f]{64}$'),
  constraint email_codes_attempts check (attempts between 0 and 20)
);

comment on table public.email_codes is
  'Emailed 4-digit codes and reset grants, hashed. Service role only.';

create index email_codes_lookup on public.email_codes (email, purpose, created_at desc);
create index email_codes_by_ip on public.email_codes (ip_hash, created_at desc)
  where ip_hash is not null;

alter table public.email_codes enable row level security;
-- No policies on purpose: nobody but the service role reads or writes it.
revoke all on public.email_codes from public, anon, authenticated;
grant select, insert, update, delete on public.email_codes to service_role;

-- 3. The route's functions.

-- The newest live code for an address and purpose.
create or replace function public.accounts_latest_code(p_email text, p_purpose text)
returns table (
  id uuid,
  code_hash text,
  salt text,
  attempts smallint,
  created_at timestamptz,
  expires_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.code_hash, c.salt, c.attempts, c.created_at, c.expires_at
  from public.email_codes c
  where c.email = lower(p_email)
    and c.purpose = p_purpose
    and c.consumed_at is null
    and c.expires_at > now()
  order by c.created_at desc
  limit 1;
$$;

-- Stores a code, retires every older one for the same address and purpose,
-- and sweeps rows more than a day old so the table stays small.
create or replace function public.accounts_issue_code(
  p_email text,
  p_purpose text,
  p_code_hash text,
  p_salt text,
  p_ip_hash text,
  p_ttl_seconds integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_ttl_seconds < 60 or p_ttl_seconds > 3600 then
    raise exception 'ttl out of range';
  end if;

  delete from public.email_codes where created_at < now() - interval '1 day';

  update public.email_codes
  set consumed_at = now()
  where email = lower(p_email) and purpose = p_purpose and consumed_at is null;

  insert into public.email_codes (email, purpose, code_hash, salt, ip_hash, expires_at)
  values (
    lower(p_email),
    p_purpose,
    p_code_hash,
    p_salt,
    p_ip_hash,
    now() + make_interval(secs => p_ttl_seconds)
  );
end;
$$;

-- Codes sent in the last hour, to this address and from this network address.
create or replace function public.accounts_sends_last_hour(p_email text, p_ip_hash text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'email', (
      select count(*) from public.email_codes
      where email = lower(p_email)
        and purpose in ('signup', 'reset')
        and created_at > now() - interval '1 hour'
    ),
    'ip', (
      select count(*) from public.email_codes
      where ip_hash = p_ip_hash
        and purpose in ('signup', 'reset')
        and created_at > now() - interval '1 hour'
    )
  );
$$;

-- Counts one try against a live code, atomically. The tries so far, or null
-- when the code is used, expired or out of tries.
create or replace function public.accounts_take_attempt(p_id uuid, p_max integer)
returns integer
language sql
security definer
set search_path = ''
as $$
  update public.email_codes
  set attempts = attempts + 1
  where id = p_id
    and consumed_at is null
    and expires_at > now()
    and attempts < p_max
  returning attempts::integer;
$$;

-- Tries taken today on every code for this address and purpose. New codes
-- never buy more guesses at a four-digit number: the route caps this.
create or replace function public.accounts_tries_today(p_email text, p_purpose text)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(attempts), 0)::integer
  from public.email_codes
  where email = lower(p_email)
    and purpose = p_purpose
    and created_at > now() - interval '1 day';
$$;

-- Marks a code used. False when it was already.
create or replace function public.accounts_consume_code(p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.email_codes set consumed_at = now()
  where id = p_id and consumed_at is null;
  return found;
end;
$$;

create or replace function public.accounts_user_id_by_email(p_email text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select u.id from auth.users u where lower(u.email) = lower(p_email) limit 1;
$$;

-- Sign-in by username: the address, for the route only. Never returned to a browser.
create or replace function public.accounts_email_by_username(p_username text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select lower(u.email)
  from public.profiles p
  join auth.users u on u.id = p.id
  where lower(p.handle) = lower(p_username)
  limit 1;
$$;

create or replace function public.accounts_username_of(p_user uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.handle from public.profiles p where p.id = p_user;
$$;

-- Which of these lower-case keys are already somebody's username.
create or replace function public.accounts_usernames_taken(p_keys text[])
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select lower(p.handle)
  from public.profiles p
  where p.handle is not null and lower(p.handle) = any (p_keys);
$$;

-- Gives a player a username: 'ok', 'taken', 'invalid' or 'missing'.
create or replace function public.accounts_claim_username(p_user uuid, p_username text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set handle = p_username where id = p_user;
  if not found then
    return 'missing';
  end if;
  return 'ok';
exception
  when unique_violation then
    return 'taken';
  when check_violation then
    return 'invalid';
end;
$$;

-- After a password reset: every other device is signed out. Deleting the
-- sessions removes their refresh tokens with them.
create or replace function public.accounts_end_sessions(p_user uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.sessions where user_id = p_user;
$$;

-- Nobody but the route.
revoke execute on function public.accounts_latest_code(text, text) from public, anon, authenticated;
revoke execute on function public.accounts_issue_code(text, text, text, text, text, integer) from public, anon, authenticated;
revoke execute on function public.accounts_sends_last_hour(text, text) from public, anon, authenticated;
revoke execute on function public.accounts_take_attempt(uuid, integer) from public, anon, authenticated;
revoke execute on function public.accounts_tries_today(text, text) from public, anon, authenticated;
revoke execute on function public.accounts_consume_code(uuid) from public, anon, authenticated;
revoke execute on function public.accounts_user_id_by_email(text) from public, anon, authenticated;
revoke execute on function public.accounts_email_by_username(text) from public, anon, authenticated;
revoke execute on function public.accounts_username_of(uuid) from public, anon, authenticated;
revoke execute on function public.accounts_usernames_taken(text[]) from public, anon, authenticated;
revoke execute on function public.accounts_claim_username(uuid, text) from public, anon, authenticated;
revoke execute on function public.accounts_end_sessions(uuid) from public, anon, authenticated;

grant execute on function public.accounts_latest_code(text, text) to service_role;
grant execute on function public.accounts_issue_code(text, text, text, text, text, integer) to service_role;
grant execute on function public.accounts_sends_last_hour(text, text) to service_role;
grant execute on function public.accounts_take_attempt(uuid, integer) to service_role;
grant execute on function public.accounts_tries_today(text, text) to service_role;
grant execute on function public.accounts_consume_code(uuid) to service_role;
grant execute on function public.accounts_user_id_by_email(text) to service_role;
grant execute on function public.accounts_email_by_username(text) to service_role;
grant execute on function public.accounts_username_of(uuid) to service_role;
grant execute on function public.accounts_usernames_taken(text[]) to service_role;
grant execute on function public.accounts_claim_username(uuid, text) to service_role;
grant execute on function public.accounts_end_sessions(uuid) to service_role;
