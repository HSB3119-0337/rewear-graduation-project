-- =============================================================================
-- REWEAR · Bảng profiles + RLS + trigger tự tạo profile khi signup
-- Chạy nội dung file này trong Supabase Dashboard → SQL Editor
-- =============================================================================

-- 1) Bảng profiles -----------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role text not null default 'customer',
  kyc_status text not null default 'not_submitted',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- updated_at tự cập nhật khi UPDATE
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- 2) Trigger tự tạo profile khi user đăng ký ---------------------------------
-- Đảm bảo profile luôn tồn tại kể cả khi bật email confirmation
-- (lúc đó client chưa có session để insert).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    new.raw_user_meta_data->>'phone'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- 3) RLS ---------------------------------------------------------------------
alter table public.profiles enable row level security;

drop policy if exists "profiles read own" on public.profiles;
create policy "profiles read own"
on public.profiles for select
to authenticated
using (auth.uid() = id);

drop policy if exists "profiles insert own" on public.profiles;
create policy "profiles insert own"
on public.profiles for insert
to authenticated
with check (auth.uid() = id);

drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own"
on public.profiles for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

-- Thêm cột địa chỉ giao nhận (chạy riêng nếu bảng đã tồn tại)
alter table public.profiles add column if not exists delivery_address text;

-- =============================================================================
-- Sau khi chạy xong:
--   - Tại Authentication → URL Configuration:
--       Site URL: https://your-app.vercel.app (hoặc http://localhost:5173 khi dev)
--       Redirect URLs: thêm cả URL Vercel + http://localhost:5173/**
--   - Tại Authentication → Providers → Email:
--       Có thể tạm tắt "Confirm email" để dev nhanh, sau đó bật lại khi production.
-- =============================================================================
