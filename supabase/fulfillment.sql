-- =============================================================================
-- REWEAR · Giao nhận đồ (delivery / station pickup)
-- Chạy sau wardrobe.sql
-- =============================================================================

alter table public.rentals add column if not exists delivery_method text
  check (delivery_method is null or delivery_method in ('home_delivery', 'station_pickup'));

alter table public.rentals add column if not exists delivery_address text;
alter table public.rentals add column if not exists station_id text;
alter table public.rentals add column if not exists station_name text;
