-- ==========================================================================
-- AMÁ Beauty — Supabase schema
-- Run this in the Supabase SQL editor (Project -> SQL Editor -> New query).
-- Safe to re-run: uses "create table if not exists".
-- ==========================================================================

create extension if not exists "uuid-ossp";

-- ---------------------------------------------------------------------------
-- Categories
-- ---------------------------------------------------------------------------
create table if not exists categories (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  slug text not null unique,
  image_url text,
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- Products
-- ---------------------------------------------------------------------------
create table if not exists products (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  slug text not null unique,
  description text,
  brand text default 'AMÁ',
  price numeric(10,2) not null,
  compare_at_price numeric(10,2),
  category_id uuid references categories(id) on delete set null,
  images text[] default '{}',           -- storage paths or full URLs
  shades jsonb default '[]',            -- [{ "name": "Rosewood", "hex": "#A2506B" }]
  stock integer not null default 0,
  rating numeric(2,1) default 0,
  reviews_count integer default 0,
  tags text[] default '{}',             -- e.g. {new, bestseller, vegan, fragrance-free}
  is_featured boolean default false,
  created_at timestamptz default now()
);

create index if not exists idx_products_category on products(category_id);
create index if not exists idx_products_slug on products(slug);

-- ---------------------------------------------------------------------------
-- Profiles (extends auth.users)
-- ---------------------------------------------------------------------------
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  phone text,
  created_at timestamptz default now()
);

-- Automatically create a profile row whenever a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, new.raw_user_meta_data->>'full_name', new.email)
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Orders + Order Items
-- ---------------------------------------------------------------------------
create table if not exists orders (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade,
  email text,
  status text not null default 'created', -- created | paid | failed | shipped | delivered | cancelled
  subtotal numeric(10,2) not null default 0,
  shipping numeric(10,2) not null default 0,
  total numeric(10,2) not null default 0,
  currency text not null default 'INR',
  shipping_address jsonb,
  razorpay_order_id text,
  razorpay_payment_id text,
  razorpay_signature text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists order_items (
  id uuid primary key default uuid_generate_v4(),
  order_id uuid references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  product_name text not null,
  shade text,
  price numeric(10,2) not null,
  quantity integer not null default 1,
  image_url text
);

create index if not exists idx_orders_user on orders(user_id);
create index if not exists idx_order_items_order on order_items(order_id);

-- ---------------------------------------------------------------------------
-- Reviews
-- ---------------------------------------------------------------------------
create table if not exists reviews (
  id uuid primary key default uuid_generate_v4(),
  product_id uuid references products(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz default now()
);

create index if not exists idx_reviews_product on reviews(product_id);

-- ---------------------------------------------------------------------------
-- Stock helper — called by the verify-razorpay-payment Edge Function
-- (via the service role, so it safely bypasses RLS) after a successful
-- payment to decrement inventory.
-- ---------------------------------------------------------------------------
create or replace function public.decrement_stock(p_product_id uuid, p_qty integer)
returns void as $$
begin
  update products
  set stock = greatest(stock - p_qty, 0)
  where id = p_product_id;
end;
$$ language plpgsql security definer;

-- ==========================================================================
-- Row Level Security
-- ==========================================================================

alter table categories enable row level security;
alter table products enable row level security;
alter table profiles enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table reviews enable row level security;

-- Public, read-only catalog data
drop policy if exists "categories are publicly readable" on categories;
create policy "categories are publicly readable" on categories for select using (true);

drop policy if exists "products are publicly readable" on products;
create policy "products are publicly readable" on products for select using (true);

drop policy if exists "reviews are publicly readable" on reviews;
create policy "reviews are publicly readable" on reviews for select using (true);

drop policy if exists "signed in users can add reviews" on reviews;
create policy "signed in users can add reviews" on reviews for insert with check (auth.uid() = user_id);

-- Profiles: a user can read/update only their own profile
drop policy if exists "users read own profile" on profiles;
create policy "users read own profile" on profiles for select using (auth.uid() = id);

drop policy if exists "users update own profile" on profiles;
create policy "users update own profile" on profiles for update using (auth.uid() = id);

drop policy if exists "users insert own profile" on profiles;
create policy "users insert own profile" on profiles for insert with check (auth.uid() = id);

-- Orders: a user can read/insert only their own orders.
-- Updates (status/payment fields) are done by Edge Functions using the
-- service role key, which bypasses RLS — the browser can never mark its
-- own order "paid".
drop policy if exists "users read own orders" on orders;
create policy "users read own orders" on orders for select using (auth.uid() = user_id);

drop policy if exists "users insert own orders" on orders;
create policy "users insert own orders" on orders for insert with check (auth.uid() = user_id);

-- Order items: readable/insertable only via the parent order's owner
drop policy if exists "users read own order items" on order_items;
create policy "users read own order items" on order_items for select using (
  exists (select 1 from orders o where o.id = order_items.order_id and o.user_id = auth.uid())
);

drop policy if exists "users insert own order items" on order_items;
create policy "users insert own order items" on order_items for insert with check (
  exists (select 1 from orders o where o.id = order_items.order_id and o.user_id = auth.uid())
);

-- ==========================================================================
-- Sample seed data (safe to delete/edit) — remove the WHERE NOT EXISTS
-- guards if you want to re-seed repeatedly.
-- ==========================================================================

insert into categories (name, slug, image_url)
select * from (values
  ('Skincare', 'skincare', 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?q=80&w=600&auto=format&fit=crop'),
  ('Makeup', 'makeup', 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?q=80&w=600&auto=format&fit=crop'),
  ('Hair', 'hair', 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?q=80&w=600&auto=format&fit=crop'),
  ('Bath & Body', 'bath-body', 'https://images.unsplash.com/photo-1556228720-195a672e8a03?q=80&w=600&auto=format&fit=crop'),
  ('Fragrance', 'fragrance', 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=600&auto=format&fit=crop')
) as v(name, slug, image_url)
where not exists (select 1 from categories c where c.slug = v.slug);

insert into products (name, slug, description, brand, price, compare_at_price, category_id, images, shades, stock, rating, reviews_count, tags, is_featured)
select
  v.name, v.slug, v.description, v.brand, v.price, v.compare_at_price,
  (select id from categories where slug = v.category_slug),
  v.images, v.shades::jsonb, v.stock, v.rating, v.reviews_count, v.tags, v.is_featured
from (values
  ('Rose Clay Cleansing Balm', 'rose-clay-cleansing-balm',
   'A melt-in cleansing balm with rose clay and squalane that lifts makeup and sunscreen without stripping the skin barrier.',
   'AMÁ', 899, 1099, 'skincare',
   array['https://images.unsplash.com/photo-1556228720-195a672e8a03?q=80&w=800&auto=format&fit=crop'],
   '[]', 42, 4.7, 128, array['bestseller','vegan'], true),

  ('Vitamin C Bright Serum', 'vitamin-c-bright-serum',
   '15% stabilized vitamin C with ferulic acid to visibly brighten and even skin tone over 4 weeks.',
   'AMÁ', 1299, null, 'skincare',
   array['https://images.unsplash.com/photo-1620916566398-39f1143ab7be?q=80&w=800&auto=format&fit=crop'],
   '[]', 30, 4.5, 96, array['new','fragrance-free'], true),

  ('Barrier Repair Moisturizer', 'barrier-repair-moisturizer',
   'Ceramide-rich cream that locks in moisture for 48 hours — ideal for sensitive, reactive skin.',
   'AMÁ', 999, null, 'skincare',
   array['https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?q=80&w=800&auto=format&fit=crop'],
   '[]', 55, 4.8, 210, array['bestseller'], true),

  ('Second Skin Foundation', 'second-skin-foundation',
   'Buildable, skin-like coverage with SPF 30. Available in 12 shades to match real skin tones.',
   'AMÁ', 1499, null, 'makeup',
   array['https://images.unsplash.com/photo-1631730359585-38a4935cbec4?q=80&w=800&auto=format&fit=crop'],
   '[{"name":"Shell","hex":"#F1D9C3"},{"name":"Sand","hex":"#E3B98F"},{"name":"Almond","hex":"#C68B5D"},{"name":"Cocoa","hex":"#7A4A2B"}]',
   60, 4.6, 174, array['bestseller','new'], true),

  ('Velvet Matte Lipstick', 'velvet-matte-lipstick',
   'A weightless matte lipstick that lasts through coffee, lunch, and everything after.',
   'AMÁ', 649, 799, 'makeup',
   array['https://images.unsplash.com/photo-1586495777744-4413f21062fa?q=80&w=800&auto=format&fit=crop'],
   '[{"name":"Rosewood","hex":"#A2506B"},{"name":"Terracotta","hex":"#B5674A"},{"name":"Berry","hex":"#7A2E42"},{"name":"Nude Rose","hex":"#C9A9A6"}]',
   80, 4.4, 143, array['bestseller'], true),

  ('Silk Lash Mascara', 'silk-lash-mascara',
   'Fiber-infused formula for length and volume without clumping — flake-free all day.',
   'AMÁ', 549, null, 'makeup',
   array['https://images.unsplash.com/photo-1631214540242-3cd8c4b0b3f3?q=80&w=800&auto=format&fit=crop'],
   '[]', 90, 4.3, 88, array['vegan'], false),

  ('Argan Repair Hair Oil', 'argan-repair-hair-oil',
   'Lightweight argan and jojoba blend that tames frizz and repairs split ends without weighing hair down.',
   'AMÁ', 749, null, 'hair',
   array['https://images.unsplash.com/photo-1519735777090-ec97162dc266?q=80&w=800&auto=format&fit=crop'],
   '[]', 47, 4.6, 112, array['bestseller','vegan'], true),

  ('Volumizing Shampoo Bar', 'volumizing-shampoo-bar',
   'A zero-waste shampoo bar that gives fine hair real volume — one bar equals 3 bottles of liquid shampoo.',
   'AMÁ', 449, null, 'hair',
   array['https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?q=80&w=800&auto=format&fit=crop'],
   '[]', 65, 4.2, 54, array['new','vegan'], false),

  ('Shea Whipped Body Butter', 'shea-whipped-body-butter',
   'Ultra-rich whipped shea butter that absorbs fast and leaves skin soft for 24 hours.',
   'AMÁ', 599, null, 'bath-body',
   array['https://images.unsplash.com/photo-1570194065650-d99fb4ee0e77?q=80&w=800&auto=format&fit=crop'],
   '[]', 70, 4.7, 132, array['bestseller'], false),

  ('Jasmine Bloom Eau de Parfum', 'jasmine-bloom-eau-de-parfum',
   'A warm floral fragrance with jasmine sambac, sandalwood, and a soft amber base.',
   'AMÁ', 2199, 2499, 'fragrance',
   array['https://images.unsplash.com/photo-1541643600914-78b084683601?q=80&w=800&auto=format&fit=crop'],
   '[]', 25, 4.9, 76, array['new'], true)
) as v(name, slug, description, brand, price, compare_at_price, category_slug, images, shades, stock, rating, reviews_count, tags, is_featured)
where not exists (select 1 from products p where p.slug = v.slug);
