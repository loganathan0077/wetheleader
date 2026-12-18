-- ==============================================================================
-- WE THE LEADERS - PUBLIC GRIEVANCE & COMPLAINT PORTAL MIGRATION
-- Additive, idempotent migration using wtl_ table prefix
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 1. VILLAGES TABLE (Manageable from Admin Dashboard)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.wtl_villages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name_en TEXT NOT NULL UNIQUE,
    name_ta TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    sort_order INT NOT NULL DEFAULT 100,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.wtl_villages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read active villages" ON public.wtl_villages;
CREATE POLICY "Public read active villages"
ON public.wtl_villages FOR SELECT
TO anon, authenticated
USING (is_active = true OR public.is_coordinator_or_admin());

DROP POLICY IF EXISTS "Admins manage villages" ON public.wtl_villages;
CREATE POLICY "Admins manage villages"
ON public.wtl_villages FOR ALL
TO authenticated
USING (public.is_coordinator_or_admin())
WITH CHECK (public.is_coordinator_or_admin());

GRANT SELECT ON TABLE public.wtl_villages TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.wtl_villages TO authenticated;

-- Seed initial Kinathukadavu & surrounding villages
INSERT INTO public.wtl_villages (name_en, name_ta, sort_order) VALUES
    ('Kinathukadavu', 'கிணத்துக்கடவு', 1),
    ('Kodangipalayam', 'கோடங்கிபாளையம்', 2),
    ('Sokkanur', 'சொக்கனூர்', 3),
    ('Solavampalayam', 'சோழவம்பாளையம்', 4),
    ('Vadasithur', 'வடசித்தூர்', 5),
    ('Nallattipalayam', 'நல்லாட்டிபாளையம்', 6),
    ('Kondampatti', 'கொண்டம்பட்டி', 7),
    ('Muthur', 'முத்தூர்', 8),
    ('Devanampalayam', 'தேவனாம்பாளையம்', 9),
    ('Arasampalayam', 'அரசம்பாளையம்', 10),
    ('Chettikkapalayam', 'செட்டிக்காபாளையம்', 11),
    ('Kappalankarai', 'கப்பலங்கரை', 12),
    ('Kovilpalayam', 'கோவில்பாளையம்', 13),
    ('Kurunallipalayam', 'குருநல்லிபாளையம்', 14),
    ('Mullupadi', 'முள்ளுப்பாடி', 15),
    ('Panappatti', 'பனப்பட்டி', 16),
    ('Periapatti', 'பெரியப்பட்டி', 17),
    ('Pottayandipurambu', 'பொட்டையாண்டிபுரம்பு', 18),
    ('Sirukalandai', 'சிறுகளந்தை', 19),
    ('Sulakkal', 'சூலக்கல்', 20),
    ('Vellalore / Surrounding', 'சுற்றுவட்டாரப் பகுதி', 99)
ON CONFLICT (name_en) DO NOTHING;

-- ==============================================================================
-- 2. TABLE 5: wtl_complaint_teams
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.wtl_complaint_teams (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    team_name TEXT NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.wtl_complaint_teams ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins read complaint teams" ON public.wtl_complaint_teams;
CREATE POLICY "Admins read complaint teams"
ON public.wtl_complaint_teams FOR SELECT
TO authenticated
USING (public.is_coordinator_or_admin());

DROP POLICY IF EXISTS "Admins manage complaint teams" ON public.wtl_complaint_teams;
CREATE POLICY "Admins manage complaint teams"
ON public.wtl_complaint_teams FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.wtl_complaint_teams TO authenticated;

-- Seed the 10 required internal teams
INSERT INTO public.wtl_complaint_teams (team_name, description) VALUES
    ('Village Coordination Team', 'Coordinates local village-level outreach and verification'),
    ('Public Issues Team', 'Handles general civic and public welfare grievances'),
    ('Infrastructure Team', 'Manages street lights, public buildings, and civic infrastructure'),
    ('Water and Sanitation Team', 'Handles drinking water, drainage, sewage, and cleanliness issues'),
    ('Road and Transport Team', 'Handles road repairs, traffic, and public bus transport issues'),
    ('Agriculture Team', 'Supports farmers, irrigation, and agricultural grievances'),
    ('Education Team', 'Handles school facilities and educational welfare issues'),
    ('Healthcare Team', 'Handles primary health, medical camps, and sanitation alerts'),
    ('IT and Documentation Team', 'Manages digital records, documentation, and portal operations'),
    ('General Coordination Team', 'Cross-functional coordination and escalation support')
ON CONFLICT (team_name) DO NOTHING;

-- ==============================================================================
-- 3. CONCURRENCY-SAFE COMPLAINT NUMBER COUNTER
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.wtl_complaint_counters (
    year INT PRIMARY KEY,
    last_sequence INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.wtl_complaint_counters ENABLE ROW LEVEL SECURITY;

-- No direct public access; only via SECURITY DEFINER functions
DROP POLICY IF EXISTS "Admins read complaint counters" ON public.wtl_complaint_counters;
CREATE POLICY "Admins read complaint counters"
ON public.wtl_complaint_counters FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE OR REPLACE FUNCTION public.generate_next_complaint_number()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_year INT := EXTRACT(YEAR FROM timezone('Asia/Kolkata', now()))::INT;
    v_seq INT;
BEGIN
    INSERT INTO public.wtl_complaint_counters (year, last_sequence, updated_at)
    VALUES (v_year, 1, timezone('utc'::text, now()))
    ON CONFLICT (year) DO UPDATE
    SET last_sequence = public.wtl_complaint_counters.last_sequence + 1,
        updated_at = timezone('utc'::text, now())
    RETURNING last_sequence INTO v_seq;

    RETURN 'WTL-' || v_year::TEXT || '-' || LPAD(v_seq::TEXT, 6, '0');
END;
$$;

-- ==============================================================================
-- 4. TABLE 1: wtl_complaints
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.wtl_complaints (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    complaint_number TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    mobile_number TEXT NOT NULL,
    email TEXT,
    village TEXT NOT NULL,
    ward_number TEXT,
    street_area TEXT NOT NULL,
    category TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    problem_location TEXT,
    landmark TEXT,
    status TEXT NOT NULL DEFAULT 'received' CHECK (
        status IN (
            'received',
            'under_review',
            'additional_info_required',
            'forwarded_to_department',
            'action_in_progress',
            'resolved',
            'closed',
            'unable_to_resolve'
        )
    ),
    assigned_team_id UUID REFERENCES public.wtl_complaint_teams(id) ON DELETE SET NULL,
    assigned_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    privacy_consent BOOLEAN NOT NULL DEFAULT false CHECK (privacy_consent = true),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    resolved_at TIMESTAMP WITH TIME ZONE,
    closed_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_wtl_complaints_number ON public.wtl_complaints(complaint_number);
CREATE INDEX IF NOT EXISTS idx_wtl_complaints_mobile ON public.wtl_complaints(mobile_number);
CREATE INDEX IF NOT EXISTS idx_wtl_complaints_status ON public.wtl_complaints(status);
CREATE INDEX IF NOT EXISTS idx_wtl_complaints_village ON public.wtl_complaints(village);
CREATE INDEX IF NOT EXISTS idx_wtl_complaints_category ON public.wtl_complaints(category);
CREATE INDEX IF NOT EXISTS idx_wtl_complaints_team ON public.wtl_complaints(assigned_team_id);
CREATE INDEX IF NOT EXISTS idx_wtl_complaints_created ON public.wtl_complaints(created_at DESC);

ALTER TABLE public.wtl_complaints ENABLE ROW LEVEL SECURITY;

-- CRITICAL SECURITY: No anon SELECT/INSERT/UPDATE/DELETE on wtl_complaints directly.
-- Public submission & tracking MUST go through SECURITY DEFINER RPCs.
DROP POLICY IF EXISTS "Admins read all complaints" ON public.wtl_complaints;
CREATE POLICY "Admins read all complaints"
ON public.wtl_complaints FOR SELECT
TO authenticated
USING (public.is_coordinator_or_admin());

DROP POLICY IF EXISTS "Admins update complaints" ON public.wtl_complaints;
CREATE POLICY "Admins update complaints"
ON public.wtl_complaints FOR UPDATE
TO authenticated
USING (public.is_coordinator_or_admin())
WITH CHECK (public.is_coordinator_or_admin());

DROP POLICY IF EXISTS "Admins delete complaints" ON public.wtl_complaints;
CREATE POLICY "Admins delete complaints"
ON public.wtl_complaints FOR DELETE
TO authenticated
USING (public.is_admin());

GRANT SELECT, UPDATE, DELETE ON TABLE public.wtl_complaints TO authenticated;

-- ==============================================================================
-- 5. TABLE 2: wtl_complaint_attachments
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.wtl_complaint_attachments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    complaint_id UUID NOT NULL REFERENCES public.wtl_complaints(id) ON DELETE CASCADE,
    storage_path TEXT NOT NULL,
    original_filename TEXT NOT NULL,
    file_type TEXT NOT NULL,
    file_size BIGINT NOT NULL CHECK (file_size > 0 AND file_size <= 10485760),
    is_action_evidence BOOLEAN NOT NULL DEFAULT false,
    uploaded_by TEXT DEFAULT 'citizen',
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_wtl_attachments_complaint ON public.wtl_complaint_attachments(complaint_id);

ALTER TABLE public.wtl_complaint_attachments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins read attachments" ON public.wtl_complaint_attachments;
CREATE POLICY "Admins read attachments"
ON public.wtl_complaint_attachments FOR SELECT
TO authenticated
USING (public.is_coordinator_or_admin());

DROP POLICY IF EXISTS "Admins insert action evidence" ON public.wtl_complaint_attachments;
CREATE POLICY "Admins insert action evidence"
ON public.wtl_complaint_attachments FOR INSERT
TO authenticated
WITH CHECK (public.is_coordinator_or_admin());

DROP POLICY IF EXISTS "Admins delete attachments" ON public.wtl_complaint_attachments;
CREATE POLICY "Admins delete attachments"
ON public.wtl_complaint_attachments FOR DELETE
TO authenticated
USING (public.is_admin());

GRANT SELECT, INSERT, DELETE ON TABLE public.wtl_complaint_attachments TO authenticated;

-- ==============================================================================
-- 6. TABLE 3: wtl_complaint_status_history
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.wtl_complaint_status_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    complaint_id UUID NOT NULL REFERENCES public.wtl_complaints(id) ON DELETE CASCADE,
    previous_status TEXT,
    new_status TEXT NOT NULL,
    changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    changed_by_label TEXT,
    public_note TEXT,
    internal_note TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_wtl_history_complaint ON public.wtl_complaint_status_history(complaint_id, created_at DESC);

ALTER TABLE public.wtl_complaint_status_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage status history" ON public.wtl_complaint_status_history;
CREATE POLICY "Admins manage status history"
ON public.wtl_complaint_status_history FOR ALL
TO authenticated
USING (public.is_coordinator_or_admin())
WITH CHECK (public.is_coordinator_or_admin());

GRANT SELECT, INSERT ON TABLE public.wtl_complaint_status_history TO authenticated;

-- ==============================================================================
-- 7. TABLE 4: wtl_complaint_updates
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.wtl_complaint_updates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    complaint_id UUID NOT NULL REFERENCES public.wtl_complaints(id) ON DELETE CASCADE,
    update_title TEXT NOT NULL,
    public_message TEXT NOT NULL,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_wtl_updates_complaint ON public.wtl_complaint_updates(complaint_id, created_at DESC);

ALTER TABLE public.wtl_complaint_updates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage public updates" ON public.wtl_complaint_updates;
CREATE POLICY "Admins manage public updates"
ON public.wtl_complaint_updates FOR ALL
TO authenticated
USING (public.is_coordinator_or_admin())
WITH CHECK (public.is_coordinator_or_admin());

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.wtl_complaint_updates TO authenticated;

-- ==============================================================================
-- 8. TABLE 6: wtl_complaint_assignments
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.wtl_complaint_assignments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    complaint_id UUID NOT NULL REFERENCES public.wtl_complaints(id) ON DELETE CASCADE,
    team_id UUID REFERENCES public.wtl_complaint_teams(id) ON DELETE SET NULL,
    assigned_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    assignment_note TEXT
);

CREATE INDEX IF NOT EXISTS idx_wtl_assignments_complaint ON public.wtl_complaint_assignments(complaint_id, assigned_at DESC);

ALTER TABLE public.wtl_complaint_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage assignments" ON public.wtl_complaint_assignments;
CREATE POLICY "Admins manage assignments"
ON public.wtl_complaint_assignments FOR ALL
TO authenticated
USING (public.is_coordinator_or_admin())
WITH CHECK (public.is_coordinator_or_admin());

GRANT SELECT, INSERT ON TABLE public.wtl_complaint_assignments TO authenticated;

-- ==============================================================================
-- 9. AUDIT LOGS & RATE LIMITING TABLES
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.wtl_complaint_audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    complaint_id UUID REFERENCES public.wtl_complaints(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    actor_email TEXT,
    details JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_wtl_audit_complaint ON public.wtl_complaint_audit_logs(complaint_id, created_at DESC);

ALTER TABLE public.wtl_complaint_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins read audit logs" ON public.wtl_complaint_audit_logs;
CREATE POLICY "Admins read audit logs"
ON public.wtl_complaint_audit_logs FOR SELECT
TO authenticated
USING (public.is_coordinator_or_admin());

DROP POLICY IF EXISTS "Admins insert audit logs" ON public.wtl_complaint_audit_logs;
CREATE POLICY "Admins insert audit logs"
ON public.wtl_complaint_audit_logs FOR INSERT
TO authenticated
WITH CHECK (public.is_coordinator_or_admin());

GRANT SELECT, INSERT ON TABLE public.wtl_complaint_audit_logs TO authenticated;

CREATE TABLE IF NOT EXISTS public.wtl_complaint_rate_limits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    mobile_hash TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_wtl_rate_limits_hash_time ON public.wtl_complaint_rate_limits(mobile_hash, created_at DESC);
ALTER TABLE public.wtl_complaint_rate_limits ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- 10. PRIVATE STORAGE BUCKET FOR COMPLAINT ATTACHMENTS
-- ==============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'complaint-attachments',
    'complaint-attachments',
    false,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime']
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Storage RLS: Citizens can upload; ONLY authorized admins/coordinators can read or delete
DROP POLICY IF EXISTS "Public upload complaint attachments" ON storage.objects;
CREATE POLICY "Public upload complaint attachments"
ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'complaint-attachments');

DROP POLICY IF EXISTS "Admins read complaint attachments" ON storage.objects;
CREATE POLICY "Admins read complaint attachments"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'complaint-attachments' AND public.is_coordinator_or_admin());

DROP POLICY IF EXISTS "Admins delete complaint attachments" ON storage.objects;
CREATE POLICY "Admins delete complaint attachments"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'complaint-attachments' AND public.is_admin());

-- ==============================================================================
-- 11. SECURE PUBLIC & ADMIN RPC FUNCTIONS
-- ==============================================================================

-- 11a. Public Complaint Submission RPC (Server-side validation + rate limiting)
CREATE OR REPLACE FUNCTION public.submit_public_complaint(
    p_full_name TEXT,
    p_mobile_number TEXT,
    p_email TEXT DEFAULT NULL,
    p_village TEXT DEFAULT '',
    p_ward_number TEXT DEFAULT NULL,
    p_street_area TEXT DEFAULT '',
    p_category TEXT DEFAULT '',
    p_title TEXT DEFAULT '',
    p_description TEXT DEFAULT '',
    p_problem_location TEXT DEFAULT NULL,
    p_landmark TEXT DEFAULT NULL,
    p_privacy_consent BOOLEAN DEFAULT false
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_clean_mobile TEXT;
    v_mobile_hash TEXT;
    v_recent_count INT;
    v_complaint_number TEXT;
    v_complaint_id UUID;
    v_created_at TIMESTAMP WITH TIME ZONE;
BEGIN
    -- Normalize & validate Indian 10-digit mobile number
    v_clean_mobile := regexp_replace(COALESCE(p_mobile_number, ''), '\D', '', 'g');
    IF length(v_clean_mobile) = 12 AND left(v_clean_mobile, 2) = '91' THEN
        v_clean_mobile := substring(v_clean_mobile FROM 3);
    END IF;

    IF v_clean_mobile !~ '^[6-9][0-9]{9}$' THEN
        RAISE EXCEPTION 'Invalid Indian mobile number format. Please enter a valid 10-digit mobile number.';
    END IF;

    -- Validate required fields
    IF length(trim(COALESCE(p_full_name, ''))) < 2 OR length(trim(p_full_name)) > 150 THEN
        RAISE EXCEPTION 'Full name must be between 2 and 150 characters.';
    END IF;
    IF length(trim(COALESCE(p_village, ''))) < 2 THEN
        RAISE EXCEPTION 'Village / Town is required.';
    END IF;
    IF length(trim(COALESCE(p_street_area, ''))) < 2 THEN
        RAISE EXCEPTION 'Street / Area is required.';
    END IF;
    IF length(trim(COALESCE(p_category, ''))) < 2 THEN
        RAISE EXCEPTION 'Complaint category is required.';
    END IF;
    IF length(trim(COALESCE(p_title, ''))) < 4 OR length(trim(p_title)) > 200 THEN
        RAISE EXCEPTION 'Complaint title must be between 4 and 200 characters.';
    END IF;
    IF length(trim(COALESCE(p_description, ''))) < 10 OR length(trim(p_description)) > 5000 THEN
        RAISE EXCEPTION 'Complaint description must be between 10 and 5000 characters.';
    END IF;
    IF p_privacy_consent IS NOT TRUE THEN
        RAISE EXCEPTION 'Privacy consent is required before submitting a complaint.';
    END IF;

    -- Rate limiting: max 5 submissions per mobile number per hour
    v_mobile_hash := encode(digest(v_clean_mobile, 'sha256'), 'hex');
    SELECT count(*) INTO v_recent_count
    FROM public.wtl_complaint_rate_limits
    WHERE mobile_hash = v_mobile_hash
      AND created_at > timezone('utc'::text, now()) - INTERVAL '1 hour';

    IF v_recent_count >= 5 THEN
        RAISE EXCEPTION 'Rate limit exceeded. Too many complaints submitted from this mobile number in the last hour. Please try again later.';
    END IF;

    INSERT INTO public.wtl_complaint_rate_limits (mobile_hash) VALUES (v_mobile_hash);

    -- Generate concurrency-safe complaint reference number
    v_complaint_number := public.generate_next_complaint_number();

    -- Insert complaint
    INSERT INTO public.wtl_complaints (
        complaint_number,
        full_name,
        mobile_number,
        email,
        village,
        ward_number,
        street_area,
        category,
        title,
        description,
        problem_location,
        landmark,
        status,
        privacy_consent
    ) VALUES (
        v_complaint_number,
        trim(p_full_name),
        v_clean_mobile,
        NULLIF(trim(COALESCE(p_email, '')), ''),
        trim(p_village),
        NULLIF(trim(COALESCE(p_ward_number, '')), ''),
        trim(p_street_area),
        trim(p_category),
        trim(p_title),
        trim(p_description),
        NULLIF(trim(COALESCE(p_problem_location, '')), ''),
        NULLIF(trim(COALESCE(p_landmark, '')), ''),
        'received',
        true
    )
    RETURNING id, created_at INTO v_complaint_id, v_created_at;

    -- Insert initial status history
    INSERT INTO public.wtl_complaint_status_history (
        complaint_id,
        previous_status,
        new_status,
        changed_by_label,
        public_note
    ) VALUES (
        v_complaint_id,
        NULL,
        'received',
        'System',
        'புகார் பெறப்பட்டது / Complaint received and registered for review.'
    );

    RETURN jsonb_build_object(
        'id', v_complaint_id,
        'complaint_number', v_complaint_number,
        'category', trim(p_category),
        'status', 'received',
        'created_at', v_created_at
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.submit_public_complaint(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, BOOLEAN) TO anon, authenticated;

-- 11b. Public Attachment Metadata Registration RPC
CREATE OR REPLACE FUNCTION public.add_complaint_attachment(
    p_complaint_id UUID,
    p_complaint_number TEXT,
    p_storage_path TEXT,
    p_original_filename TEXT,
    p_file_type TEXT,
    p_file_size BIGINT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_attachment_id UUID;
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.wtl_complaints
        WHERE id = p_complaint_id AND complaint_number = trim(p_complaint_number)
    ) THEN
        RAISE EXCEPTION 'Invalid complaint reference for attachment.';
    END IF;

    IF p_file_size <= 0 OR p_file_size > 10485760 THEN
        RAISE EXCEPTION 'Attachment file size exceeds limit.';
    END IF;

    IF p_file_type LIKE 'image/%' AND p_file_size > 1048576 THEN
        RAISE EXCEPTION 'Compressed photo size exceeds 1 MB limit.';
    END IF;

    IF p_file_type LIKE 'video/%' AND p_file_size > 3145728 THEN
        RAISE EXCEPTION 'Compressed video size exceeds 3 MB limit.';
    END IF;

    IF p_file_type NOT IN ('image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime') THEN
        RAISE EXCEPTION 'Unsupported file type.';
    END IF;

    INSERT INTO public.wtl_complaint_attachments (
        complaint_id,
        storage_path,
        original_filename,
        file_type,
        file_size,
        is_action_evidence,
        uploaded_by
    ) VALUES (
        p_complaint_id,
        p_storage_path,
        left(trim(p_original_filename), 255),
        p_file_type,
        p_file_size,
        false,
        'citizen'
    )
    RETURNING id INTO v_attachment_id;

    RETURN v_attachment_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.add_complaint_attachment(UUID, TEXT, TEXT, TEXT, TEXT, BIGINT) TO anon, authenticated;

-- 11c. Secure Public Complaint Tracking RPC (No PII, no internal_note, prevents ID enumeration)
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
        'public_updates', v_updates
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.track_public_complaint(TEXT, TEXT) TO anon, authenticated;

-- 11d. Admin Status Update RPC (Verifies admin/coordinator role server-side + Audit Trail)
CREATE OR REPLACE FUNCTION public.admin_update_complaint_status(
    p_complaint_id UUID,
    p_new_status TEXT,
    p_public_note TEXT DEFAULT NULL,
    p_internal_note TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_prev_status TEXT;
    v_actor_email TEXT;
BEGIN
    IF NOT public.is_coordinator_or_admin() THEN
        RAISE EXCEPTION 'Unauthorized: Admin or coordinator privileges required.';
    END IF;

    SELECT status INTO v_prev_status FROM public.wtl_complaints WHERE id = p_complaint_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Complaint not found.';
    END IF;

    SELECT email INTO v_actor_email FROM public.profiles WHERE id = auth.uid();

    UPDATE public.wtl_complaints
    SET status = p_new_status,
        updated_at = timezone('utc'::text, now()),
        resolved_at = CASE WHEN p_new_status = 'resolved' AND resolved_at IS NULL THEN timezone('utc'::text, now()) ELSE resolved_at END,
        closed_at = CASE WHEN p_new_status = 'closed' AND closed_at IS NULL THEN timezone('utc'::text, now()) ELSE closed_at END
    WHERE id = p_complaint_id;

    INSERT INTO public.wtl_complaint_status_history (
        complaint_id, previous_status, new_status, changed_by, changed_by_label, public_note, internal_note
    ) VALUES (
        p_complaint_id, v_prev_status, p_new_status, auth.uid(), COALESCE(v_actor_email, 'Admin'),
        NULLIF(trim(COALESCE(p_public_note, '')), ''),
        NULLIF(trim(COALESCE(p_internal_note, '')), '')
    );

    INSERT INTO public.wtl_complaint_audit_logs (
        complaint_id, action, actor_id, actor_email, details
    ) VALUES (
        p_complaint_id,
        'status_changed',
        auth.uid(),
        v_actor_email,
        jsonb_build_object('previous_status', v_prev_status, 'new_status', p_new_status)
    );

    RETURN true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_update_complaint_status(UUID, TEXT, TEXT, TEXT) TO authenticated;
