# RealEstate

A simple real-estate listings app built with Next.js, TypeScript, and Tailwind CSS.

## Getting started

Install dependencies and start the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the app.

Property listings are stored as local dummy data in `data/property-listings.json`.

Useful checks:

```bash
npm run lint
npm run typecheck
npm run build
```

## Supabase property schema

For a new Supabase database, apply `supabase/schema.sql` and
`supabase/admin-leads.sql`. For an existing database, apply
`supabase/property-classification-migration.sql`, `supabase/admin-leads.sql`,
and then `supabase/property-lifecycle-migration.sql`. Apply
`supabase/auth-migration.sql` after the lifecycle migration when setting up
owner editing and property-image storage.

The lifecycle migration makes existing listings active and approved, then
defaults future inserts to draft and pending review. Add administrator accounts
to `public.user_roles` from the Supabase SQL Editor as described in
`supabase/admin-leads.sql`.
