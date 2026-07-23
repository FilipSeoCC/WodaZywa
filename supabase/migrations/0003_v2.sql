-- v2 additions: undo last operation, manual product management.

-- ---------------------------------------------------------------------------
-- Undo the most recent stock operation for a product.
--
-- Never deletes history (stock_operations stays append-only) - it inserts a
-- new "correction" entry that brings current_qty back to what it was right
-- before the last operation, so the audit trail shows both the mistake and
-- the undo.
-- ---------------------------------------------------------------------------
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
begin
  select household_id into v_household_id from products where id = p_product_id;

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

  v_target_qty := greatest(v_last.resulting_qty - v_last.delta, 0);
  v_delta := v_target_qty - (select current_qty from product_stock where product_id = p_product_id);

  update product_stock
    set current_qty = v_target_qty, updated_at = now()
    where product_id = p_product_id;

  insert into stock_operations (product_id, household_id, user_id, type, delta, resulting_qty, note)
    values (p_product_id, v_household_id, auth.uid(), 'correction', v_delta, v_target_qty, 'Cofnięcie ostatniej zmiany');

  return query select v_target_qty;
end;
$$;

-- ---------------------------------------------------------------------------
-- Create a new product (+ its zeroed stock row) inside an existing household.
-- Needed because product_stock has no direct insert policy - it's only ever
-- written through security-definer functions.
-- ---------------------------------------------------------------------------
create or replace function create_product(
  p_household_id uuid,
  p_name text,
  p_icon text default '📦',
  p_unit text default 'sztuka',
  p_min_threshold integer default 2,
  p_critical_threshold integer default 1,
  p_default_restock_qty integer default 1,
  p_initial_qty integer default 0
)
returns table (product_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_product_id uuid;
begin
  if not is_household_member(p_household_id) then
    raise exception 'not a member of this household';
  end if;

  insert into products (
    household_id, name, icon, unit, min_threshold, critical_threshold, default_restock_qty
  ) values (
    p_household_id, p_name, p_icon, p_unit, p_min_threshold, p_critical_threshold, p_default_restock_qty
  ) returning id into v_product_id;

  insert into product_stock (product_id, current_qty) values (v_product_id, greatest(p_initial_qty, 0));

  return query select v_product_id;
end;
$$;

-- Members may archive/unarchive or edit their own products directly (RLS
-- policy for update on products already exists from 0001).
