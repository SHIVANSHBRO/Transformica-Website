-- 4 of 4. Run after 01, 02 and 03. Safe to run again.
-- Says who may change the shop, and limits what can be stored.
--
-- After running it, name yourself as an admin (use the email you sign in with):
--
--   insert into public.admins (user_id)
--   select id from auth.users where email = 'your-admin-email'
--   on conflict do nothing;
--
-- Then, in the dashboard: Authentication → Sign In / Providers → turn off
-- "Allow new users to sign up".

-- ─── who may change the shop ───────────────────────────────────────────────
create table if not exists public.admins (
  user_id  uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table public.admins enable row level security;
-- no policies: the list can only be read or changed from the dashboard
revoke all on public.admins from anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ─── products ──────────────────────────────────────────────────────────────
drop policy if exists products_auth_insert on public.products;
drop policy if exists products_auth_update on public.products;
drop policy if exists products_auth_delete on public.products;
drop policy if exists products_admin_insert on public.products;
drop policy if exists products_admin_update on public.products;
drop policy if exists products_admin_delete on public.products;

create policy products_admin_insert on public.products
  for insert to authenticated with check ((select public.is_admin()));
create policy products_admin_update on public.products
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy products_admin_delete on public.products
  for delete to authenticated using ((select public.is_admin()));

-- sensible sizes, and pictures only from secure addresses
-- ("not valid": checked from now on, without rejecting rows already there)
alter table public.products drop constraint if exists products_sizes;
alter table public.products add constraint products_sizes check (
  length(name) <= 120 and length(brand) <= 80 and length(price) <= 40 and length(category) <= 40 and
  coalesce(length(tag), 0) <= 40 and cardinality(flavours) <= 20 and cardinality(benefits) <= 8
) not valid;
alter table public.products drop constraint if exists products_image_https;
alter table public.products add constraint products_image_https check (
  image_url is null or (image_url ~* '^https://' and length(image_url) <= 500)
) not valid;

-- ─── product pictures ──────────────────────────────────────────────────────
-- photos only (no SVG, which can carry scripts), up to 5 MB
update storage.buckets
set file_size_limit = 5242880,
    allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png']
where id = 'product-images';

drop policy if exists product_images_auth_insert on storage.objects;
drop policy if exists product_images_auth_update on storage.objects;
drop policy if exists product_images_auth_delete on storage.objects;
drop policy if exists product_images_admin_insert on storage.objects;
drop policy if exists product_images_admin_update on storage.objects;
drop policy if exists product_images_admin_delete on storage.objects;

create policy product_images_admin_insert on storage.objects
  for insert to authenticated with check (bucket_id = 'product-images' and (select public.is_admin()));
create policy product_images_admin_update on storage.objects
  for update to authenticated using (bucket_id = 'product-images' and (select public.is_admin()))
  with check (bucket_id = 'product-images' and (select public.is_admin()));
create policy product_images_admin_delete on storage.objects
  for delete to authenticated using (bucket_id = 'product-images' and (select public.is_admin()));

-- ─── fitness test results ──────────────────────────────────────────────────
revoke select, update, delete, truncate on public.fitness_results from anon, authenticated;

-- a ceiling on how fast results can arrive (a real busy day is far below it)
create or replace function public.limit_fitness_results()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  -- one at a time, so many requests at once can't slip past the count
  perform pg_advisory_xact_lock(hashtext('fitness_results'));
  if (select count(*) from public.fitness_results where created_at > now() - interval '10 minutes') >= 60
     or (select count(*) from public.fitness_results where created_at > now() - interval '1 day') >= 1500 then
    raise exception 'Too many results just now, please try again later' using errcode = 'P0001';
  end if;
  new.id := gen_random_uuid();
  new.created_at := now();
  return new;
end $$;
revoke all on function public.limit_fitness_results() from public, anon, authenticated;

drop trigger if exists fitness_results_limit on public.fitness_results;
create trigger fitness_results_limit
  before insert on public.fitness_results
  for each row execute function public.limit_fitness_results();
