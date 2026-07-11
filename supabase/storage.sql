-- ==========================================================================
-- Optional: a Storage bucket for product images you upload yourself.
-- The seed data in schema.sql uses full Unsplash URLs, so this is only
-- needed once you start uploading your own product photos.
-- ==========================================================================

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "product images are publicly readable" on storage.objects;
create policy "product images are publicly readable"
  on storage.objects for select
  using (bucket_id = 'product-images');

-- Only allow authenticated uploads (e.g. from a future admin panel).
-- Adjust or remove this if you'll only ever upload via the Supabase dashboard.
drop policy if exists "authenticated users can upload product images" on storage.objects;
create policy "authenticated users can upload product images"
  on storage.objects for insert
  with check (bucket_id = 'product-images' and auth.role() = 'authenticated');
