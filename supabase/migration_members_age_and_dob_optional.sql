-- Additive migration: make date_of_birth optional and add age column to public.members
-- Preserves all existing member records and historical DOB data.

ALTER TABLE public.members
  ALTER COLUMN date_of_birth DROP NOT NULL;

ALTER TABLE public.members
  ADD COLUMN IF NOT EXISTS age INTEGER;
