-- WodaZywa / "Czy Ninka ma wode?" - initial schema
-- Run this in the Supabase SQL editor (or via `supabase db push`).

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Households
-- ---------------------------------------------------------------------------
create table households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

create table household_members (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text,
  joined_at timestamptz not null default now(),
  unique (household_id, user_id)
);

create table household_invites (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  code text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 8),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '14 days'),
  used_by uuid references auth.users(id),
  used_at timestamptz
);

-- ---------------------------------------------------------------------------
-- Products (current state lives in product_stock, history in stock_operations)
-- ---------------------------------------------------------------------------
create table products (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  name text not null,
  icon text not null default '💧',
  unit text not null default 'sztuka',
  min_threshold integer not null default 4,
  critical_threshold integer not null default 1,
  default_restock_qty integer not null default 6,
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table product_stock (
  product_id uuid primary key references products(id) on delete cascade,
  current_qty integer not null default 0,
  updated_at timestamptz not null default now()
);

create table stock_operations (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  household_id uuid not null references households(id) on delete cascade,
  user_id uuid not null references auth.users(id),
  type text not null check (type in ('increment', 'decrement', 'restock', 'correction')),
  delta integer not null,
  resulting_qty integer not null,
  note text,
  created_at timestamptz not null default now()
);

create table shopping_list_items (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  added_by uuid not null references auth.users(id),
  added_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique (product_id, resolved_at)
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  product_id uuid references products(id) on delete cascade,
  type text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

-- ---------------------------------------------------------------------------
-- Helper: is the current user a member of this household?
-- ---------------------------------------------------------------------------
create or replace function is_household_member(target_household_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from household_members
    where household_id = target_household_id
      and user_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table households enable row level security;
alter table household_members enable row level security;
alter table household_invites enable row level security;
alter table products enable row level security;
alter table product_stock enable row level security;
alter table stock_operations enable row level security;
alter table shopping_list_items enable row level security;
alter table notifications enable row level security;

create policy "members can read their household" on households
  for select using (is_household_member(id));

create policy "authenticated users can create a household" on households
  for insert with check (auth.uid() = created_by);

create policy "members can read membership rows of their household" on household_members
  for select using (is_household_member(household_id));

create policy "users can join a household via server action" on household_members
  for insert with check (auth.uid() = user_id);

create policy "members can read invites of their household" on household_invites
  for select using (is_household_member(household_id));

create policy "members can create invites" on household_invites
  for insert with check (is_household_member(household_id) and auth.uid() = created_by);

create policy "invited users can mark an invite used" on household_invites
  for update using (used_by is null) with check (used_by = auth.uid());

create policy "members can read their products" on products
  for select using (is_household_member(household_id));

create policy "members can manage their products" on products
  for insert with check (is_household_member(household_id));

create policy "members can update their products" on products
  for update using (is_household_member(household_id));

create policy "members can read stock of their products" on product_stock
  for select using (
    exists (select 1 from products p where p.id = product_id and is_household_member(p.household_id))
  );

create policy "members can read operation history" on stock_operations
  for select using (is_household_member(household_id));

create policy "members can read shopping list" on shopping_list_items
  for select using (is_household_member(household_id));

create policy "members can update shopping list" on shopping_list_items
  for update using (is_household_member(household_id));

create policy "members can insert shopping list items" on shopping_list_items
  for insert with check (is_household_member(household_id));

create policy "members can read notifications" on notifications
  for select using (is_household_member(household_id));

-- Note: product_stock and stock_operations are only ever written through the
-- apply_stock_change() RPC below (security definer), never via direct
-- insert/update from the client - so there are no direct insert/update
-- policies for them.

-- ---------------------------------------------------------------------------
-- Atomic stock mutation
--
-- This is the ONLY way stock changes should be written. It runs as a single
-- transaction so two people tapping "-1" at the same time can never lose an
-- update (no read-modify-write race on the client).
-- ---------------------------------------------------------------------------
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
begin
  select household_id into v_household_id from products where id = p_product_id;

  if v_household_id is null then
    raise exception 'product not found';
  end if;

  if not is_household_member(v_household_id) then
    raise exception 'not a member of this household';
  end if;

  -- Lock the stock row so concurrent taps serialize instead of racing.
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

  -- Auto-manage the shopping list based on the min threshold.
  if v_new_qty <= (select min_threshold from products where id = p_product_id) then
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

  return query select v_new_qty;
end;
$$;

-- ---------------------------------------------------------------------------
-- Create a household + first product (water) in one go, and add the creator
-- as its first member.
-- ---------------------------------------------------------------------------
create or replace function create_household(p_name text, p_display_name text default null)
returns table (household_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_household_id uuid;
  v_product_id uuid;
begin
  insert into households (name, created_by) values (p_name, auth.uid())
    returning id into v_household_id;

  insert into household_members (household_id, user_id, display_name)
    values (v_household_id, auth.uid(), p_display_name);

  insert into products (household_id, name, icon, unit, min_threshold, critical_threshold, default_restock_qty)
    values (v_household_id, 'Woda gazowana', '💧', 'butelka', 4, 1, 6)
    returning id into v_product_id;

  insert into product_stock (product_id, current_qty) values (v_product_id, 0);

  return query select v_household_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Join a household via invite code
-- ---------------------------------------------------------------------------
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

  if v_invite.expires_at < now() then
    raise exception 'zaproszenie wygaslo';
  end if;

  insert into household_members (household_id, user_id, display_name)
    values (v_invite.household_id, auth.uid(), p_display_name)
    on conflict (household_id, user_id) do nothing;

  update household_invites
    set used_by = auth.uid(), used_at = now()
    where id = v_invite.id and used_by is null;

  return query select v_invite.household_id;
end;
$$;
