-- Additive migration: ensure service_role has SELECT privilege on grievance tables
-- Does not grant any access to anon or authenticated, and keeps RLS enabled.

GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT ON TABLE public.wtl_complaints TO service_role;
GRANT SELECT ON TABLE public.wtl_complaint_attachments TO service_role;
