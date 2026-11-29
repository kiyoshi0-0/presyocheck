-- PresyoCheck database, step 3: prices

-- 1. The table
create table public.prices (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid not null references public.products (id),
  store_id      text not null references public.stores (id),
  amount        numeric(10,2),
  availability  text not null default 'available'
                check (availability in ('available', 'out_of_stock', 'not_sold')),
  observed_at   timestamptz not null default now(),
  source        text not null check (source in ('admin', 'user', 'official')),
  status        text not null default 'pending'
                check (status in ('pending', 'verified', 'rejected')),
  is_outdated   boolean not null default false,
  submitted_by  uuid references auth.users (id) on delete set null,
  verified_by   uuid references auth.users (id) on delete set null,
  verified_at   timestamptz,
  note          text check (char_length(note) <= 100),
  created_at    timestamptz not null default now(),

  constraint prices_amount_range
    check (amount is null or (amount > 0 and amount <= 10000)),
  constraint prices_amount_required
    check (availability <> 'available' or amount is not null),
  constraint prices_verified_has_date
    check (status <> 'verified' or verified_at is not null)
);

-- 2. Indexes: fast lookups, and one pending submission per user per product+store
create index prices_lookup_idx
  on public.prices (product_id, store_id, observed_at desc)
  where status = 'verified';

create unique index prices_one_pending_per_user
  on public.prices (submitted_by, product_id, store_id)
  where status = 'pending' and source = 'user';

-- 3. Trigger: a user may have at most 10 pending submissions
create function public.limit_pending_submissions()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.source = 'user' and new.status = 'pending' then
    if (select count(*) from public.prices
        where submitted_by = new.submitted_by and status = 'pending') >= 10 then
      raise exception 'Too many pending submissions (maximum 10).';
    end if;
  end if;
  return new;
end;
$$;

-- This function is only for the trigger, so nobody should call it directly.
revoke execute on function public.limit_pending_submissions() from public, anon, authenticated;

create trigger prices_limit_pending
  before insert on public.prices
  for each row execute function public.limit_pending_submissions();

-- 4. Security: lock the table, then grant only what is needed
alter table public.prices enable row level security;

revoke all on table public.prices from anon, authenticated;
grant select, delete on table public.prices to authenticated;
-- Users may only fill in these columns when inserting. They can NOT set verified_by,
-- verified_at, or is_outdated.
grant insert (product_id, store_id, amount, availability, observed_at,
              source, status, submitted_by, note)
  on table public.prices to authenticated;

create policy "Read verified prices and own submissions"
  on public.prices for select to authenticated
  using (status = 'verified' or submitted_by = (select auth.uid()));

create policy "Users can submit pending prices"
  on public.prices for insert to authenticated
  with check (
    source = 'user'
    and status = 'pending'
    and submitted_by = (select auth.uid())
    and availability = 'available'
    and amount is not null
    and observed_at between now() - interval '8 days' and now() + interval '5 minutes'
  );

create policy "Users can withdraw own pending submissions"
  on public.prices for delete to authenticated
  using (submitted_by = (select auth.uid()) and source = 'user' and status = 'pending');

-- 5. A view that returns ONE current price per product and store, with freshness worked out
create view public.current_prices
with (security_invoker = true) as
select distinct on (p.product_id, p.store_id)
  p.id,
  p.product_id,
  p.store_id,
  p.amount,
  p.availability,
  p.observed_at,
  p.source,
  p.verified_at,
  case
    when p.is_outdated or p.observed_at < now() - interval '30 days' then 'outdated'
    else 'verified'
  end as display_status
from public.prices p
where p.status = 'verified'
order by p.product_id, p.store_id, p.observed_at desc, p.created_at desc;

revoke all on table public.current_prices from anon, authenticated;
grant select on table public.current_prices to authenticated;

-- 6. DEVELOPMENT SAMPLE PRICES. Invented values for testing. Delete before launch.
insert into public.prices
  (product_id, store_id, amount, observed_at, source, status, verified_at, note)
select p.id, v.store_id, v.amount, now() - make_interval(days => v.days_ago),
       v.source, 'verified', now(), 'DEVELOPMENT SAMPLE'
from (values
  ('Sample Milk',               '1 L',    'dali',         90, 2,  'admin'),
  ('Sample Milk',               '1 L',    'alfamart',     95, 2,  'admin'),
  ('Sample Milk',               '1 L',    'seven_eleven', 105, 0, 'user'),
  ('Sample Instant Noodles',    '60 g',   'dali',         12, 5,  'admin'),
  ('Sample Instant Noodles',    '60 g',   'alfamart',     14, 45, 'admin'),
  ('Sample Bottled Water',      '500 ml', 'dali',         18, 1,  'admin'),
  ('Sample Bottled Water',      '500 ml', 'alfamart',     20, 1,  'admin'),
  ('Sample Bottled Water',      '500 ml', 'seven_eleven', 25, 60, 'admin'),
  ('Sample Milk',               '500 ml', 'dali',         48, 3,  'admin'),
  ('Sample Milk',               '500 ml', 'alfamart',     50, 3,  'admin'),
  ('Sample Milk',               '500 ml', 'seven_eleven', 55, 3,  'admin'),
  ('Sample Potato Chips',       '60 g',   'dali',         25, 4,  'admin'),
  ('Sample Potato Chips',       '60 g',   'alfamart',     28, 0,  'user'),
  ('Sample Potato Chips',       '60 g',   'seven_eleven', 30, 4,  'admin'),
  ('Sample Sardines',           '155 g',  'dali',         22, 6,  'admin'),
  ('Sample Sardines',           '155 g',  'alfamart',     24, 6,  'admin'),
  ('Sample Rice',               '1 kg',   'dali',         52, 2,  'admin'),
  ('Sample Dishwashing Liquid', '250 ml', 'dali',         35, 0,  'user'),
  ('Sample Dishwashing Liquid', '250 ml', 'alfamart',     38, 8,  'admin'),
  ('Sample Dishwashing Liquid', '250 ml', 'seven_eleven', 42, 50, 'admin'),
  ('Sample Shampoo Sachet',     '12 ml',  'dali',         6,  2,  'admin'),
  ('Sample Shampoo Sachet',     '12 ml',  'alfamart',     7,  2,  'admin'),
  ('Sample Shampoo Sachet',     '12 ml',  'seven_eleven', 8,  2,  'admin')
) as v(name, size, store_id, amount, days_ago, source)
join public.products p on p.name = v.name and p.size = v.size;