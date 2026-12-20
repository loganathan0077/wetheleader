-- Additive migration: create public.wtl_leadership_profiles table for Nirvagigal
-- Preserves all existing member and complaint tables.

CREATE TABLE IF NOT EXISTS public.wtl_leadership_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    full_name_ta TEXT NOT NULL DEFAULT '',
    full_name_en TEXT NOT NULL DEFAULT '',
    designation_ta TEXT NOT NULL DEFAULT '',
    designation_en TEXT NOT NULL DEFAULT '',
    designation_color TEXT DEFAULT '#2878B9',
    village_ta TEXT,
    village_en TEXT,
    bio_ta TEXT,
    bio_en TEXT,
    photo_url TEXT,
    phone TEXT,
    whatsapp TEXT,
    facebook_url TEXT,
    instagram_url TEXT,
    x_url TEXT,
    linkedin_url TEXT,
    youtube_url TEXT,
    display_order INTEGER NOT NULL DEFAULT 1,
    is_published BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_wtl_leadership_order
  ON public.wtl_leadership_profiles(display_order ASC);

ALTER TABLE public.wtl_leadership_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read published leadership" ON public.wtl_leadership_profiles;
CREATE POLICY "Public read published leadership"
ON public.wtl_leadership_profiles FOR SELECT
TO anon, authenticated
USING (is_published = true);

DROP POLICY IF EXISTS "Admins manage leadership" ON public.wtl_leadership_profiles;
CREATE POLICY "Admins manage leadership"
ON public.wtl_leadership_profiles FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

GRANT SELECT ON TABLE public.wtl_leadership_profiles TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.wtl_leadership_profiles TO authenticated;

-- Refresh PostgREST schema cache
NOTIFY pgrst, 'reload schema';
