-- TheCrockeryClub — Supabase setup helpers
-- The `products` and `orders` tables already exist with the columns this app
-- uses. Run the statements below in the Supabase SQL editor if product photo
-- uploads fail (the `product-images` bucket does not exist yet) or if the
-- anon key cannot read/write rows because of Row Level Security.

-- 1) Public storage bucket for product photos -------------------------------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

-- Allow anyone (anon key) to read uploaded product photos.
drop policy if exists "Public read product images" on storage.objects;
create policy "Public read product images"
  on storage.objects for select
  using (bucket_id = 'product-images');

-- Allow anyone (anon key) to upload product photos from /admin.
drop policy if exists "Anon upload product images" on storage.objects;
create policy "Anon upload product images"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'product-images');

drop policy if exists "Anon update product images" on storage.objects;
create policy "Anon update product images"
  on storage.objects for update
  to anon, authenticated
  using (bucket_id = 'product-images')
  with check (bucket_id = 'product-images');

drop policy if exists "Anon delete product images" on storage.objects;
create policy "Anon delete product images"
  on storage.objects for delete
  to anon, authenticated
  using (bucket_id = 'product-images');

-- 2) Row Level Security policies for the app tables -------------------------
-- Storefront reads products and places orders with the anon key, and the
-- /admin dashboard (password checked in a Server Action) manages rows with
-- the same key. These permissive policies match that small-shop setup.
-- Tighten them before scaling.

alter table public.products enable row level security;
alter table public.orders enable row level security;

drop policy if exists "Public read products" on public.products;
create policy "Public read products"
  on public.products for select
  to anon, authenticated
  using (true);

drop policy if exists "Anon insert products" on public.products;
create policy "Anon insert products"
  on public.products for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Anon update products" on public.products;
create policy "Anon update products"
  on public.products for update
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Anon delete products" on public.products;
create policy "Anon delete products"
  on public.products for delete
  to anon, authenticated
  using (true);

drop policy if exists "Anon insert orders" on public.orders;
create policy "Anon insert orders"
  on public.orders for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Anon read orders" on public.orders;
create policy "Anon read orders"
  on public.orders for select
  to anon, authenticated
  using (true);
