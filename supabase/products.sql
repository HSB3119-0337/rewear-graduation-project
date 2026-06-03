-- =============================================================================
-- REWEAR · Bảng products (Supabase — public read)
-- Chạy file này trong Supabase Dashboard → SQL Editor
-- =============================================================================

create table if not exists public.products (
  id           text primary key,
  name         text not null,
  brand        text not null,
  style_key    text not null check (style_key in ('PRO_OFFICE','PRO_EVENT','GO_TRENDY','LOCAL_VIBE')),
  image_url    text not null default '',
  sizes        text[] not null default '{}',
  material     text not null default '',
  condition    text not null default '',
  hygiene_date text not null default '',
  occasion     text[] not null default '{}',
  weather      text[] not null default '{}',
  rent_price   int not null default 0,
  retail_price int not null default 0,
  available    boolean not null default true,
  status       text not null default 'Available'
               check (status in ('Available','Rented','Coming Soon')),
  created_at   timestamptz not null default now()
);

-- Public read (catalog không cần đăng nhập)
alter table public.products enable row level security;

drop policy if exists "products public read" on public.products;
create policy "products public read" on public.products
  for select using (true);

-- Chỉ service_role được insert/update/delete
drop policy if exists "products service write" on public.products;
create policy "products service write" on public.products
  for all to service_role using (true) with check (true);

-- =============================================================================
-- Seed data — 6 sản phẩm mẫu (chỉnh sửa image_url sau khi có ảnh thật)
-- =============================================================================
insert into public.products (id, name, brand, style_key, image_url, sizes, material, condition, hygiene_date, occasion, weather, rent_price, retail_price, available, status)
values
  (
    'lib-silk-blouse',
    'Áo lụa cổ tròn', 'Libé', 'PRO_OFFICE',
    '',
    array['S','M','L'],
    'Lụa tơ tằm 100%', 'Như mới · 95%', '05/05/2026',
    array['Đi làm','Cafe'],
    array['Mùa hè','Mùa nồm'],
    180000, 1450000, true, 'Available'
  ),
  (
    'marc-black-midi',
    'Đầm midi dây mảnh', 'Marc', 'PRO_EVENT',
    '',
    array['XS','S','M'],
    'Crepe cao cấp', 'Như mới · 98%', '06/05/2026',
    array['Dự tiệc cưới','Chụp ảnh kỷ yếu'],
    array['Mùa hè'],
    320000, 2890000, true, 'Available'
  ),
  (
    'dchic-camel-coat',
    'Áo dạ camel cổ ve', 'Dchic', 'PRO_OFFICE',
    '',
    array['S','M','L'],
    'Dạ lông cừu', 'Tốt · 90%', '02/05/2026',
    array['Đi làm'],
    array['Mùa đông'],
    450000, 3990000, true, 'Available'
  ),
  (
    'lib-linen-dress',
    'Đầm linen suông', 'Libé', 'GO_TRENDY',
    '',
    array['S','M'],
    'Linen Bỉ', 'Như mới · 96%', '07/05/2026',
    array['Cafe','Đi làm'],
    array['Mùa hè','Mùa nồm'],
    220000, 1690000, true, 'Available'
  ),
  (
    'marc-pink-slip',
    'Đầm slip lụa hồng', 'Marc', 'PRO_EVENT',
    '',
    array['XS','S'],
    'Lụa satin', 'Như mới · 97%', '04/05/2026',
    array['Dự tiệc cưới','Chụp ảnh kỷ yếu'],
    array['Mùa hè'],
    280000, 2390000, false, 'Rented'
  ),
  (
    'dchic-grey-blazer',
    'Blazer xám tối giản', 'Dchic', 'PRO_OFFICE',
    '',
    array['S','M','L'],
    'Len pha viscose', 'Tốt · 92%', '03/05/2026',
    array['Đi làm'],
    array['Mùa đông','Mùa nồm'],
    260000, 2190000, true, 'Available'
  )
on conflict (id) do nothing;
