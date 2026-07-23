-- Security & correctness fixes from code review of commit 6417d5d.
-- Run after 0001-0003. Safe to run once against the already-migrated DB.

-- ---------------------------------------------------------------------------
-- 1 (critical). Remove the policy that let any authenticated user add
-- themselves to ANY household_id they could guess/know, with no invite
-- check at all. Membership must only ever be created by the SECURITY
-- DEFINER functions below (create_household, join_household_via_invite),
-- which run as the table owner and therefore bypass RLS regardless of
-- whether an INSERT policy exists here.
-- ---------------------------------------------------------------------------
drop policy if exists "users can join a household via server action" on household_members;

-- ---------------------------------------------------------------------------
-- 3 (serious). Invite codes were reusable by anyone until expiry, because
-- the function never checked used_by before inserting membership. Fix:
-- reject already-used invites, and widen codes from 8 to 12 hex chars
-- since they're now a real single-use secret.
-- ---------------------------------------------------------------------------
alter table household_invites
  alter column code set default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);

create or replace function join_household_via_invite(p_code text, p_display_name text default null)
returns table (household_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_invite household_invites%rowtype;
begin
  select * into v_invite from household_invites where code = p_code for update;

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

-- ---------------------------------------------------------------------------
-- 4 (serious). "Undo" could undo an undo (state ping-pongs forever), and
-- never touched the auto-managed shopping list. Fix: mark undo operations
-- so a second undo is rejected, and reuse the same shopping-list sync logic
-- apply_stock_change uses.
-- ---------------------------------------------------------------------------
alter table stock_operations add column if not exists is_undo boolean not null default false;

create or replace function undo_last_stock_operation(p_product_id uuid)
returns table (new_qty integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_household_id uuid;
  v_last stock_operations%rowtype;
  v_target_qty integer;
  v_delta integer;
  v_min_threshold integer;
begin
  select household_id, min_threshold into v_household_id, v_min_threshold
    from products where id = p_product_id;

  if v_household_id is null then
    raise exception 'product not found';
  end if;

  if not is_household_member(v_household_id) then
    raise exception 'not a member of this household';
  end if;

  perform 1 from product_stock where product_id = p_product_id for update;

  select * into v_last from stock_operations
    where product_id = p_product_id
    order by created_at desc
    limit 1;

  if v_last.id is null then
    raise exception 'brak operacji do cofniecia';
  end if;

  if v_last.is_undo then
    raise exception 'nie mozna cofnac cofniecia';
  end if;

  v_target_qty := greatest(v_last.resulting_qty - v_last.delta, 0);
  v_delta := v_target_qty - (select current_qty from product_stock where product_id = p_product_id);

  update product_stock
    set current_qty = v_target_qty, updated_at = now()
    where product_id = p_product_id;

  insert into stock_operations (product_id, household_id, user_id, type, delta, resulting_qty, note, is_undo)
    values (p_product_id, v_household_id, auth.uid(), 'correction', v_delta, v_target_qty, 'Cofnięcie ostatniej zmiany', true);

  if v_target_qty <= v_min_threshold then
    insert into shopping_list_items (household_id, product_id, added_by)
      select v_household_id, p_product_id, auth.uid()
      where not exists (
        select 1 from shopping_list_items
        where product_id = p_product_id and resolved_at is null
      );
  else
    update shopping_list_items
      set resolved_at = now()
      where product_id = p_product_id and resolved_at is null;
  end if;

  return query select v_target_qty;
end;
$$;

-- ---------------------------------------------------------------------------
-- 5 (serious). `unique (product_id, resolved_at)` does nothing to stop
-- duplicate ACTIVE entries, because Postgres treats every NULL as distinct.
-- Replace with a partial unique index over active (resolved_at is null) rows.
-- ---------------------------------------------------------------------------
alter table shopping_list_items drop constraint if exists shopping_list_items_product_id_resolved_at_key;

create unique index if not exists shopping_list_items_active_product_idx
  on shopping_list_items (product_id)
  where resolved_at is null;

-- ---------------------------------------------------------------------------
-- 7 (medium). Server/DB-level validation - the HTML form isn't a security
-- boundary since the RPCs can be called directly.
-- ---------------------------------------------------------------------------
alter table products
  add constraint products_name_length check (char_length(trim(name)) between 1 and 60),
  add constraint products_unit_length check (char_length(trim(unit)) between 1 and 30),
  add constraint products_thresholds_valid check (
    min_threshold >= 0
    and critical_threshold >= 0
    and critical_threshold <= min_threshold
    and default_restock_qty > 0
  );

alter table stock_operations
  add constraint stock_operations_delta_sign check (
    (type = 'decrement' and delta <= 0)
    or (type = 'increment' and delta >= 0)
    or (type = 'restock' and delta > 0)
    or (type = 'correction')
  );

alter table households
  add constraint households_name_length check (char_length(trim(name)) between 1 and 60);

-- ---------------------------------------------------------------------------
-- 8 (serious). Shopping list insert/update policies checked household
-- membership but never that added_by matches the caller, nor that the
-- product actually belongs to that household.
-- ---------------------------------------------------------------------------
drop policy if exists "members can insert shopping list items" on shopping_list_items;
create policy "members can insert shopping list items" on shopping_list_items
  for insert with check (
    is_household_member(household_id)
    and added_by = auth.uid()
    and exists (
      select 1 from products p where p.id = product_id and p.household_id = shopping_list_items.household_id
    )
  );

drop policy if exists "members can update shopping list" on shopping_list_items;
create policy "members can update shopping list" on shopping_list_items
  for update using (is_household_member(household_id))
  with check (is_household_member(household_id));
