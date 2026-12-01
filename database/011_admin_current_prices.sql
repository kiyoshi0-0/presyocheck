-- PresyoCheck database, step 11: current price per product and store, for admins

create view public.admin_current_prices
with (security_invoker = true) as
select distinct on (p.product_id, p.store_id)
  p.id,
  p.product_id,
  pr.name       as product_name,
  pr.brand      as product_brand,
  pr.size       as product_size,
  pr.is_active  as product_active,
  p.store_id,
  p.amount,
  p.observed_at,
  p.source,
  p.verified_at,
  p.is_outdated as flagged_outdated,
  (p.is_outdated or p.observed_at < now() - interval '30 days') as outdated
from public.prices p
join public.products pr on pr.id = p.product_id
where p.status = 'verified' and public.is_admin()
order by p.product_id, p.store_id, p.observed_at desc, p.created_at desc;

revoke all on table public.admin_current_prices from anon, authenticated;
grant select on table public.admin_current_prices to authenticated;