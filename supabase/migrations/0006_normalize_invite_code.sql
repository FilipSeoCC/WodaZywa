-- Two fixes for join_household_via_invite:
--
-- 1. Mobile keyboards auto-capitalize/auto-correct the first character of a
--    text input by default, which can silently mangle hex invite codes typed
--    on a phone. Normalize on comparison (in addition to the client-side fix:
--    autoCapitalize="off" + lowercasing before send).
--
-- 2. Real bug: the function's `returns table (household_id uuid)` OUT
--    parameter is named the same as the household_members.household_id
--    column. PL/pgSQL resolves identifiers against both table columns and
--    OUT parameters, so `on conflict (household_id, user_id)` became
--    ambiguous and every join attempt failed with
--    "column reference household_id is ambiguous". Renaming the OUT
--    parameter removes the collision (the JS caller only checks for an
--    error and never reads the returned value, so this is safe to rename).
create or replace function join_household_via_invite(p_code text, p_display_name text default null)
returns table (joined_household_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_invite household_invites%rowtype;
  v_code text := lower(trim(p_code));
begin
  select * into v_invite from household_invites where lower(code) = v_code for update;

  if v_invite.id is null then
    raise exception 'nieprawidlowy kod zaproszenia';
  end if;

  if v_invite.used_by is not null then
    raise exception 'to zaproszenie zostalo juz wykorzystane';
  end if;

  if v_invite.expires_at < now() then
    raise exception 'zaproszenie wygaslo';
  end if;

  insert into household_members (household_id, user_id, display_name)
    values (v_invite.household_id, auth.uid(), p_display_name)
    on conflict (household_id, user_id) do nothing;

  update household_invites
    set used_by = auth.uid(), used_at = now()
    where id = v_invite.id;

  return query select v_invite.household_id;
end;
$$;
