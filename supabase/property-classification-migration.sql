alter table public.properties
  add column if not exists property_category text,
  add column if not exists property_type text,
  add column if not exists society_name text,
  add column if not exists pincode text,
  add column if not exists bathrooms numeric(5, 2),
  add column if not exists balconies smallint,
  add column if not exists carpet_area numeric(12, 2),
  add column if not exists built_up_area numeric(12, 2),
  add column if not exists plot_area numeric(12, 2),
  add column if not exists area_unit text,
  add column if not exists furnishing text,
  add column if not exists facing text,
  add column if not exists floor_number smallint,
  add column if not exists total_floors smallint,
  add column if not exists property_age text,
  add column if not exists possession_status text,
  add column if not exists possession_date date,
  add column if not exists available_from date,
  add column if not exists ownership_type text,
  add column if not exists covered_parking smallint,
  add column if not exists open_parking smallint,
  add column if not exists price_negotiable boolean,
  add column if not exists security_deposit numeric(15, 2),
  add column if not exists maintenance_charges numeric(15, 2),
  add column if not exists posted_by text,
  add column if not exists rera_id text;

alter table public.properties
  drop constraint if exists properties_bedrooms_check,
  drop constraint if exists properties_property_category_check,
  drop constraint if exists properties_property_type_check,
  drop constraint if exists properties_property_category_type_check,
  drop constraint if exists properties_society_name_check,
  drop constraint if exists properties_pincode_check,
  drop constraint if exists properties_bathrooms_check,
  drop constraint if exists properties_balconies_check,
  drop constraint if exists properties_carpet_area_check,
  drop constraint if exists properties_built_up_area_check,
  drop constraint if exists properties_plot_area_check,
  drop constraint if exists properties_area_unit_check,
  drop constraint if exists properties_furnishing_check,
  drop constraint if exists properties_facing_check,
  drop constraint if exists properties_floor_number_check,
  drop constraint if exists properties_total_floors_check,
  drop constraint if exists properties_floor_order_check,
  drop constraint if exists properties_property_age_check,
  drop constraint if exists properties_possession_status_check,
  drop constraint if exists properties_ownership_type_check,
  drop constraint if exists properties_covered_parking_check,
  drop constraint if exists properties_open_parking_check,
  drop constraint if exists properties_security_deposit_check,
  drop constraint if exists properties_maintenance_charges_check,
  drop constraint if exists properties_posted_by_check,
  drop constraint if exists properties_rera_id_check;

alter table public.properties
  add constraint properties_bedrooms_check
    check (bedrooms between 0 and 4),
  add constraint properties_property_category_check
    check (property_category is null or property_category in ('residential', 'commercial')),
  add constraint properties_property_type_check
    check (property_type is null or property_type in (
      'apartment', 'independent_house', 'villa', 'builder_floor', 'plot',
      'studio', 'farmhouse', 'office', 'shop', 'showroom', 'warehouse',
      'commercial_land'
    )),
  add constraint properties_property_category_type_check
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
  add constraint properties_society_name_check
    check (society_name is null or char_length(btrim(society_name)) <= 120),
  add constraint properties_pincode_check
    check (pincode is null or pincode ~ '^[1-9][0-9]{5}$'),
  add constraint properties_bathrooms_check
    check (bathrooms is null or bathrooms >= 0),
  add constraint properties_balconies_check
    check (balconies is null or balconies >= 0),
  add constraint properties_carpet_area_check
    check (carpet_area is null or carpet_area > 0),
  add constraint properties_built_up_area_check
    check (built_up_area is null or built_up_area > 0),
  add constraint properties_plot_area_check
    check (plot_area is null or plot_area > 0),
  add constraint properties_area_unit_check
    check (area_unit is null or area_unit in ('sqft', 'sqyd', 'sqm', 'acre', 'guntha')),
  add constraint properties_furnishing_check
    check (furnishing is null or furnishing in ('unfurnished', 'semi_furnished', 'fully_furnished')),
  add constraint properties_facing_check
    check (facing is null or facing in (
      'north', 'south', 'east', 'west', 'north_east', 'north_west',
      'south_east', 'south_west'
    )),
  add constraint properties_floor_number_check
    check (floor_number is null or floor_number >= 0),
  add constraint properties_total_floors_check
    check (total_floors is null or total_floors > 0),
  add constraint properties_floor_order_check
    check (floor_number is null or total_floors is null or floor_number <= total_floors),
  add constraint properties_property_age_check
    check (property_age is null or property_age in (
      'under_construction', '0_1_years', '1_5_years', '5_10_years',
      '10_plus_years'
    )),
  add constraint properties_possession_status_check
    check (possession_status is null or possession_status in ('ready_to_move', 'under_construction')),
  add constraint properties_ownership_type_check
    check (ownership_type is null or ownership_type in (
      'freehold', 'leasehold', 'co_op_society', 'power_of_attorney'
    )),
  add constraint properties_covered_parking_check
    check (covered_parking is null or covered_parking >= 0),
  add constraint properties_open_parking_check
    check (open_parking is null or open_parking >= 0),
  add constraint properties_security_deposit_check
    check (security_deposit is null or security_deposit >= 0),
  add constraint properties_maintenance_charges_check
    check (maintenance_charges is null or maintenance_charges >= 0),
  add constraint properties_posted_by_check
    check (posted_by is null or posted_by in ('owner', 'broker', 'builder')),
  add constraint properties_rera_id_check
    check (rera_id is null or char_length(btrim(rera_id)) <= 100);
