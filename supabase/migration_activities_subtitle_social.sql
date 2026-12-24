-- Safe, backward-compatible migration for public.activities
-- Adds optional subtitle and social_links fields without modifying existing columns or RLS policies.

ALTER TABLE public.activities
  ADD COLUMN IF NOT EXISTS subtitle_tamil TEXT,
  ADD COLUMN IF NOT EXISTS subtitle_english TEXT,
  ADD COLUMN IF NOT EXISTS location TEXT,
  ADD COLUMN IF NOT EXISTS social_links JSONB NOT NULL DEFAULT '[]'::jsonb;
