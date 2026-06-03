-- =============================================================================
-- REWEAR · Recommendation tables (interactions, preferences, logs) + RLS
-- Chạy sau supabase/profiles.sql và supabase/wardrobe.sql
-- =============================================================================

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
-- 1) product_interactions — views, wishlist, rent, click
-- =============================================================================
create table if not exists public.product_interactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null,
  interaction_type text not null check (
    interaction_type in ('view', 'wishlist', 'rent', 'click')
  ),
  created_at timestamptz not null default now()
);

create index if not exists product_interactions_user_idx
  on public.product_interactions (user_id, created_at desc);

create index if not exists product_interactions_product_type_idx
  on public.product_interactions (product_id, interaction_type, created_at desc);

alter table public.product_interactions enable row level security;

drop policy if exists "product_interactions read own" on public.product_interactions;
create policy "product_interactions read own" on public.product_interactions
for select to authenticated using (auth.uid() = user_id);

drop policy if exists "product_interactions insert own" on public.product_interactions;
create policy "product_interactions insert own" on public.product_interactions
for insert to authenticated with check (auth.uid() = user_id);

-- Service role / backend can read aggregates via service key (bypasses RLS)

-- =============================================================================
-- 2) user_preferences — learned / saved preferences
-- =============================================================================
create table if not exists public.user_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  preferred_categories text[] not null default '{}',
  preferred_colors text[] not null default '{}',
  preferred_sizes text[] not null default '{}',
  preferred_occasions text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists user_preferences_set_updated_at on public.user_preferences;
create trigger user_preferences_set_updated_at
before update on public.user_preferences
for each row execute function public.set_updated_at();

alter table public.user_preferences enable row level security;

drop policy if exists "user_preferences read own" on public.user_preferences;
create policy "user_preferences read own" on public.user_preferences
for select to authenticated using (auth.uid() = user_id);

drop policy if exists "user_preferences insert own" on public.user_preferences;
create policy "user_preferences insert own" on public.user_preferences
for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "user_preferences update own" on public.user_preferences;
create policy "user_preferences update own" on public.user_preferences
for update to authenticated
using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- =============================================================================
-- 3) recommendation_logs — audit / analytics for served recommendations
-- =============================================================================
create table if not exists public.recommendation_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  product_id text not null,
  recommendation_type text not null,
  score numeric(8, 2) not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists recommendation_logs_user_type_idx
  on public.recommendation_logs (user_id, recommendation_type, created_at desc);

alter table public.recommendation_logs enable row level security;

drop policy if exists "recommendation_logs read own" on public.recommendation_logs;
create policy "recommendation_logs read own" on public.recommendation_logs
for select to authenticated using (auth.uid() = user_id);

-- Inserts from client optional; backend uses service role when configured
