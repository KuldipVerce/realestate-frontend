insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
) values (
  'property-images',
  'property-images',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
)
on conflict (id) do update
set
  name = excluded.name,
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

alter table storage.objects enable row level security;

drop policy if exists "Anyone can view property images" on storage.objects;
create policy "Anyone can view property images"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'property-images');

drop policy if exists "Anyone can upload property images" on storage.objects;
create policy "Anyone can upload property images"
  on storage.objects
  for insert
  to anon, authenticated
  with check (bucket_id = 'property-images');
