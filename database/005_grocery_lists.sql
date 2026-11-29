-- PresyoCheck database, step 5: grocery lists and items

-- 1. Tables
create table public.grocery_lists (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 40),
  created_at  timestamptz not null default now()
);

create index grocery_lists_user_idx on public.grocery_lists (user_id);

create table public.grocery_items (
  id            uuid primary key default gen_random_uuid(),
  list_id       uuid not null references public.grocery_lists (id) on delete cascade,
  product_id    uuid references public.products (id),
  custom_name   text check (char_length(custom_name) between 1 and 60),
  quantity      integer not null default 1 check (quantity between 1 and 99),
  note          text not null default '' check (char_length(note) <= 100),
  purchased     boolean not null default false,
  actual_price  numeric(10,2)
                check (actual_price is null or (actual_price >= 0 and actual_price <= 100000)),
  created_at    timestamptz not null default now(),

  -- exactly one of the two must be filled in
  constraint grocery_items_product_or_custom
    check ((product_id is not null) <> (custom_name is not null))
);

create index grocery_items_list_idx on public.grocery_items (list_id);

-- the same catalog product can appear only once per list
create unique index grocery_items_one_product_per_list
  on public.grocery_items (list_id, product_id)
  where product_id is not null;

-- 2. Limits: at most 20 lists per user, 100 items per list
create function public.limit_lists_per_user()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.grocery_lists where user_id = new.user_id) >= 20 then
    raise exception 'Too many lists (maximum 20).';
  end if;
  return new;
end;
$$;

create function public.limit_items_per_list()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.grocery_items where list_id = new.list_id) >= 100 then
    raise exception 'Too many items in this list (maximum 100).';
  end if;
  return new;
end;
$$;

revoke execute on function public.limit_lists_per_user() from public, anon, authenticated;
revoke execute on function public.limit_items_per_list() from public, anon, authenticated;

create trigger grocery_lists_limit
  before insert on public.grocery_lists
  for each row execute function public.limit_lists_per_user();

create trigger grocery_items_limit
  before insert on public.grocery_items
  for each row execute function public.limit_items_per_list();

-- 3. Security: lock both tables, then grant only what is needed
alter table public.grocery_lists enable row level security;
alter table public.grocery_items enable row level security;

revoke all on table public.grocery_lists from anon, authenticated;
revoke all on table public.grocery_items from anon, authenticated;

grant select, delete on table public.grocery_lists to authenticated;
grant insert (name) on table public.grocery_lists to authenticated;
grant update (name) on table public.grocery_lists to authenticated;

grant select, delete on table public.grocery_items to authenticated;
grant insert (list_id, product_id, custom_name, quantity, note)
  on table public.grocery_items to authenticated;
grant update (quantity, note, purchased, actual_price)
  on table public.grocery_items to authenticated;

-- 4. Policies: lists belong to their owner
create policy "Users can read their own lists"
  on public.grocery_lists for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can create their own lists"
  on public.grocery_lists for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users can rename their own lists"
  on public.grocery_lists for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users can delete their own lists"
  on public.grocery_lists for delete to authenticated
  using (user_id = (select auth.uid()));

-- 5. Policies: items belong to whoever owns the list they are in
create policy "Users can read items in their own lists"
  on public.grocery_items for select to authenticated
  using (exists (select 1 from public.grocery_lists l
                 where l.id = list_id and l.user_id = (select auth.uid())));

create policy "Users can add items to their own lists"
  on public.grocery_items for insert to authenticated
  with check (exists (select 1 from public.grocery_lists l
                      where l.id = list_id and l.user_id = (select auth.uid())));

create policy "Users can edit items in their own lists"
  on public.grocery_items for update to authenticated
  using (exists (select 1 from public.grocery_lists l
                 where l.id = list_id and l.user_id = (select auth.uid())))
  with check (exists (select 1 from public.grocery_lists l
                      where l.id = list_id and l.user_id = (select auth.uid())));

create policy "Users can delete items from their own lists"
  on public.grocery_items for delete to authenticated
  using (exists (select 1 from public.grocery_lists l
                 where l.id = list_id and l.user_id = (select auth.uid())));