-- =============================================================================
-- REWEAR · CCCD verification, rental checkout, subscription payments
-- Chạy sau profiles.sql và wardrobe.sql
-- Tạo bucket Storage: Dashboard → Storage → New bucket
--   Name: cccd  |  Public: OFF  |  File size limit phù hợp (ví dụ 5MB)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1) cccd_verifications
-- -----------------------------------------------------------------------------
create table if not exists public.cccd_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null,
  cccd_last4 text not null,
  date_of_birth date not null,
  phone_number text not null,
  cccd_front_path text not null,
  cccd_back_path text not null,
  verification_status text not null default 'pending'
    check (verification_status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists cccd_verifications_user_idx
  on public.cccd_verifications (user_id, created_at desc);

drop trigger if exists cccd_verifications_set_updated_at on public.cccd_verifications;
create trigger cccd_verifications_set_updated_at
before update on public.cccd_verifications
for each row execute function public.set_updated_at();

alter table public.cccd_verifications enable row level security;

drop policy if exists "cccd read own" on public.cccd_verifications;
create policy "cccd read own" on public.cccd_verifications
for select to authenticated using (auth.uid() = user_id);

drop policy if exists "cccd insert own" on public.cccd_verifications;
create policy "cccd insert own" on public.cccd_verifications
for insert to authenticated with check (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 2) Mở rộng rentals — payment + CCCD + order status
-- -----------------------------------------------------------------------------
alter table public.rentals add column if not exists payment_method text;
alter table public.rentals add column if not exists payment_status text default 'pending';
alter table public.rentals add column if not exists cccd_verification_status text;
alter table public.rentals add column if not exists cccd_verification_id uuid references public.cccd_verifications(id);
alter table public.rentals add column if not exists order_status text default 'pending';
alter table public.rentals add column if not exists deposit_vnd int default 0;

-- -----------------------------------------------------------------------------
-- 3) subscription_payments — lịch sử mua / gia hạn gói
-- -----------------------------------------------------------------------------
create table if not exists public.subscription_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id text not null check (plan_id in ('go', 'pro', 'premium')),
  plan_name text not null,
  monthly_limit int not null,
  price_vnd int not null,
  billing_cycle text not null default 'monthly',
  start_date date not null,
  next_reset_date date not null,
  subscription_status text not null default 'active',
  payment_method text not null,
  payment_status text not null default 'pending',
  cccd_verification_id uuid references public.cccd_verifications(id),
  cccd_verification_status text,
  created_at timestamptz not null default now()
);

create index if not exists subscription_payments_user_idx
  on public.subscription_payments (user_id, created_at desc);

alter table public.subscription_payments enable row level security;

drop policy if exists "subscription_payments read own" on public.subscription_payments;
create policy "subscription_payments read own" on public.subscription_payments
for select to authenticated using (auth.uid() = user_id);

drop policy if exists "subscription_payments insert own" on public.subscription_payments;
create policy "subscription_payments insert own" on public.subscription_payments
for insert to authenticated with check (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 4) Storage RLS — bucket private `cccd`
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'cccd',
  'cccd',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set public = false;

drop policy if exists "cccd storage insert own folder" on storage.objects;
create policy "cccd storage insert own folder"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'cccd'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "cccd storage read own folder" on storage.objects;
create policy "cccd storage read own folder"
on storage.objects for select to authenticated
using (
  bucket_id = 'cccd'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "cccd storage update own folder" on storage.objects;
create policy "cccd storage update own folder"
on storage.objects for update to authenticated
using (
  bucket_id = 'cccd'
  and (storage.foldername(name))[1] = auth.uid()::text
);
