-- Member removal.
--
-- 1. Removing a member failed with "cannot delete from table
--    chat_read_states because it does not have a replica identity and
--    publishes deletes". The table is in the supabase_realtime publication
--    but has no primary key (its two unique indexes are partial), so Postgres
--    refused every delete, including the cascade from member_profiles.
--    REPLICA IDENTITY FULL lets deletes through and gives Realtime the old
--    row, which the member_id filter in the nav badge needs.
--
-- 2. Removing a member only deleted the profile row. The sign-in account
--    stayed behind, so the person could still sign in and could not request
--    access again with the same email. admin_remove_member() deletes the
--    auth user; the profile and everything hanging off it follow by cascade.

alter table public.chat_read_states replica identity full;

create or replace function public.admin_remove_member(target_member_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only an admin may remove a member' using errcode = '42501';
  end if;
  if target_member_id = auth.uid() then
    raise exception 'An admin cannot remove their own account' using errcode = '42501';
  end if;

  delete from auth.users where id = target_member_id;
  -- A profile whose auth user is already gone (should not happen; belt and braces).
  delete from public.member_profiles where id = target_member_id;
end;
$$;

revoke execute on function public.admin_remove_member(uuid) from public, anon;
grant execute on function public.admin_remove_member(uuid) to authenticated;
