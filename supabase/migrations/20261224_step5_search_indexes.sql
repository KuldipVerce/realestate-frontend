CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;

-- If pg_trgm is already installed in public, switch extensions.gin_trgm_ops to gin_trgm_ops.
CREATE INDEX IF NOT EXISTS idx_properties_title_trgm
  ON public.properties USING gin (title extensions.gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_properties_city_trgm
  ON public.properties USING gin (city extensions.gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_properties_location_trgm
  ON public.properties USING gin (location extensions.gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_properties_society_name_trgm
  ON public.properties USING gin (society_name extensions.gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_properties_pincode_not_null
  ON public.properties (pincode)
  WHERE pincode IS NOT NULL;
