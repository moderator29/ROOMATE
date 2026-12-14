-- ROOMATE: Nosy's per-player limits, shared by every running copy of the
-- copilot route (Lane 24b, docs/TODO.md "Lane 24b" item 10).
--
-- Vercel runs the route as many short-lived copies that share no memory, so
-- a player's "six model questions a minute" counted in memory is six per
-- copy. This moves the count into the row copilot_usage already keeps per
-- player per day: one call takes a model question, atomically, and says
-- ok, rate-limited or budget. The route falls back to its in-memory count
-- only when the database cannot be asked.
--
-- The limits are passed in by the route (they live in packages/content, the
-- one place tuning lives), and the call needs the same server secret as
-- copilot_record_usage, so a browser cannot spend or reset a player's
-- allowance.
--
-- Depends on 20261214190000_roomate_copilot_controls.sql.

alter table public.copilot_usage
  add column model_taken integer not null default 0,
  add column model_minute_start timestamptz,
  add column model_minute_count integer not null default 0;

comment on column public.copilot_usage.model_taken is
  'Model questions allowed today, counted when taken (before the answer).';

-- The secret check, in one place. Not callable through the API.
create or replace function public.copilot_secret_ok(p_secret text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select s.secret_sha256 = encode(sha256(convert_to(p_secret, 'UTF8')), 'hex')
    from public.copilot_server_secret s
    where s.id = 1 and p_secret is not null
  ), false)
$$;

create or replace function public.copilot_take_question(
  p_secret text,
  p_player text,
  p_per_minute integer,
  p_per_day integer,
  p_tokens_per_day bigint,
  p_all_tokens_per_day bigint
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_day date := (now() at time zone 'utc')::date;
  v_minute timestamptz := date_trunc('minute', now());
  v_row public.copilot_usage%rowtype;
  v_all bigint;
begin
  if not public.copilot_secret_ok(p_secret) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_player is null or p_player !~ '^[A-Za-z0-9_-]{8,64}$' then
    raise exception 'bad player key' using errcode = '22023';
  end if;
  if coalesce(p_per_minute, 0) not between 1 and 1000
     or coalesce(p_per_day, 0) not between 1 and 100000
     or coalesce(p_tokens_per_day, 0) not between 1 and 100000000
     or coalesce(p_all_tokens_per_day, 0) not between 1 and 100000000000 then
    raise exception 'bad limits' using errcode = '22023';
  end if;

  insert into public.copilot_usage (player_key, day, questions)
  values (p_player, v_day, 0)
  on conflict (player_key, day) do nothing;

  select * into v_row
    from public.copilot_usage u
    where u.player_key = p_player and u.day = v_day
    for update;

  if v_row.input_tokens + v_row.output_tokens >= p_tokens_per_day then
    return jsonb_build_object('verdict', 'budget', 'retryAfter', 0);
  end if;
  select coalesce(sum(u.input_tokens + u.output_tokens), 0) into v_all
    from public.copilot_usage u where u.day = v_day;
  if v_all >= p_all_tokens_per_day then
    return jsonb_build_object('verdict', 'budget', 'retryAfter', 0);
  end if;
  if v_row.model_taken >= p_per_day then
    return jsonb_build_object(
      'verdict', 'rate-limited',
      'retryAfter', ceil(extract(epoch from (v_day + 1)::timestamp - (now() at time zone 'utc')))::integer
    );
  end if;
  if v_row.model_minute_start = v_minute and v_row.model_minute_count >= p_per_minute then
    return jsonb_build_object(
      'verdict', 'rate-limited',
      'retryAfter', greatest(1, ceil(extract(epoch from v_minute + interval '1 minute' - now()))::integer)
    );
  end if;

  update public.copilot_usage u
    set model_taken = u.model_taken + 1,
        model_minute_count = case when u.model_minute_start = v_minute then u.model_minute_count + 1 else 1 end,
        model_minute_start = v_minute,
        last_at = now()
    where u.player_key = p_player and u.day = v_day;
  return jsonb_build_object('verdict', 'ok', 'retryAfter', 0);
end;
$$;

revoke execute on function public.copilot_secret_ok(text) from public, anon, authenticated;
revoke execute on function public.copilot_take_question(text, text, integer, integer, bigint, bigint) from public;
grant execute on function public.copilot_take_question(text, text, integer, integer, bigint, bigint) to anon;
