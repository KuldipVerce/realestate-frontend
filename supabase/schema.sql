create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  title text not null check (char_length(btrim(title)) between 1 and 100),
  city text not null check (char_length(btrim(city)) between 1 and 60),
  location text not null check (char_length(btrim(location)) between 1 and 100),
  "transaction" text not null check ("transaction" in ('Buy', 'Rent')),
  bedrooms smallint not null check (bedrooms between 0 and 4),
  area integer not null check (area > 0),
  price text not null check (char_length(btrim(price)) > 0),
  price_value numeric(15, 2) not null check (price_value > 0),
  price_label text not null,
  description text not null check (char_length(btrim(description)) between 1 and 2000),
  amenities text[] not null default '{}',
  gallery text[] not null check (cardinality(gallery) > 0),
  tag text not null default 'New listing',
  image text not null check (image ~* '^https?://'),
  image_alt text not null,
  property_category text,
  property_type text,
  society_name text,
  pincode text,
  bathrooms numeric(5, 2),
  balconies smallint,
  carpet_area numeric(12, 2),
  built_up_area numeric(12, 2),
  plot_area numeric(12, 2),
  area_unit text,
  furnishing text,
  facing text,
  floor_number smallint,
  total_floors smallint,
  property_age text,
  possession_status text,
  possession_date date,
  available_from date,
  ownership_type text,
  covered_parking smallint,
  open_parking smallint,
  price_negotiable boolean,
  security_deposit numeric(15, 2),
  maintenance_charges numeric(15, 2),
  posted_by text,
  rera_id text,
  created_at timestamptz not null default now(),
  constraint properties_property_category_check
    check (property_category is null or property_category in ('residential', 'commercial')),
  constraint properties_property_type_check
    check (property_type is null or property_type in (
      'apartment', 'independent_house', 'villa', 'builder_floor', 'plot',
      'studio', 'farmhouse', 'office', 'shop', 'showroom', 'warehouse',
      'commercial_land'
    )),
  constraint properties_property_category_type_check
    check (
      property_category is null
      or property_type is null
      or (property_category = 'residential' and property_type in (
        'apartment', 'independent_house', 'villa', 'builder_floor',
        'plot', 'studio', 'farmhouse'
      ))
      or (property_category = 'commercial' and property_type in (
        'office', 'shop', 'showroom', 'warehouse', 'commercial_land'
      ))
    ),
  constraint properties_society_name_check
    check (society_name is null or char_length(btrim(society_name)) <= 120),
  constraint properties_pincode_check
    check (pincode is null or pincode ~ '^[1-9][0-9]{5}$'),
  constraint properties_bathrooms_check
    check (bathrooms is null or bathrooms >= 0),
  constraint properties_balconies_check
    check (balconies is null or balconies >= 0),
  constraint properties_carpet_area_check
    check (carpet_area is null or carpet_area > 0),
  constraint properties_built_up_area_check
    check (built_up_area is null or built_up_area > 0),
  constraint properties_plot_area_check
    check (plot_area is null or plot_area > 0),
  constraint properties_area_unit_check
    check (area_unit is null or area_unit in ('sqft', 'sqyd', 'sqm', 'acre', 'guntha')),
  constraint properties_furnishing_check
    check (furnishing is null or furnishing in ('unfurnished', 'semi_furnished', 'fully_furnished')),
  constraint properties_facing_check
    check (facing is null or facing in (
      'north', 'south', 'east', 'west', 'north_east', 'north_west',
      'south_east', 'south_west'
    )),
  constraint properties_floor_number_check
    check (floor_number is null or floor_number >= 0),
  constraint properties_total_floors_check
    check (total_floors is null or total_floors > 0),
  constraint properties_floor_order_check
    check (floor_number is null or total_floors is null or floor_number <= total_floors),
  constraint properties_property_age_check
    check (property_age is null or property_age in (
      'under_construction', '0_1_years', '1_5_years', '5_10_years',
      '10_plus_years'
    )),
  constraint properties_possession_status_check
    check (possession_status is null or possession_status in ('ready_to_move', 'under_construction')),
  constraint properties_ownership_type_check
    check (ownership_type is null or ownership_type in (
      'freehold', 'leasehold', 'co_op_society', 'power_of_attorney'
    )),
  constraint properties_covered_parking_check
    check (covered_parking is null or covered_parking >= 0),
  constraint properties_open_parking_check
    check (open_parking is null or open_parking >= 0),
  constraint properties_security_deposit_check
    check (security_deposit is null or security_deposit >= 0),
  constraint properties_maintenance_charges_check
    check (maintenance_charges is null or maintenance_charges >= 0),
  constraint properties_posted_by_check
    check (posted_by is null or posted_by in ('owner', 'broker', 'builder')),
  constraint properties_rera_id_check
    check (rera_id is null or char_length(btrim(rera_id)) <= 100)
);

alter table public.properties enable row level security;

grant usage on schema public to anon, authenticated;
grant select on table public.properties to anon, authenticated;
revoke insert, update, delete on table public.properties from anon;
grant insert, update, delete on table public.properties to authenticated;

drop policy if exists "Anyone can read properties" on public.properties;
create policy "Anyone can read properties"
  on public.properties
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Anyone can post properties" on public.properties;
drop policy if exists "Authenticated users can post their own properties" on public.properties;
create policy "Authenticated users can post their own properties"
  on public.properties
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own properties" on public.properties;
create policy "Users can delete their own properties"
  on public.properties
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own properties" on public.properties;
create policy "Users can update their own properties"
  on public.properties
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

insert into public.properties (
  id, title, city, location, "transaction", bedrooms, area, price, price_value,
  price_label, description, amenities, gallery, tag, image, image_alt, created_at
) values
  (
    '11111111-1111-4111-8111-111111111111',
    'Sunlit home with a garden view',
    'Gurugram',
    'Palm Meadows, Sector 66',
    'Buy',
    3,
    1840,
    '₹2.45 Cr',
    24500000,
    '₹13,315 / sq.ft',
    'A bright family home with generous living spaces, a private garden outlook, large windows, and easy access to local schools and everyday conveniences.',
    array['Private garden', 'Clubhouse', 'Swimming pool', 'Covered parking', '24/7 security'],
    array[
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1400&q=85'
    ],
    'Verified',
    'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1000&q=85',
    'Contemporary white villa surrounded by a landscaped garden',
    now() - interval '6 days'
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'Modern apartment, open lake views',
    'Bengaluru',
    'Prestige Lakeside, Whitefield',
    'Buy',
    2,
    1265,
    '₹1.18 Cr',
    11800000,
    '₹9,328 / sq.ft',
    'A calm, light-filled apartment with open views and a thoughtful floor plan, close to Whitefield business parks, shops, and restaurants.',
    array['Lake views', 'Gym', 'Swimming pool', 'Power backup', 'Visitor parking'],
    array[
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=85'
    ],
    'New listing',
    'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=85',
    'Bright modern living room opening onto a balcony',
    now() - interval '5 days'
  ),
  (
    '33333333-3333-4333-8333-333333333333',
    'Calm, spacious city residence',
    'Pune',
    'Baner, near Balewadi High Street',
    'Rent',
    2,
    1100,
    '₹38,000 / mo',
    38000,
    'Semi-furnished',
    'A well-kept Baner residence with comfortable proportions and a bright living area, close to cafés and daily essentials.',
    array['Semi-furnished', 'Lift', 'Balcony', 'Power backup', 'Reserved parking'],
    array[
      'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1400&q=85'
    ],
    'Ready to move',
    'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1000&q=85',
    'Minimal apartment living room with warm wood details',
    now() - interval '4 days'
  ),
  (
    '44444444-4444-4444-8444-444444444444',
    'A little more room for life',
    'Mumbai',
    'Skyline Heights, Powai',
    'Buy',
    3,
    1580,
    '₹3.10 Cr',
    31000000,
    '₹19,620 / sq.ft',
    'An elegant Powai home with an airy open-plan living and dining space, near lakeside walks, schools, and neighbourhood favourites.',
    array['Clubhouse', 'Gym', 'Swimming pool', 'Children''s play area', '24/7 security'],
    array[
      'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1400&q=85'
    ],
    'Verified',
    'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1000&q=85',
    'Elegant open-plan home with a dining area and natural light',
    now() - interval '3 days'
  ),
  (
    '55555555-5555-4555-8555-555555555555',
    'Easy living, right in the city',
    'Noida',
    'Horizon One, Sector 62',
    'Rent',
    1,
    760,
    '₹24,000 / mo',
    24000,
    'Fully furnished',
    'A move-in-ready home with practical furnishings and an easy-to-maintain layout, close to Sector 62 offices, metro connections, and local services.',
    array['Fully furnished', 'Lift', 'Air conditioning', 'Power backup', 'Gated security'],
    array[
      'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85'
    ],
    'Furnished',
    'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1000&q=85',
    'Comfortable modern apartment with neutral furnishings',
    now() - interval '2 days'
  ),
  (
    '66666666-6666-4666-8666-666666666666',
    'Room to slow down and settle in',
    'Hyderabad',
    'Greenwood Villas, Kokapet',
    'Buy',
    4,
    2480,
    '₹2.85 Cr',
    28500000,
    '₹11,492 / sq.ft',
    'A spacious Kokapet villa designed for family living, with flexible rooms, a garden-facing entrance, and easy access to the business district.',
    array['Private garden', 'Clubhouse', 'Gym', 'Two-car parking', '24/7 security'],
    array[
      'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85'
    ],
    'New listing',
    'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1000&q=85',
    'Modern two-storey home with a welcoming garden entrance',
    now() - interval '1 day'
  )
on conflict (id) do nothing;
