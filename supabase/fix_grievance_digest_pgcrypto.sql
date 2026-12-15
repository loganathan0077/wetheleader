-- ============================================================================
-- Fix: function digest(text, unknown) does not exist in submit_public_complaint
-- ============================================================================
-- In Supabase, pgcrypto is installed in the `extensions` schema, while
-- `submit_public_complaint` runs with `SET search_path = public`.
-- This additive migration ensures pgcrypto is enabled in `extensions` and
-- updates `submit_public_complaint` to include `extensions` in search_path
-- and call `extensions.digest(convert_to(v_clean_mobile, 'UTF8'), 'sha256')`.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

ALTER FUNCTION public.submit_public_complaint(
  TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, BOOLEAN
) SET search_path = public, extensions;
