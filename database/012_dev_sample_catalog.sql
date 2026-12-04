-- PresyoCheck database, step 12 (DEVELOPMENT ONLY): a larger sample catalog.
-- Names, brands, and sizes are typical grocery items. Which store really sells which item is
-- NOT verified, and EVERY PRICE BELOW IS INVENTED for testing.
-- Safe to run twice: products that already exist are skipped, and their prices are not re-added.

-- 0. Mark the original sample products too, so they can be cleaned up together.
update public.products
set description = 'DEVELOPMENT SAMPLE'
where name like 'Sample %' and description is null;

-- 1. Products and prices in one statement.
with catalog(name, brand, size, category_id, dali, alfamart, seven_eleven) as (
  values
    -- Beverages
    ('Coke Original',            'Coca-Cola',        '1.5 L',     'beverages',     79,  84,  92),
    ('Sprite',                   'Coca-Cola',        '1.5 L',     'beverages',     79,  null, 92),
    ('3-in-1 Coffee Original',   'Nescafé',          '10 x 28 g', 'beverages',     62,  66,  71),
    ('Milo Chocolate Drink',     'Nestlé',           '300 g',     'beverages',     98,  104, null),
    ('Iced Tea Lemon',           'C2',               '500 ml',    'beverages',     24,  26,  30),
    ('Mineral Water',            'Wilkins',          '1 L',       'beverages',     25,  28,  33),
    ('Energy Drink',             'Cobra',            '240 ml',    'beverages',     19,  20,  24),
    ('Pineapple Juice',          'Del Monte',        '1 L',       'beverages',     78,  null, 96),
    -- Snacks
    ('Chippy BBQ',               'Jack ''n Jill',    '110 g',     'snacks',        38,  42,  46),
    ('Piattos Cheese',           'Jack ''n Jill',    '85 g',      'snacks',        34,  37,  42),
    ('Nova Country Cheddar',     'Jack ''n Jill',    '78 g',      'snacks',        33,  36,  null),
    ('SkyFlakes Crackers',       'M.Y. San',         '10 x 25 g', 'snacks',        62,  66,  72),
    ('Fita Crackers',            'Monde Nissin',     '10 x 30 g', 'snacks',        58,  null, 68),
    ('Prawn Crackers',           'Oishi',            '60 g',      'snacks',        17,  19,  22),
    -- Canned goods
    ('Corned Beef',              'Argentina',        '150 g',     'canned',        49,  53,  58),
    ('Sardines in Tomato Sauce', '555',              '155 g',     'canned',        25,  27,  31),
    ('Tuna Flakes in Oil',       'Century Tuna',     '180 g',     'canned',        42,  45,  null),
    ('Pork and Beans',           'Libby''s',         '230 g',     'canned',        36,  39,  44),
    ('Liver Spread',             'Reno',             '85 g',      'canned',        22,  24,  28),
    ('Mackerel in Tomato Sauce', 'Mega',             '155 g',     'canned',        24,  null, 30),
    -- Dairy
    ('Evaporated Milk',          'Alaska',           '370 ml',    'dairy',         41,  44,  49),
    ('Condensed Milk',           'Alaska',           '300 ml',    'dairy',         56,  59,  65),
    ('Powdered Milk Drink',      'Bear Brand',       '320 g',     'dairy',         138, 146, null),
    ('Cheddar Cheese',           'Eden',             '165 g',     'dairy',         65,  69,  76),
    -- Personal care
    ('Bath Soap',                'Safeguard',        '135 g',     'personal-care', 39,  42,  47),
    ('Toothpaste',               'Colgate',          '150 g',     'personal-care', 78,  83,  92),
    ('Anti-Dandruff Shampoo',    'Head & Shoulders', '170 ml',    'personal-care', 128, 135, null),
    ('Roll-on Deodorant',        'Rexona',           '40 ml',     'personal-care', 58,  62,  68),
    ('Toothbrush',               'Oral-B',           '1 pc',      'personal-care', 35,  null, 45),
    -- Household
    ('Powder Detergent',         'Surf',             '500 g',     'household',     49,  52,  58),
    ('Fabric Conditioner',       'Downy',            '320 ml',    'household',     68,  72,  78),
    ('Bleach',                   'Zonrox',           '1 L',       'household',     52,  55,  61),
    ('Liquid Detergent',         'Ariel',            '900 ml',    'household',     135, null, 158),
    -- Frozen foods
    ('Tender Juicy Hotdog',      'Purefoods',        '1 kg',      'frozen',        265, 279, null),
    ('Chicken Nuggets',          'Purefoods',        '200 g',     'frozen',        98,  105, 115),
    ('Ice Cream Tub',            'Magnolia',         '1.4 L',     'frozen',        215, null, 245),
    ('Pork Tocino',              'CDO',              '225 g',     'frozen',        92,  98,  108),
    -- Instant noodles
    ('Pancit Canton Original',   'Lucky Me!',        '80 g',      'noodles',       14,  15,  17),
    ('Instant Mami Chicken',     'Lucky Me!',        '55 g',      'noodles',       12,  13,  15),
    ('Pancit Canton Chilimansi', 'Lucky Me!',        '80 g',      'noodles',       14,  15,  null),
    ('Cup Noodles Seafood',      'Nissin',           '40 g',      'noodles',       24,  26,  29),
    -- Rice and grains
    ('Sinandomeng Rice',         'Generic',          '5 kg',      'rice',          255, null, null),
    ('Instant Oats',             'Quaker',           '800 g',     'rice',          168, 178, null),
    ('Spaghetti Pasta',          'Royal',            '900 g',     'rice',          62,  66,  74),
    -- Condiments
    ('Soy Sauce',                'Silver Swan',      '385 ml',    'condiments',    18,  20,  24),
    ('Cane Vinegar',             'Datu Puti',        '385 ml',    'condiments',    17,  19,  22),
    ('Banana Ketchup',           'UFC',              '320 g',     'condiments',    26,  28,  32),
    ('Fish Sauce',               'Rufina',           '350 ml',    'condiments',    24,  26,  null),
    ('Mayonnaise',               'Lady''s Choice',   '220 ml',    'condiments',    62,  66,  72),
    -- Other grocery items
    ('Cooking Oil',              'Baguio',           '1 L',       'other',         98,  104, 112),
    ('Refined White Sugar',      'Generic',          '1 kg',      'other',         78,  null, null),
    ('Medium Eggs',              'Farm Fresh',       '12 pcs',    'other',         118, 126, null),
    ('Classic White Bread',      'Gardenia',         '600 g',     'other',         null, 68, 74)
),
new_products as (
  insert into public.products (name, brand, size, category_id, description)
  select name, brand, size, category_id, 'DEVELOPMENT SAMPLE' from catalog
  on conflict do nothing
  returning id, name, brand, size
)
insert into public.prices (product_id, store_id, amount, observed_at, source, status, verified_at, note)
select
  np.id,
  x.store_id,
  x.amount,
  -- Most prices are 0 to 11 days old; about one in seven is 33 to 57 days old (so it shows as outdated).
  now() - make_interval(days => (
    case
      when abs(hashtext(c.name || x.store_id)::bigint) % 7 = 0
        then 33 + abs(hashtext(c.size || x.store_id || c.name)::bigint) % 25
      else abs(hashtext(x.store_id || c.name)::bigint) % 12
    end
  )::int),
  'admin',
  'verified',
  now(),
  'DEVELOPMENT SAMPLE'
from new_products np
join catalog c
  on lower(c.name) = lower(np.name) and lower(c.brand) = lower(np.brand) and lower(c.size) = lower(np.size)
cross join lateral (
  values ('dali', c.dali), ('alfamart', c.alfamart), ('seven_eleven', c.seven_eleven)
) as x(store_id, amount)
where x.amount is not null;

-- ------------------------------------------------------------------------------------------
-- CLEANUP: run this ONLY when you want to remove ALL development sample data (before launch).
-- Order matters: lists and prices point at products, so they go first.
--
--   delete from public.grocery_items where product_id in
--     (select id from public.products where description = 'DEVELOPMENT SAMPLE');
--   delete from public.prices where product_id in
--     (select id from public.products where description = 'DEVELOPMENT SAMPLE');
--   delete from public.products where description = 'DEVELOPMENT SAMPLE';
-- ------------------------------------------------------------------------------------------