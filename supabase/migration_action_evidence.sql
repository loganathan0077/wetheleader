-- Additive migration for Admin Action Evidence Photos per Status Update
-- Preserves all existing citizen attachments and complaint history.

ALTER TABLE public.wtl_complaint_attachments
  ADD COLUMN IF NOT EXISTS is_action_evidence BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS update_id UUID REFERENCES public.wtl_complaint_updates(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_wtl_attachments_update
  ON public.wtl_complaint_attachments(update_id)
  WHERE update_id IS NOT NULL;
