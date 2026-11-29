-- PresyoCheck database, step 4: profiles

-- 1. The table: one row per account
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  display_name  text not null check (char_length(display_name) between 2 and 40),
  role          text not null default 'user' check (role in ('user', 'admin')),
  created_at    timestamptz not null default now()
);

-- 2. Automatically create a profile when someone signs up
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  chosen text;
begin
  -- Prefer the name typed at registration; fall back to the start of the email.
  chosen := left(trim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), 40);
  if char_length(chosen) < 2 then
    chosen := left(split_part(coalesce(new.email, ''), '@', 1), 40);
  end if;
  if char_length(chosen) < 2 then
    chosen := 'Shopper';
  end if;

  insert into public.profiles (id, display_name) values (new.id, chosen);
  return new;
end;
$$;

-- Only the trigger should run this function. Nobody can call it directly.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. Security
alter table public.profiles enable row level security;

revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
-- Users may change ONLY their display name. They can never change their role.
grant update (display_name) on table public.profiles to authenticated;

create policy "Users can read their own profile"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));