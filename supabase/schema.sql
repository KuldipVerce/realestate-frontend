-- Nviraa — Reference Schema (matches live Supabase setup through Step 4)
-- NOTE: For fresh setup / Copilot reference only. Do NOT re-run blindly on production;
-- put future schema changes into separate migration files under supabase/migrations/.

create extension if not exists pgcrypto;
grant usage on schema public to anon, authenticated;

-- =============================================================================
-- 1. User Roles (locked-down RBAC; no client writes)
-- =============================================================================
create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'user')),
  created_at timestamptz not null default now()
);

alter table public.user_roles enable row level security;
revoke all on table public.user_roles from anon, authenticated;
grant select on table public.user_roles to authenticated;

drop policy if exists "Users can read their own role" on public.user_roles;
create policy "Users can read their own role"
  on public.user_roles
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- =============================================================================
-- 2. Private Admin Helper (non-exposed schema to avoid API exposure & recursion)
--    Created after public.user_roles so SQL function validation succeeds.
-- =============================================================================
create schema if not exists private;
revoke all on schema private from public, anon;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke execute on function private.is_admin() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

-- =============================================================================
-- 3. Properties (Buy / Rent / Commercial + Moderation & Lifecycle)
-- =============================================================================
create table if not exists public.properties (
  -- Core fields
  id uuid primary key default gen_random_uuid(),
  title text not null,
  city text not null,
  location text not null,
  "transaction" text not null,
  bedrooms smallint not null,
  area integer not null,
  price text not null,
  price_value numeric not null,
  price_label text not null,
  description text not null,
  amenities text[] not null default '{}'::text[],
  gallery text[] not null,
  tag text not null default 'New listing'::text,
  image text not null,
  image_alt text not null,
  created_at timestamptz not null default now(),
  user_id uuid references auth.users(id) on delete set null default auth.uid(),

  -- Step 3: Buy / Rent / Commercial specs
  property_category text not null default 'residential'
    check (property_category in ('residential', 'commercial')),
  property_type text not null default 'apartment'
    check (property_type in (
      'apartment', 'independent_house', 'villa', 'builder_floor', 'plot',
      'studio', 'farmhouse', 'office', 'shop', 'showroom', 'warehouse',
      'commercial_land'
    )),
  society_name text,
  pincode text
    check (pincode is null or pincode ~ '^[1-9][0-9]{5}$'),
  bathrooms smallint
    check (bathrooms is null or (bathrooms >= 0 and bathrooms <= 30)),
  balconies smallint
    check (balconies is null or (balconies >= 0 and balconies <= 20)),
  carpet_area numeric
    check (carpet_area is null or carpet_area > 0),
  built_up_area numeric
    check (built_up_area is null or built_up_area > 0),
  plot_area numeric
    check (plot_area is null or plot_area > 0),
  area_unit text not null default 'sqft'
    check (area_unit in ('sqft', 'sqyd', 'sqm', 'acre', 'guntha')),
  furnishing text
    check (furnishing is null or furnishing in ('unfurnished', 'semi_furnished', 'fully_furnished')),
  facing text
    check (facing is null or facing in (
      'north', 'south', 'east', 'west',
      'north_east', 'north_west', 'south_east', 'south_west'
    )),
  floor_number smallint
    check (floor_number is null or (floor_number >= -3 and floor_number <= 150)),
  total_floors smallint
    check (total_floors is null or (total_floors >= 0 and total_floors <= 150)),
  property_age text
    check (property_age is null or property_age in (
      'under_construction', '0_1_years', '1_5_years', '5_10_years', '10_plus_years'
    )),
  possession_status text
    check (possession_status is null or possession_status in ('ready_to_move', 'under_construction')),
  possession_date date,
  available_from date,
  ownership_type text
    check (ownership_type is null or ownership_type in (
      'freehold', 'leasehold', 'co_op_society', 'power_of_attorney'
    )),
  covered_parking smallint
    check (covered_parking is null or (covered_parking >= 0 and covered_parking <= 50)),
  open_parking smallint
    check (open_parking is null or (open_parking >= 0 and open_parking <= 50)),
  price_negotiable boolean not null default false,
  security_deposit numeric
    check (security_deposit is null or security_deposit >= 0),
  maintenance_charges numeric
    check (maintenance_charges is null or maintenance_charges >= 0),
  posted_by text not null default 'owner'
    check (posted_by in ('owner', 'broker', 'builder')),
  rera_id text,

  -- Step 4: Lifecycle & Admin Moderation
  listing_status text not null default 'active'
    check (listing_status in ('draft', 'active', 'paused', 'sold', 'rented')),
  moderation_status text not null default 'pending'
    check (moderation_status in ('pending', 'approved', 'rejected')),
  is_verified boolean not null default false,
  moderation_notes text,
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),

  constraint chk_properties_transaction_values
    check ("transaction" in ('Buy', 'Rent')),
  constraint chk_properties_floor_range
    check (floor_number is null or total_floors is null or floor_number <= total_floors)
);

-- Indexes for fast filtering, sorting, and admin moderation
create index if not exists idx_properties_transaction_category
  on public.properties ("transaction", property_category);
create index if not exists idx_properties_city_location
  on public.properties (city, location);
create index if not exists idx_properties_property_type
  on public.properties (property_type);
create index if not exists idx_properties_price_value
  on public.properties (price_value);
create index if not exists idx_properties_bedrooms
  on public.properties (bedrooms);
create index if not exists idx_properties_created_at
  on public.properties (created_at desc);
create index if not exists idx_properties_public_feed
  on public.properties (created_at desc)
  where listing_status = 'active' and moderation_status = 'approved';
create index if not exists idx_properties_moderation_status
  on public.properties (moderation_status, created_at desc);
create index if not exists idx_properties_user_id_status
  on public.properties (user_id, listing_status, moderation_status);

-- Moderation guard trigger (SQL Editor & admins allowed; non-admin users locked)
create or replace function public.enforce_property_moderation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;

  if current_user = 'anon' then
    raise exception 'Authentication required to modify properties';
  end if;

  if current_user = 'authenticated' and not private.is_admin() then
    if tg_op = 'INSERT' then
      new.moderation_status := 'pending';
      new.is_verified := false;
      new.moderation_notes := null;
      new.reviewed_at := null;
      new.reviewed_by := null;
      if lower(btrim(coalesce(new.tag, ''))) = 'verified' then
        new.tag := 'New listing';
      end if;
    elsif tg_op = 'UPDATE' then
      if new.moderation_status is distinct from old.moderation_status
         or new.is_verified is distinct from old.is_verified
         or new.moderation_notes is distinct from old.moderation_notes
         or new.reviewed_at is distinct from old.reviewed_at
         or new.reviewed_by is distinct from old.reviewed_by
         or new.user_id is distinct from old.user_id
         or new.created_at is distinct from old.created_at then
        raise exception 'Only admins can modify moderation, verification, or ownership fields';
      end if;

      if new.tag is distinct from old.tag
         and lower(btrim(coalesce(new.tag, ''))) = 'verified' then
        raise exception 'Only admins can set the Verified tag';
      end if;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_property_moderation on public.properties;
create trigger trg_enforce_property_moderation
  before insert or update on public.properties
  for each row
  execute function public.enforce_property_moderation();

-- Grants & 8 clean RLS policies on public.properties
alter table public.properties enable row level security;
revoke all on table public.properties from anon, authenticated;
grant select on table public.properties to anon, authenticated;
grant insert, update, delete on table public.properties to authenticated;

drop policy if exists "Public can read active approved properties" on public.properties;
create policy "Public can read active approved properties"
  on public.properties
  for select
  to anon, authenticated
  using (listing_status = 'active' and moderation_status = 'approved');

drop policy if exists "Owners can read their own properties" on public.properties;
create policy "Owners can read their own properties"
  on public.properties
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Admins can read all properties" on public.properties;
create policy "Admins can read all properties"
  on public.properties
  for select
  to authenticated
  using ((select private.is_admin()));

drop policy if exists "Authenticated users can post their own properties" on public.properties;
create policy "Authenticated users can post their own properties"
  on public.properties
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own properties" on public.properties;
create policy "Users can update their own properties"
  on public.properties
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Admins can update any property" on public.properties;
create policy "Admins can update any property"
  on public.properties
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "Users can delete their own properties" on public.properties;
create policy "Users can delete their own properties"
  on public.properties
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Admins can delete any property" on public.properties;
create policy "Admins can delete any property"
  on public.properties
  for delete
  to authenticated
  using ((select private.is_admin()));

-- =============================================================================
-- 4. Leads (Buyer / Tenant Inquiries)
-- =============================================================================
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  entry_no bigint generated by default as identity not null unique,
  property_id uuid references public.properties(id) on delete set null,
  property_title text,
  full_name text not null,
  phone text not null,
  email text,
  message text,
  status text not null default 'unverified'
    check (status in ('unverified', 'verified', 'false_lead')),
  admin_notes text,
  verified_at timestamptz,
  verified_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_leads_status on public.leads (status);
create index if not exists idx_leads_created_at on public.leads (created_at desc);
create index if not exists idx_leads_property_id on public.leads (property_id);

alter table public.leads enable row level security;
revoke all on table public.leads from anon, authenticated;
grant insert on table public.leads to anon, authenticated;
grant select, update, delete on table public.leads to authenticated;

drop policy if exists "Anyone can submit a lead" on public.leads;
create policy "Anyone can submit a lead"
  on public.leads
  for insert
  to anon, authenticated
  with check (
    char_length(btrim(property_title)) >= 1
    and char_length(btrim(property_title)) <= 200
    and char_length(btrim(full_name)) >= 1
    and char_length(btrim(full_name)) <= 120
    and char_length(btrim(phone)) >= 7
    and char_length(btrim(phone)) <= 30
    and (
      email is null
      or char_length(btrim(email)) = 0
      or (
        char_length(btrim(email)) >= 3
        and char_length(btrim(email)) <= 254
        and email ~* '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
      )
    )
    and (
      message is null
      or char_length(btrim(message)) <= 4000
    )
    and status = 'unverified'
    and admin_notes is null
    and verified_at is null
    and verified_by is null
  );

drop policy if exists "Admins can view all leads" on public.leads;
create policy "Admins can view all leads"
  on public.leads
  for select
  to authenticated
  using ((select private.is_admin()));

drop policy if exists "Admins can update leads" on public.leads;
create policy "Admins can update leads"
  on public.leads
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "Admins can delete leads" on public.leads;
create policy "Admins can delete leads"
  on public.leads
  for delete
  to authenticated
  using ((select private.is_admin()));

-- =============================================================================
-- 5. Manual Setup Reference (run separately on fresh projects)
-- =============================================================================
-- A) Assign first admin (after signing up in Authentication -> Users):
--    insert into public.user_roles (user_id, role)
--    select id, 'admin' from auth.users where email = 'your-admin-email@example.com'
--    on conflict (user_id) do update set role = 'admin';
--
-- B) Storage bucket: create public bucket 'property-images' in Dashboard -> Storage,
--    then add these 2 policies via Storage -> Policies UI (SQL Editor can raise 42501):
--    1. INSERT ({authenticated}) — "Authenticated users can upload their own property images"
--       WITH CHECK: bucket_id = 'property-images' AND (storage.foldername(name))[1] = ((select auth.uid()))::text
--    2. DELETE ({authenticated}) — "Users can delete their own property images"
--       USING:      bucket_id = 'property-images' AND (storage.foldername(name))[1] = ((select auth.uid()))::text
