-- ROOMATE: the website's early-access list.
--
-- A visitor leaves an email on the landing; api/waitlist.ts (packages/waitlist)
-- mails a link, and the address counts only once that link is opened. The
-- table is closed to every client role: the two functions below are the only
-- way in, and only the service role may call them. Tokens are stored as a
-- sha256 hash, never as sent.

create table public.waitlist (
  id bigint generated always as identity primary key,
  email text not null unique check (email = lower(email) and length(email) <= 254 and email like '%_@_%'),
  source text not null check (source in ('hero', 'early-access', 'footer')),
  token_hash text,
  token_expires_at timestamptz,
  requested_at timestamptz not null default now(),
  request_count integer not null default 1,
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.waitlist enable row level security;
revoke all on public.waitlist from anon, authenticated;

-- Join or ask again. Returns true when a confirmation mail should go out:
-- not for an address already confirmed, and not twice within ten minutes.
create function public.waitlist_request(p_email text, p_token_hash text, p_source text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  row public.waitlist%rowtype;
begin
  select * into row from public.waitlist where email = lower(p_email) for update;
  if not found then
    insert into public.waitlist (email, source, token_hash, token_expires_at)
    values (lower(p_email), p_source, p_token_hash, now() + interval '2 days');
    return true;
  end if;
  if row.confirmed_at is not null then
    return false;
  end if;
  if row.requested_at > now() - interval '10 minutes' then
    return false;
  end if;
  update public.waitlist
     set token_hash = p_token_hash,
         token_expires_at = now() + interval '2 days',
         requested_at = now(),
         request_count = row.request_count + 1
   where id = row.id;
  return true;
end;
$$;

-- Open the link. True once, for a live token; the token is spent either way.
create function public.waitlist_confirm(p_token_hash text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  hit bigint;
begin
  update public.waitlist
     set confirmed_at = coalesce(confirmed_at, now()),
         token_hash = null,
         token_expires_at = null
   where token_hash = p_token_hash
     and token_expires_at > now()
  returning id into hit;
  return hit is not null;
end;
$$;

revoke all on function public.waitlist_request(text, text, text) from public, anon, authenticated;
revoke all on function public.waitlist_confirm(text) from public, anon, authenticated;
grant execute on function public.waitlist_request(text, text, text) to service_role;
grant execute on function public.waitlist_confirm(text) to service_role;
