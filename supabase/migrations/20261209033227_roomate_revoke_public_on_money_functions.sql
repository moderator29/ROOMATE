-- The three money functions were created after the earlier lockdown migration,
-- so they kept Postgres's default EXECUTE grant to PUBLIC. That let anon reach
-- /rest/v1/rpc/buy_item. Each function already refuses a caller with no
-- auth.uid(), so no Coin could move, but only signed-in players should be able
-- to call them at all.

revoke execute on function public.buy_item(text) from public, anon;
revoke execute on function public.sell_item(text) from public, anon;
revoke execute on function public.send_coin(uuid, bigint) from public, anon;

grant execute on function public.buy_item(text) to authenticated;
grant execute on function public.sell_item(text) to authenticated;
grant execute on function public.send_coin(uuid, bigint) to authenticated;
