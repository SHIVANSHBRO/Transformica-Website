-- 1 of 4. Run once in the Supabase SQL editor, then run 02, 03 and 04.
-- Creates the products table and the bucket for product pictures. Everyone can
-- read them; nobody can change them until 04_security.sql says who may.

create table if not exists public.products (
  id           text primary key,
  name         text not null,
  brand        text not null,
  price        text not null,
  category     text not null,
  tag          text,
  color        text not null,
  image_url    text,
  flavours     text[] not null default '{}',
  benefits     text[] not null default '{}',
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists products_category_idx on public.products (category);
create index if not exists products_sort_idx on public.products (sort_order);

-- Keep updated_at fresh
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

alter table public.products enable row level security;

drop policy if exists products_public_read on public.products;
create policy products_public_read on public.products
  for select using (true);

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists product_images_public_read on storage.objects;
create policy product_images_public_read on storage.objects
  for select using (bucket_id = 'product-images');
