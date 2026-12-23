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

For a new Supabase database, apply `supabase/schema.sql`. For an existing
database, apply `supabase/property-classification-migration.sql` to add the
property category and specification columns and allow `bedrooms = 0` for land
and commercial listings.
