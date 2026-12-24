-- Safe idempotent migration for public.wtl_events
-- 1. Creates public.wtl_events if it does not exist yet (preserving original schema).
-- 2. Adds new Event Management Upgrade columns if missing.
-- 3. Configures RLS so public users only see published events and admins can manage all events.

CREATE TABLE IF NOT EXISTS public.wtl_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title_ta TEXT NOT NULL,
  title_en TEXT,
  event_date TEXT NOT NULL,
  location TEXT DEFAULT 'Kinathukadavu',
  description TEXT,
  is_published BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.wtl_events
  ADD COLUMN IF NOT EXISTS subtitle_ta TEXT,
  ADD COLUMN IF NOT EXISTS subtitle_en TEXT,
  ADD COLUMN IF NOT EXISTS slug TEXT,
  ADD COLUMN IF NOT EXISTS description_ta TEXT,
  ADD COLUMN IF NOT EXISTS description_en TEXT,
  ADD COLUMN IF NOT EXISTS cover_image_url TEXT,
  ADD COLUMN IF NOT EXISTS gallery_image_urls JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS youtube_url TEXT,
  ADD COLUMN IF NOT EXISTS social_links JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'published',
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

CREATE UNIQUE INDEX IF NOT EXISTS wtl_events_slug_idx
  ON public.wtl_events (slug) WHERE slug IS NOT NULL;

ALTER TABLE public.wtl_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view published events" ON public.wtl_events;
CREATE POLICY "Public can view published events"
  ON public.wtl_events
  FOR SELECT
  USING (is_published = true);

DROP POLICY IF EXISTS "Admins can manage all events" ON public.wtl_events;
CREATE POLICY "Admins can manage all events"
  ON public.wtl_events
  FOR ALL
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
