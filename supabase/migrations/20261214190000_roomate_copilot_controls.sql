-- ROOMATE: Nosy's admin controls (docs/design/ADMIN.md §4, Lane 24b).
--
-- Two tools the admin panel needs, both checked on the server:
--
-- * The copilot kill switch. One row in copilot_config says whether the
--   model may answer at all. The copilot route reads it before every model
--   question through copilot_model_enabled(); off means the knowledge
--   layer answers, which needs no model. Only an administrator or a super
--   administrator changes it, through staff_set_copilot_model, with a
--   reason, and the change is in the audit log with before and after.
-- * The per-player usage view. The copilot route writes one row per player
--   per day in copilot_usage: counts and tokens only, never a question or
--   an answer. Only an administrator or a super administrator reads it,
--   through staff_copilot_usage, and the read is logged.
--
-- The route writes usage with the public anon key plus a server secret
-- (COPILOT_USAGE_SECRET in the function's environment). The database keeps
-- only the secret's SHA-256, set once by the project owner in the SQL
-- editor (docs/DEPLOY.md, "Nosy"). Without it, copilot_record_usage refuses,
-- so a browser holding the anon key cannot write or flood usage rows.
--
-- Depends on 20261214170000_roomate_support_and_staff.sql (staff_can,
-- staff_audit, staff_role_of_caller).

-- ---------------------------------------------------------------------------
-- Two more permissions: read and manage the copilot
-- ---------------------------------------------------------------------------

create or replace function public.staff_role_can(p_role text, p_permission text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(case p_permission
    when 'tickets.read' then
      p_role in ('community_manager', 'support', 'moderator', 'admin', 'super_admin')
    when 'tickets.update' then
      p_role in ('community_manager', 'support', 'moderator', 'admin', 'super_admin')
    when 'players.read' then p_role in ('support', 'moderator', 'admin', 'super_admin')
    when 'economy.read' then p_role in ('admin', 'super_admin')
    when 'audit.read' then p_role in ('admin', 'super_admin')
    when 'staff.manage' then p_role in ('admin', 'super_admin')
    when 'copilot.read' then p_role in ('admin', 'super_admin')
    when 'copilot.manage' then p_role in ('admin', 'super_admin')
    else false
  end, false)
$$;

revoke execute on function public.staff_role_can(text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- The kill switch
-- ---------------------------------------------------------------------------

create table public.copilot_config (
  id smallint primary key default 1,
  model_enabled boolean not null default true,
  reason text,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now(),
  constraint copilot_config_one_row check (id = 1),
  constraint copilot_config_reason_len check (reason is null or char_length(reason) between 3 and 200)
);

comment on table public.copilot_config is
  'Whether Nosy may ask the model. One row. Written only by staff_set_copilot_model.';

insert into public.copilot_config (id) values (1);

alter table public.copilot_config enable row level security;

create policy copilot_config_read_staff
  on public.copilot_config for select
  to authenticated
  using ((select public.staff_can('copilot.read')));

-- What the copilot route reads before every model question. A boolean and
-- nothing else, so it is safe to call with the public key. A missing row
-- reads as off.
create or replace function public.copilot_model_enabled()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select c.model_enabled from public.copilot_config c where c.id = 1), false)
$$;

create or replace function public.staff_set_copilot_model(p_enabled boolean, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := btrim(coalesce(p_reason, ''));
  v_before jsonb;
  v_after jsonb;
begin
  if not public.staff_can('copilot.manage') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_enabled is null then
    raise exception 'say on or off' using errcode = '22023';
  end if;
  if char_length(v_reason) not between 3 and 200 then
    raise exception 'a reason of 3 to 200 characters is required' using errcode = '22023';
  end if;

  select jsonb_build_object('modelEnabled', c.model_enabled, 'reason', c.reason)
    into v_before
    from public.copilot_config c
    where c.id = 1
    for update;

  insert into public.copilot_config (id, model_enabled, reason, updated_by, updated_at)
  values (1, p_enabled, v_reason, (select auth.uid()), now())
  on conflict (id) do update
    set model_enabled = excluded.model_enabled,
        reason = excluded.reason,
        updated_by = excluded.updated_by,
        updated_at = excluded.updated_at;

  v_after := jsonb_build_object('modelEnabled', p_enabled, 'reason', v_reason);
  perform public.staff_audit('copilot.model', 'copilot_config', '1', v_before, v_after);
  return v_after;
end;
$$;

-- ---------------------------------------------------------------------------
-- Usage, counts only
-- ---------------------------------------------------------------------------

create table public.copilot_usage (
  player_key text not null,
  day date not null,
  questions integer not null default 0,
  model_questions integer not null default 0,
  fallbacks integer not null default 0,
  input_tokens bigint not null default 0,
  output_tokens bigint not null default 0,
  refused_tools integer not null default 0,
  last_at timestamptz not null default now(),
  primary key (player_key, day),
  constraint copilot_usage_player_key check (player_key ~ '^[A-Za-z0-9_-]{8,64}$')
);

comment on table public.copilot_usage is
  'Nosy questions per anonymous player per UTC day: counts and tokens, never text.';

alter table public.copilot_usage enable row level security;

create index copilot_usage_day on public.copilot_usage (day, questions desc);

-- The server secret's hash. Nobody reads it through the API.
create table public.copilot_server_secret (
  id smallint primary key default 1,
  secret_sha256 text not null,
  constraint copilot_server_secret_one_row check (id = 1),
  constraint copilot_server_secret_hex check (secret_sha256 ~ '^[0-9a-f]{64}$')
);

alter table public.copilot_server_secret enable row level security;

create or replace function public.copilot_record_usage(
  p_secret text,
  p_player text,
  p_model boolean,
  p_fallback boolean,
  p_input_tokens integer,
  p_output_tokens integer,
  p_refused_tools integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hash text;
begin
  select s.secret_sha256 into v_hash from public.copilot_server_secret s where s.id = 1;
  if v_hash is null or p_secret is null
     or encode(sha256(convert_to(p_secret, 'UTF8')), 'hex') <> v_hash then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_player is null or p_player !~ '^[A-Za-z0-9_-]{8,64}$' then
    raise exception 'bad player key' using errcode = '22023';
  end if;
  if p_model is null or p_fallback is null
     or coalesce(p_input_tokens, -1) not between 0 and 1000000
     or coalesce(p_output_tokens, -1) not between 0 and 1000000
     or coalesce(p_refused_tools, -1) not between 0 and 100 then
    raise exception 'bad counts' using errcode = '22023';
  end if;

  insert into public.copilot_usage as u (
    player_key, day, questions, model_questions, fallbacks,
    input_tokens, output_tokens, refused_tools, last_at
  )
  values (
    p_player, (now() at time zone 'utc')::date, 1, case when p_model then 1 else 0 end,
    case when p_fallback then 1 else 0 end, p_input_tokens, p_output_tokens, p_refused_tools, now()
  )
  on conflict (player_key, day) do update
    set questions = u.questions + 1,
        model_questions = u.model_questions + excluded.model_questions,
        fallbacks = u.fallbacks + excluded.fallbacks,
        input_tokens = u.input_tokens + excluded.input_tokens,
        output_tokens = u.output_tokens + excluded.output_tokens,
        refused_tools = u.refused_tools + excluded.refused_tools,
        last_at = excluded.last_at;
end;
$$;

-- The admin panel's per-player view: one UTC day, busiest first, with the
-- kill switch's state, so one call fills the screen. The limits it is read
-- against are COPILOT_ENGINE_TUNING in packages/content.
create or replace function public.staff_copilot_usage(p_day date default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_day date := coalesce(p_day, (now() at time zone 'utc')::date);
  v_result jsonb;
begin
  if not public.staff_can('copilot.read') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'day', v_day,
    'config', (
      select jsonb_build_object(
        'modelEnabled', c.model_enabled, 'reason', c.reason,
        'updatedBy', c.updated_by, 'updatedAt', c.updated_at
      )
      from public.copilot_config c where c.id = 1
    ),
    'totals', (
      select jsonb_build_object(
        'players', count(*),
        'questions', coalesce(sum(u.questions), 0),
        'modelQuestions', coalesce(sum(u.model_questions), 0),
        'inputTokens', coalesce(sum(u.input_tokens), 0),
        'outputTokens', coalesce(sum(u.output_tokens), 0)
      )
      from public.copilot_usage u where u.day = v_day
    ),
    'players', coalesce((
      select jsonb_agg(row_to_json(p) order by p."questions" desc, p."playerKey")
      from (
        select u.player_key as "playerKey", u.questions as "questions",
               u.model_questions as "modelQuestions", u.fallbacks as "fallbacks",
               u.input_tokens as "inputTokens", u.output_tokens as "outputTokens",
               u.refused_tools as "refusedTools", u.last_at as "lastAt"
        from public.copilot_usage u
        where u.day = v_day
        order by u.questions desc, u.player_key
        limit 100
      ) p
    ), '[]'::jsonb)
  ) into v_result;
  perform public.staff_audit('copilot.usage.read', 'copilot_usage', v_day::text, null, null);
  return v_result;
end;
$$;

-- ---------------------------------------------------------------------------
-- Who may call what
-- ---------------------------------------------------------------------------

revoke execute on function public.copilot_model_enabled() from public;
revoke execute on function public.staff_set_copilot_model(boolean, text) from public, anon;
revoke execute on function public.copilot_record_usage(text, text, boolean, boolean, integer, integer, integer) from public;
revoke execute on function public.staff_copilot_usage(date) from public, anon;

grant execute on function public.copilot_model_enabled() to anon, authenticated;
grant execute on function public.copilot_record_usage(text, text, boolean, boolean, integer, integer, integer) to anon;
grant execute on function public.staff_set_copilot_model(boolean, text) to authenticated;
grant execute on function public.staff_copilot_usage(date) to authenticated;

revoke all on public.copilot_config, public.copilot_usage, public.copilot_server_secret from anon;
revoke insert, update, delete, truncate on public.copilot_config from authenticated;
revoke all on public.copilot_usage, public.copilot_server_secret from authenticated;
grant select on public.copilot_config to authenticated;
