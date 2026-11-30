-- PresyoCheck database, step 7: let a signed-in user delete their OWN account

create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Not signed in.';
  end if;
  -- The caller's profile, lists, and items disappear automatically (cascade).
  delete from auth.users where id = (select auth.uid());
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;