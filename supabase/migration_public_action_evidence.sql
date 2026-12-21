-- Safe additive update to track_public_complaint RPC to include published Action Evidence Photos
-- Preserves all existing privacy guarantees (no PII, no internal_note, no unpublished/private attachments).

CREATE OR REPLACE FUNCTION public.track_public_complaint(
    p_complaint_number TEXT,
    p_mobile_number TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_clean_mobile TEXT;
    v_clean_number TEXT;
    v_complaint RECORD;
    v_team_name TEXT;
    v_history JSONB;
    v_updates JSONB;
    v_evidence JSONB;
BEGIN
    v_clean_number := upper(trim(COALESCE(p_complaint_number, '')));
    v_clean_mobile := regexp_replace(COALESCE(p_mobile_number, ''), '\D', '', 'g');
    IF length(v_clean_mobile) = 12 AND left(v_clean_mobile, 2) = '91' THEN
        v_clean_mobile := substring(v_clean_mobile FROM 3);
    END IF;

    IF v_clean_number = '' OR v_clean_mobile !~ '^[6-9][0-9]{9}$' THEN
        RETURN jsonb_build_object('found', false);
    END IF;

    SELECT id, complaint_number, title, category, village, status, assigned_team_id, created_at, updated_at, resolved_at, closed_at
    INTO v_complaint
    FROM public.wtl_complaints
    WHERE upper(complaint_number) = v_clean_number
      AND mobile_number = v_clean_mobile
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('found', false);
    END IF;

    IF v_complaint.assigned_team_id IS NOT NULL THEN
        SELECT team_name INTO v_team_name
        FROM public.wtl_complaint_teams
        WHERE id = v_complaint.assigned_team_id;
    END IF;

    -- Fetch status history WITHOUT internal_note or personal info
    SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
            'id', h.id,
            'previous_status', h.previous_status,
            'new_status', h.new_status,
            'public_note', h.public_note,
            'created_at', h.created_at
        ) ORDER BY h.created_at ASC
    ), '[]'::jsonb)
    INTO v_history
    FROM public.wtl_complaint_status_history h
    WHERE h.complaint_id = v_complaint.id;

    -- Fetch public updates
    SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
            'id', u.id,
            'update_title', u.update_title,
            'public_message', u.public_message,
            'created_at', u.created_at
        ) ORDER BY u.created_at DESC
    ), '[]'::jsonb)
    INTO v_updates
    FROM public.wtl_complaint_updates u
    WHERE u.complaint_id = v_complaint.id;

    -- Fetch ONLY published action evidence photos (never private citizen attachments or unpublished evidence)
    SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
            'id', a.id,
            'complaint_id', a.complaint_id,
            'update_id', a.update_id,
            'storage_path', a.storage_path,
            'original_filename', a.original_filename,
            'file_type', a.file_type,
            'file_size', a.file_size,
            'is_action_evidence', a.is_action_evidence,
            'is_published', a.is_published,
            'uploaded_at', a.uploaded_at
        ) ORDER BY a.uploaded_at DESC
    ), '[]'::jsonb)
    INTO v_evidence
    FROM public.wtl_complaint_attachments a
    WHERE a.complaint_id = v_complaint.id
      AND a.is_action_evidence = true
      AND a.is_published = true;

    RETURN jsonb_build_object(
        'found', true,
        'complaint', jsonb_build_object(
            'complaint_number', v_complaint.complaint_number,
            'title', v_complaint.title,
            'category', v_complaint.category,
            'village', v_complaint.village,
            'status', v_complaint.status,
            'assigned_team_name', v_team_name,
            'created_at', v_complaint.created_at,
            'updated_at', v_complaint.updated_at,
            'resolved_at', v_complaint.resolved_at,
            'closed_at', v_complaint.closed_at
        ),
        'status_history', v_history,
        'public_updates', v_updates,
        'public_evidence', v_evidence
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.track_public_complaint(TEXT, TEXT) TO anon, authenticated;
