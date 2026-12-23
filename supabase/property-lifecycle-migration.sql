begin;

create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin')),
  created_at timestamptz not null default now()
);

alter table public.user_roles enable row level security;
grant select on table public.user_roles to anon, authenticated;
revoke insert, update, delete on table public.user_roles from anon, authenticated;

drop policy if exists "Users can read their own role" on public.user_roles;
create policy "Users can read their own role"
  on public.user_roles
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

alter table public.properties
  add column if not exists listing_status text,
  add column if not exists moderation_status text,
  add column if not exists is_verified boolean,
  add column if not exists moderation_notes text,
  add column if not exists reviewed_at timestamptz,
  add column if not exists reviewed_by uuid references auth.users(id) on delete set null,
  add column if not exists updated_at timestamptz;

update public.properties
set
  listing_status = coalesce(listing_status, 'active'),
  moderation_status = coalesce(moderation_status, 'approved'),
  is_verified = coalesce(is_verified, tag = 'Verified'),
  updated_at = coalesce(updated_at, created_at, now());

alter table public.properties
  alter column listing_status set default 'draft',
  alter column listing_status set not null,
  alter column moderation_status set default 'pending',
  alter column moderation_status set not null,
  alter column is_verified set default false,
  alter column is_verified set not null,
  alter column updated_at set default now(),
  alter column updated_at set not null;

alter table public.properties
  drop constraint if exists properties_listing_status_check,
  add constraint properties_listing_status_check
    check (listing_status in ('draft', 'active', 'paused', 'sold', 'rented')),
  drop constraint if exists properties_moderation_status_check,
  add constraint properties_moderation_status_check
    check (moderation_status in ('pending', 'approved', 'rejected'));

create index if not exists properties_listing_status_idx
  on public.properties (listing_status);
create index if not exists properties_moderation_status_idx
  on public.properties (moderation_status);
create index if not exists properties_public_listing_idx
  on public.properties (created_at desc)
  where listing_status = 'active' and moderation_status = 'approved';

create or replace function public.set_property_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists properties_set_updated_at on public.properties;
create trigger properties_set_updated_at
  before update on public.properties
  for each row
  execute function public.set_property_updated_at();

create or replace function public.guard_property_moderation_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requesting_admin boolean;
begin
  select exists (
    select 1
    from public.user_roles
    where user_id = auth.uid()
      and role = 'admin'
  )
  into requesting_admin;

  if requesting_admin then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.moderation_status is distinct from 'pending'
      or new.is_verified is distinct from false
      or new.moderation_notes is not null
      or new.reviewed_at is not null
      or new.reviewed_by is not null
      or new.tag = 'Verified'
    then
      raise exception 'Only administrators may set moderation fields.'
        using errcode = '42501';
    end if;

    return new;
  end if;

  if new.user_id is distinct from old.user_id
    or new.created_at is distinct from old.created_at
    or new.moderation_status is distinct from old.moderation_status
    or new.is_verified is distinct from old.is_verified
    or new.moderation_notes is distinct from old.moderation_notes
    or new.reviewed_at is distinct from old.reviewed_at
    or new.reviewed_by is distinct from old.reviewed_by
    or new.tag is distinct from old.tag
  then
    raise exception 'Only administrators may modify moderation fields.'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists properties_guard_moderation_fields on public.properties;
create trigger properties_guard_moderation_fields
  before insert or update on public.properties
  for each row
  execute function public.guard_property_moderation_fields();

revoke all on function public.set_property_updated_at() from public, anon, authenticated;
revoke all on function public.guard_property_moderation_fields() from public, anon, authenticated;

alter table public.properties enable row level security;
grant select on table public.properties to anon, authenticated;
grant insert, update, delete on table public.properties to authenticated;
revoke insert, update, delete on table public.properties from anon;

drop policy if exists "Anyone can read properties" on public.properties;
drop policy if exists "Public and owners/admins can read properties" on public.properties;
create policy "Public and owners/admins can read properties"
  on public.properties
  for select
  to anon, authenticated
  using (
    (
      listing_status = 'active'
      and moderation_status = 'approved'
    )
    or user_id = (select auth.uid())
    or exists (
      select 1
      from public.user_roles
      where user_id = (select auth.uid())
        and role = 'admin'
    )
  );

drop policy if exists "Users can update their own properties" on public.properties;
create policy "Users can update their own properties"
  on public.properties
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Admins can update properties" on public.properties;
create policy "Admins can update properties"
  on public.properties
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.user_roles
      where user_id = (select auth.uid())
        and role = 'admin'
    )
  )
  with check (
    exists (
      select 1
      from public.user_roles
      where user_id = (select auth.uid())
        and role = 'admin'
    )
  );

drop policy if exists "Admins can delete properties" on public.properties;
create policy "Admins can delete properties"
  on public.properties
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.user_roles
      where user_id = (select auth.uid())
        and role = 'admin'
    )
  );

commit;
