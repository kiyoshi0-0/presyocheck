-- PresyoCheck database, step 10: administrator powers

-- 1. Audit log: who changed what, and when
create table public.audit_log (
  id          bigint generated always as identity primary key,
  actor       uuid references auth.users (id) on delete set null,
  action      text not null,
  entity      text not null,
  entity_id   text,
  details     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

create index audit_log_created_idx on public.audit_log (created_at desc);

alter table public.audit_log enable row level security;
revoke all on table public.audit_log from anon, authenticated;
grant select on table public.audit_log to authenticated;

create policy "Admins can read the audit log"
  on public.audit_log for select to authenticated using (public.is_admin());

-- 2. Products: admins may read ALL (including hidden), add, and edit. Nobody can delete.
grant insert (name, brand, size, category_id, description, image_path, is_active)
  on table public.products to authenticated;
grant update (name, brand, size, category_id, description, image_path, is_active)
  on table public.products to authenticated;

create policy "Admins can read all products"
  on public.products for select to authenticated using (public.is_admin());
create policy "Admins can add products"
  on public.products for insert to authenticated with check (public.is_admin());
create policy "Admins can edit products"
  on public.products for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- 3. Categories and stores: admins may edit
grant insert (id, name, emoji, sort_order) on table public.categories to authenticated;
grant update (name, emoji, sort_order) on table public.categories to authenticated;
create policy "Admins can add categories"
  on public.categories for insert to authenticated with check (public.is_admin());
create policy "Admins can edit categories"
  on public.categories for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant update (name, is_active) on table public.stores to authenticated;
create policy "Admins can edit stores"
  on public.stores for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- 4. Admins may read every price and every profile (to review submissions)
create policy "Admins can read all prices"
  on public.prices for select to authenticated using (public.is_admin());
create policy "Admins can read all profiles"
  on public.profiles for select to authenticated using (public.is_admin());

-- 5. A review view: every price with names filled in. Empty for non-admins.
create view public.admin_price_review
with (security_invoker = true) as
select
  p.id,
  p.product_id,
  pr.name   as product_name,
  pr.brand  as product_brand,
  pr.size   as product_size,
  p.store_id,
  s.name    as store_name,
  p.amount,
  p.availability,
  p.observed_at,
  p.source,
  p.status,
  p.is_outdated,
  p.note,
  p.created_at,
  p.verified_at,
  sub.display_name as submitted_by_name,
  ver.display_name as reviewed_by_name,
  (select cp.amount from public.current_prices cp
    where cp.product_id = p.product_id and cp.store_id = p.store_id) as current_amount
from public.prices p
join public.products pr on pr.id = p.product_id
join public.stores s on s.id = p.store_id
left join public.profiles sub on sub.id = p.submitted_by
left join public.profiles ver on ver.id = p.verified_by
where public.is_admin();

revoke all on table public.admin_price_review from anon, authenticated;
grant select on table public.admin_price_review to authenticated;

-- 6. Guarded price actions (each one checks is_admin() first, then writes the audit log)

-- 6a. Add a price you saw yourself (or got from an official source). Saved as verified.
create function public.admin_add_price(
  p_product_id  uuid,
  p_store_id    text,
  p_amount      numeric,
  p_observed_at timestamptz default now(),
  p_source      text default 'admin',
  p_note        text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  if p_source not in ('admin', 'official') then
    raise exception 'The source must be admin or official.';
  end if;
  if p_observed_at > now() + interval '5 minutes' then
    raise exception 'The date seen cannot be in the future.';
  end if;

  insert into public.prices
    (product_id, store_id, amount, availability, observed_at, source, status,
     submitted_by, verified_by, verified_at, note)
  values
    (p_product_id, p_store_id, p_amount, 'available', p_observed_at, p_source, 'verified',
     auth.uid(), auth.uid(), now(), nullif(trim(p_note), ''))
  returning id into new_id;

  insert into public.audit_log (actor, action, entity, entity_id, details)
  values (auth.uid(), 'add_price', 'price', new_id::text,
          jsonb_build_object('product_id', p_product_id, 'store_id', p_store_id,
                             'amount', p_amount, 'observed_at', p_observed_at,
                             'source', p_source));
  return new_id;
end;
$$;

-- 6b. Approve or reject a pending submission. When approving, the amount can be corrected.
create function public.admin_review_price(
  p_id       uuid,
  p_decision text,
  p_amount   numeric default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_amount numeric;
begin
  if not public.is_admin() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  if p_decision not in ('verified', 'rejected') then
    raise exception 'The decision must be verified or rejected.';
  end if;
  if p_decision = 'rejected' and p_amount is not null then
    raise exception 'A rejected price cannot be changed.';
  end if;

  select amount into old_amount
  from public.prices where id = p_id and status = 'pending' for update;
  if not found then
    raise exception 'That submission was not found or has already been reviewed.';
  end if;

  update public.prices
  set status      = p_decision,
      amount      = coalesce(p_amount, amount),
      verified_by = auth.uid(),   -- for a rejection this means "reviewed by"
      verified_at = now()         -- and this means "reviewed at"
  where id = p_id;

  insert into public.audit_log (actor, action, entity, entity_id, details)
  values (auth.uid(),
          case when p_decision = 'verified' then 'verify_price' else 'reject_price' end,
          'price', p_id::text,
          jsonb_build_object('submitted_amount', old_amount,
                             'final_amount', coalesce(p_amount, old_amount)));
end;
$$;

-- 6c. Flag (or un-flag) a verified price as outdated
create function public.admin_set_outdated(p_id uuid, p_outdated boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;

  update public.prices set is_outdated = p_outdated
  where id = p_id and status = 'verified';
  if not found then
    raise exception 'That price was not found, or it is not verified.';
  end if;

  insert into public.audit_log (actor, action, entity, entity_id, details)
  values (auth.uid(),
          case when p_outdated then 'flag_outdated' else 'unflag_outdated' end,
          'price', p_id::text, '{}'::jsonb);
end;
$$;

revoke execute on function public.admin_add_price(uuid, text, numeric, timestamptz, text, text)
  from public, anon;
grant execute on function public.admin_add_price(uuid, text, numeric, timestamptz, text, text)
  to authenticated;
revoke execute on function public.admin_review_price(uuid, text, numeric) from public, anon;
grant execute on function public.admin_review_price(uuid, text, numeric) to authenticated;
revoke execute on function public.admin_set_outdated(uuid, boolean) from public, anon;
grant execute on function public.admin_set_outdated(uuid, boolean) to authenticated;

-- 7. Log every product change automatically
create function public.log_product_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.audit_log (actor, action, entity, entity_id, details)
    values (auth.uid(), 'add_product', 'product', new.id::text, to_jsonb(new));
  elsif to_jsonb(old) is distinct from to_jsonb(new) then
    insert into public.audit_log (actor, action, entity, entity_id, details)
    values (auth.uid(),
            case
              when old.is_active and not new.is_active then 'deactivate_product'
              when not old.is_active and new.is_active then 'reactivate_product'
              else 'edit_product'
            end,
            'product', new.id::text,
            jsonb_build_object('before', to_jsonb(old), 'after', to_jsonb(new)));
  end if;
  return new;
end;
$$;

revoke execute on function public.log_product_change() from public, anon, authenticated;

create trigger products_audit
  after insert or update on public.products
  for each row execute function public.log_product_change();