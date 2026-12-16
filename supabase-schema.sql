-- Supabase Postgres schema for Ammachi Kolukattai
-- Run this once in your Supabase project: SQL Editor -> New Query -> Run

create table if not exists public.orders (
  id text primary key,
  customer jsonb not null,
  items jsonb not null,
  subtotal numeric not null,
  delivery_fee numeric not null default 0,
  total numeric not null,
  status text not null default 'Placed',
  created_at bigint not null,
  date_iso text not null,
  history jsonb not null default '[]'::jsonb,
  address text default '',
  landmark text default '',
  location jsonb,
  payment text default 'cod',
  payment_status text default '',
  notes text default ''
);

create index if not exists idx_orders_created_at on public.orders (created_at desc);
create index if not exists idx_orders_status on public.orders (status);

create table if not exists public.offers (
  id text primary key,
  title text not null,
  title_ta text default '',
  description text default '',
  original_price numeric,
  offer_price numeric,
  discount_text text default '',
  image text default 'assets/img/placeholder-combo.jpg',
  validity text default '',
  code text default '',
  status text default 'active'
);

create table if not exists public.categories (
  id text primary key,
  name_ta text default '',
  name_en text not null,
  sort_order int default 1,
  visible boolean default true,
  weekday_rotation boolean default false
);

create table if not exists public.products (
  id text primary key,
  name_ta text default '',
  name_en text not null,
  description text default '',
  price numeric not null,
  category text not null,
  image text default 'assets/img/placeholder-pidi-kolukattai.jpg',
  weekday int,
  stock_default int default 20,
  active boolean default true,
  featured boolean default false
);

create table if not exists public.daily_stock (
  date_iso text not null,
  product_id text not null,
  qty int not null default 0,
  primary key (date_iso, product_id)
);

-- Enable Row Level Security (RLS)
alter table public.orders enable row level security;
alter table public.offers enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.daily_stock enable row level security;

-- Public REST API policies (anon key)
drop policy if exists "Allow anon all orders" on public.orders;
create policy "Allow anon all orders" on public.orders for all using (true) with check (true);

drop policy if exists "Allow anon all offers" on public.offers;
create policy "Allow anon all offers" on public.offers for all using (true) with check (true);

drop policy if exists "Allow anon all categories" on public.categories;
create policy "Allow anon all categories" on public.categories for all using (true) with check (true);

drop policy if exists "Allow anon all products" on public.products;
create policy "Allow anon all products" on public.products for all using (true) with check (true);

drop policy if exists "Allow anon all daily_stock" on public.daily_stock;
create policy "Allow anon all daily_stock" on public.daily_stock for all using (true) with check (true);
