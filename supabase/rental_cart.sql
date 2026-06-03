-- =============================================================================
-- REWEAR · Giỏ thuê (rental_cart_items)
-- Chạy sau profiles.sql
-- =============================================================================

create table if not exists public.rental_cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null,
  product_name text not null,
  product_image text,
  rental_type text not null check (rental_type in ('One-time Rental', 'Subscription')),
  selected_size text not null,
  backup_size text,
  event_date date,
  rental_start_date date,
  rental_return_date date,
  price int not null default 0,
  needs_date boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists rental_cart_items_user_idx
  on public.rental_cart_items (user_id, created_at desc);

alter table public.rental_cart_items enable row level security;

drop policy if exists "cart read own" on public.rental_cart_items;
create policy "cart read own" on public.rental_cart_items
for select to authenticated using (auth.uid() = user_id);

drop policy if exists "cart insert own" on public.rental_cart_items;
create policy "cart insert own" on public.rental_cart_items
for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "cart update own" on public.rental_cart_items;
create policy "cart update own" on public.rental_cart_items
for update to authenticated
using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "cart delete own" on public.rental_cart_items;
create policy "cart delete own" on public.rental_cart_items
for delete to authenticated using (auth.uid() = user_id);
