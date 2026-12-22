-- Allow authorized admins/coordinators to update is_published on Action Evidence Photos
-- Preserves strict privacy: citizen-uploaded attachments (is_action_evidence = false) cannot be updated/published.

GRANT UPDATE ON TABLE public.wtl_complaint_attachments TO authenticated;

DROP POLICY IF EXISTS "Admins update action evidence" ON public.wtl_complaint_attachments;
CREATE POLICY "Admins update action evidence"
ON public.wtl_complaint_attachments FOR UPDATE
TO authenticated
USING (public.is_coordinator_or_admin() AND is_action_evidence = true)
WITH CHECK (public.is_coordinator_or_admin() AND is_action_evidence = true);
