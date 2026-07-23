-- Actually start using the notifications table: create a "critical_stock"
-- notification whenever a product drops to/below its critical threshold,
-- and auto-resolve it once restocked back above that threshold. Mirrors the
-- shopping-list auto add/remove logic already in apply_stock_change.

create policy "members can mark notifications read" on notifications
  for update using (is_household_member(household_id))
  with check (is_household_member(household_id));

create or replace function sync_critical_notification(
  p_product_id uuid,
  p_household_id uuid,
  p_new_qty integer,
  p_critical_threshold integer
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_new_qty <= p_critical_threshold then
    insert into notifications (household_id, product_id, type)
      select p_household_id, p_product_id, 'critical_stock'
      where not exists (
        select 1 from notifications
        where product_id = p_product_id and type = 'critical_stock' and read_at is null
      );
  else
    update notifications
      set read_at = now()
      where product_id = p_product_id and type = 'critical_stock' and read_at is null;
  end if;
end;
$$;

create or replace function apply_stock_change(
  p_product_id uuid,
  p_delta integer,
  p_type text,
  p_note text default null,
  p_absolute_qty integer default null
)
returns table (new_qty integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_household_id uuid;
  v_old_qty integer;
  v_new_qty integer;
  v_delta integer;
  v_min_threshold integer;
  v_critical_threshold integer;
begin
  select household_id, min_threshold, critical_threshold
    into v_household_id, v_min_threshold, v_critical_threshold
    from products where id = p_product_id;

  if v_household_id is null then
    raise exception 'product not found';
  end if;

  if not is_household_member(v_household_id) then
    raise exception 'not a member of this household';
  end if;

  select current_qty into v_old_qty from product_stock where product_id = p_product_id for update;

  if p_type = 'correction' then
    v_new_qty := greatest(p_absolute_qty, 0);
    v_delta := v_new_qty - v_old_qty;
  else
    v_delta := p_delta;
    v_new_qty := greatest(v_old_qty + v_delta, 0);
  end if;

  update product_stock
    set current_qty = v_new_qty, updated_at = now()
    where product_id = p_product_id;

  insert into stock_operations (product_id, household_id, user_id, type, delta, resulting_qty, note)
    values (p_product_id, v_household_id, auth.uid(), p_type, v_delta, v_new_qty, p_note);

  if v_new_qty <= v_min_threshold then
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

  perform sync_critical_notification(p_product_id, v_household_id, v_new_qty, v_critical_threshold);

  return query select v_new_qty;
end;
$$;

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
  v_critical_threshold integer;
begin
  select household_id, min_threshold, critical_threshold
    into v_household_id, v_min_threshold, v_critical_threshold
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

  perform sync_critical_notification(p_product_id, v_household_id, v_target_qty, v_critical_threshold);

  return query select v_target_qty;
end;
$$;
