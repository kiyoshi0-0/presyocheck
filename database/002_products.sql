-- PresyoCheck database, step 2: products

-- 1. The table
create table public.products (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (char_length(name) between 1 and 100),
  brand        text not null check (char_length(brand) between 1 and 60),
  size         text not null check (char_length(size) between 1 and 30),
  category_id  text not null references public.categories (id),
  description  text check (char_length(description) <= 500),
  image_path   text,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now()
);

-- 2. No duplicates: the same name + brand + size (ignoring capital letters) can exist only once.
create unique index products_unique_item
  on public.products (lower(name), lower(brand), lower(size));

-- 3. Speeds up "show me everything in this category".
create index products_category_idx on public.products (category_id);

-- 4. Security: lock the table, then allow signed-in users to READ active products only.
alter table public.products enable row level security;

revoke all on table public.products from anon, authenticated;
grant select on table public.products to authenticated;

create policy "Signed-in users can read active products"
  on public.products for select to authenticated using (is_active);

-- 5. DEVELOPMENT SAMPLE PRODUCTS (names only, no prices). Delete these before launch.
insert into public.products (name, brand, size, category_id) values
  ('Sample Milk',              'Sample Brand',      '1 L',    'dairy'),
  ('Sample Milk',              'Sample Brand',      '500 ml', 'dairy'),
  ('Sample Instant Noodles',   'Sample Brand',      '60 g',   'noodles'),
  ('Sample Bottled Water',     'Sample Brand',      '500 ml', 'beverages'),
  ('Sample Potato Chips',      'Sample Snacks Co.', '60 g',   'snacks'),
  ('Sample Sardines',          'Sample Cannery',    '155 g',  'canned'),
  ('Sample Rice',              'Sample Farms',      '1 kg',   'rice'),
  ('Sample Dishwashing Liquid','Sample Home',       '250 ml', 'household'),
  ('Sample Shampoo Sachet',    'Sample Care',       '12 ml',  'personal-care');