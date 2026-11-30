-- PresyoCheck database, step 8: account deletion also removes unreviewed submissions

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Not signed in.';
  end if;
  -- Unreviewed submissions are personal data in waiting: remove them.
  -- Reviewed prices stay as anonymous price history (their submitter link is cleared).
  delete from public.prices
    where submitted_by = (select auth.uid()) and status = 'pending';
  -- The profile, lists, and items disappear automatically (cascade).
  delete from auth.users where id = (select auth.uid());
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;