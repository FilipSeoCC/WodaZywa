-- Enable Realtime broadcasts for tables the dashboard needs to live-update on
-- (both domownicy see changes the moment the other one taps a button).
alter publication supabase_realtime add table product_stock;
alter publication supabase_realtime add table stock_operations;
alter publication supabase_realtime add table shopping_list_items;
