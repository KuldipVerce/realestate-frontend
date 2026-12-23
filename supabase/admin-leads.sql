create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin')),
  created_at timestamptz not null default now()
);

alter table public.user_roles enable row level security;
grant select on table public.user_roles to authenticated;
revoke insert, update, delete on table public.user_roles from anon, authenticated;

drop policy if exists "Users can read their own role" on public.user_roles;
create policy "Users can read their own role"
  on public.user_roles
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  entry_no bigint generated always as identity unique,
  property_id uuid references public.properties(id) on delete set null,
  property_title text not null,
  full_name text not null,
  phone text not null,
  email text not null,
  message text not null,
  status text not null default 'unverified'
    check (status in ('unverified', 'verified', 'false_lead')),
  admin_notes text,
  verified_at timestamptz,
  verified_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists leads_created_at_idx
  on public.leads (created_at desc);
create index if not exists leads_status_idx
  on public.leads (status);

alter table public.leads enable row level security;
revoke all on table public.leads from anon, authenticated;
grant insert (property_id, property_title, full_name, phone, email, message)
  on table public.leads to anon, authenticated;
grant select, update, delete on table public.leads to authenticated;

drop policy if exists "Anyone can submit a lead" on public.leads;
create policy "Anyone can submit a lead"
  on public.leads
  for insert
  to anon, authenticated
  with check (
    char_length(btrim(property_title)) between 1 and 200
    and char_length(btrim(full_name)) between 1 and 120
    and char_length(btrim(phone)) between 7 and 30
    and (
      char_length(btrim(email)) = 0
      or (
        char_length(btrim(email)) between 3 and 254
        and email ~* '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
      )
    )
    and char_length(btrim(message)) between 0 and 4000
    and status = 'unverified'
    and admin_notes is null
    and verified_at is null
    and verified_by is null
  );

drop policy if exists "Admins can read leads" on public.leads;
create policy "Admins can read leads"
  on public.leads
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.user_roles
      where user_id = (select auth.uid())
        and role = 'admin'
    )
  );

drop policy if exists "Admins can update leads" on public.leads;
create policy "Admins can update leads"
  on public.leads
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

drop policy if exists "Admins can delete leads" on public.leads;
create policy "Admins can delete leads"
  on public.leads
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

-- After creating an account, grant it admin access from the SQL Editor:
-- insert into public.user_roles (user_id, role)
-- values ('AUTH_USER_UUID', 'admin')
-- on conflict (user_id) do update set role = excluded.role;
