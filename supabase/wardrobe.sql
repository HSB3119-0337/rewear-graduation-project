-- =============================================================================
-- REWEAR · Bảng subscriptions / rentals / wishlist + RLS
-- Chạy file này sau khi đã chạy supabase/profiles.sql.
-- =============================================================================

-- Yêu cầu: hàm set_updated_at đã tồn tại (đã tạo trong profiles.sql).
-- Nếu chưa, tạo lại:
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- =============================================================================
-- 1) subscriptions: mỗi user chỉ có tối đa 1 gói active
-- =============================================================================
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  plan_id text not null check (plan_id in ('go','pro','premium')),
  used_rentals_this_month int not null default 0 check (used_rentals_this_month >= 0),
  reset_date date not null,
  status text not null default 'Active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists subscriptions_set_updated_at on public.subscriptions;
create trigger subscriptions_set_updated_at
before update on public.subscriptions
for each row execute function public.set_updated_at();

alter table public.subscriptions enable row level security;

drop policy if exists "subscriptions read own" on public.subscriptions;
create policy "subscriptions read own" on public.subscriptions
for select to authenticated using (auth.uid() = user_id);

drop policy if exists "subscriptions insert own" on public.subscriptions;
create policy "subscriptions insert own" on public.subscriptions
for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "subscriptions update own" on public.subscriptions;
create policy "subscriptions update own" on public.subscriptions
for update to authenticated
using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "subscriptions delete own" on public.subscriptions;
create policy "subscriptions delete own" on public.subscriptions
for delete to authenticated using (auth.uid() = user_id);

-- =============================================================================
-- 2) rentals: cả đang thuê và đã trả nằm chung 1 bảng, phân biệt qua status
-- =============================================================================
create table if not exists public.rentals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text,
  product_name text not null,
  product_image text,
  size text not null,
  backup_size text,
  rental_type text not null check (rental_type in ('One-time Rental','Subscription')),
  start_date date not null,
  return_date date not null,
  event_date date,
  price_vnd int,
  second_style_name text,
  status text not null check (status in ('In Use','Returning Soon','Overdue','Returned')),
  returned_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists rentals_user_status_idx
  on public.rentals (user_id, status, created_at desc);

drop trigger if exists rentals_set_updated_at on public.rentals;
create trigger rentals_set_updated_at
before update on public.rentals
for each row execute function public.set_updated_at();

alter table public.rentals enable row level security;

drop policy if exists "rentals read own" on public.rentals;
create policy "rentals read own" on public.rentals
for select to authenticated using (auth.uid() = user_id);

drop policy if exists "rentals insert own" on public.rentals;
create policy "rentals insert own" on public.rentals
for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "rentals update own" on public.rentals;
create policy "rentals update own" on public.rentals
for update to authenticated
using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- =============================================================================
-- 3) wishlist
-- =============================================================================
create table if not exists public.wishlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text,
  product_name text not null,
  product_image text,
  available_sizes text[] not null default '{}',
  status text not null default 'Available',
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create index if not exists wishlist_user_idx
  on public.wishlist (user_id, created_at desc);

alter table public.wishlist enable row level security;

drop policy if exists "wishlist read own" on public.wishlist;
create policy "wishlist read own" on public.wishlist
for select to authenticated using (auth.uid() = user_id);

drop policy if exists "wishlist insert own" on public.wishlist;
create policy "wishlist insert own" on public.wishlist
for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "wishlist delete own" on public.wishlist;
create policy "wishlist delete own" on public.wishlist
for delete to authenticated using (auth.uid() = user_id);

-- =============================================================================
-- Kiểm tra nhanh sau khi chạy:
--   select schemaname, tablename from pg_tables
--   where schemaname='public' and tablename in ('subscriptions','rentals','wishlist');
-- =============================================================================
