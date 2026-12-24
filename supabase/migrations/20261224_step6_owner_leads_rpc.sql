create or replace function public.get_my_property_leads()
returns table (
  id uuid,
  entry_no bigint,
  property_id uuid,
  property_title text,
  property_city text,
  property_location text,
  property_transaction text,
  full_name text,
  phone text,
  email text,
  message text,
  verified_at timestamptz,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
	l.id,
	l.entry_no,
	l.property_id,
	l.property_title,
	p.city as property_city,
	p.location as property_location,
	p."transaction" as property_transaction,
	l.full_name,
	l.phone,
	l.email,
	l.message,
	l.verified_at,
	l.created_at
  from public.leads as l
  inner join public.properties as p
	on p.id = l.property_id
  where (select auth.uid()) is not null
	and p.user_id = (select auth.uid())
	and l.status = 'verified'
  order by l.verified_at desc nulls last, l.created_at desc;
$$;

revoke all on function public.get_my_property_leads() from public, anon, authenticated;
grant execute on function public.get_my_property_leads() to authenticated;
