import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  Complaint,
  ComplaintAttachment,
  ComplaintAuditLog,
  ComplaintAssignment,
  ComplaintFormData,
  ComplaintStats,
  ComplaintStatus,
  ComplaintStatusHistory,
  ComplaintSubmissionResult,
  ComplaintTeam,
  ComplaintTrackingResult,
  ComplaintUpdate,
  ComplaintVillage,
  DEFAULT_COMPLAINT_TEAMS,
  INITIAL_KINATHUKADAVU_VILLAGES,
} from '../types/complaint';

const LOCAL_COMPLAINTS_KEY = 'wtl_dev_complaints';
const LOCAL_HISTORY_KEY = 'wtl_dev_complaint_history';
const LOCAL_UPDATES_KEY = 'wtl_dev_complaint_updates';
const LOCAL_ATTACHMENTS_KEY = 'wtl_dev_complaint_attachments';
const LOCAL_VILLAGES_KEY = 'wtl_dev_complaint_villages';
const LOCAL_COUNTER_KEY = 'wtl_dev_complaint_counter';

export const ALLOWED_ATTACHMENT_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
];

export const MAX_PHOTO_SIZE_BYTES = 700 * 1024; // 700 KB
export const MAX_PHOTOS_PER_COMPLAINT = 5;
export const MAX_ATTACHMENTS_PER_COMPLAINT = MAX_PHOTOS_PER_COMPLAINT;

export function normalizeIndianMobile(raw: string): string {
  let digits = (raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  }
  return digits;
}

export function isValidIndianMobile(raw: string): boolean {
  const digits = normalizeIndianMobile(raw);
  return /^[6-9]\d{9}$/.test(digits);
}

export function sanitizeText(input: string, maxLen = 5000): string {
  return (input || '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function validateAttachmentFile(file: File): string | null {
  if (!ALLOWED_ATTACHMENT_TYPES.includes(file.type)) {
    return `${file.name}: Unsupported file type. Allowed: JPG, JPEG, PNG, WebP.`;
  }
  if (file.size <= 0 || file.size > MAX_PHOTO_SIZE_BYTES) {
    return `${file.name}: Compressed photo size exceeds 700 KB limit.`;
  }
  return null;
}

function getLocalList<T>(key: string, fallback: T[] = []): T[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function setLocalList<T>(key: string, data: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Ignore storage quota issues in dev
  }
}

export const complaintService = {
  // ===========================================================================
  // VILLAGES (Public Read + Admin Manageable)
  // ===========================================================================
  async getActiveVillages(): Promise<ComplaintVillage[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('wtl_villages')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })
        .order('name_en', { ascending: true });

      if (!error && data && data.length > 0) {
        return data as ComplaintVillage[];
      }
    }

    if (import.meta.env.DEV && !isSupabaseConfigured) {
      const local = getLocalList<ComplaintVillage>(LOCAL_VILLAGES_KEY, INITIAL_KINATHUKADAVU_VILLAGES);
      return local.filter((v) => v.is_active);
    }

    return INITIAL_KINATHUKADAVU_VILLAGES;
  },

  async getAllVillagesAdmin(): Promise<ComplaintVillage[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('wtl_villages')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('name_en', { ascending: true });
      if (!error && data) return data as ComplaintVillage[];
    }
    return getLocalList<ComplaintVillage>(LOCAL_VILLAGES_KEY, INITIAL_KINATHUKADAVU_VILLAGES);
  },

  async addVillage(nameEn: string, nameTa: string): Promise<{ success: boolean; error?: string }> {
    const cleanEn = sanitizeText(nameEn, 100);
    const cleanTa = sanitizeText(nameTa, 100) || cleanEn;
    if (!cleanEn) return { success: false, error: 'Village name is required.' };

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('wtl_villages')
        .insert({ name_en: cleanEn, name_ta: cleanTa, is_active: true, sort_order: 50 });
      if (error) return { success: false, error: error.message };
      return { success: true };
    }

    if (import.meta.env.DEV) {
      const list = getLocalList<ComplaintVillage>(LOCAL_VILLAGES_KEY, INITIAL_KINATHUKADAVU_VILLAGES);
      list.push({
        id: `v-${Date.now()}`,
        name_en: cleanEn,
        name_ta: cleanTa,
        is_active: true,
        sort_order: 50,
      });
      setLocalList(LOCAL_VILLAGES_KEY, list);
      return { success: true };
    }

    return { success: false, error: 'Database not configured.' };
  },

  async toggleVillageActive(id: string, isActive: boolean): Promise<boolean> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('wtl_villages')
        .update({ is_active: isActive })
        .eq('id', id);
      return !error;
    }
    if (import.meta.env.DEV) {
      const list = getLocalList<ComplaintVillage>(LOCAL_VILLAGES_KEY, INITIAL_KINATHUKADAVU_VILLAGES);
      const updated = list.map((v) => (v.id === id ? { ...v, is_active: isActive } : v));
      setLocalList(LOCAL_VILLAGES_KEY, updated);
      return true;
    }
    return false;
  },

  // ===========================================================================
  // PUBLIC SUBMISSION (Secure RPC + Private Storage Upload)
  // ===========================================================================
  async submitComplaint(
    form: ComplaintFormData,
    files: File[] = []
  ): Promise<{ success: boolean; data?: ComplaintSubmissionResult; error?: string }> {
    const cleanMobile = normalizeIndianMobile(form.mobile_number);
    if (!isValidIndianMobile(cleanMobile)) {
      return { success: false, error: 'சரியான 10 இலக்க கைபேசி எண்ணை உள்ளிடவும் / Please enter a valid 10-digit Indian mobile number.' };
    }

    const finalVillage =
      form.village === '__OTHER__'
        ? sanitizeText(form.other_village, 120)
        : sanitizeText(form.village, 120);

    if (!finalVillage) {
      return { success: false, error: 'ஊர் / கிராமம் அவசியம் / Village / Town is required.' };
    }

    // Validate attachments before submitting
    if (files.length > MAX_ATTACHMENTS_PER_COMPLAINT) {
      return { success: false, error: `Maximum ${MAX_ATTACHMENTS_PER_COMPLAINT} attachments allowed.` };
    }
    for (const f of files) {
      const fileErr = validateAttachmentFile(f);
      if (fileErr) return { success: false, error: fileErr };
    }

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.rpc('submit_public_complaint', {
          p_full_name: sanitizeText(form.full_name, 150),
          p_mobile_number: cleanMobile,
          p_email: sanitizeText(form.email, 150) || null,
          p_village: finalVillage,
          p_ward_number: sanitizeText(form.ward_number, 40) || null,
          p_street_area: sanitizeText(form.street_area, 200),
          p_category: sanitizeText(form.category, 150),
          p_title: sanitizeText(form.title, 200),
          p_description: sanitizeText(form.description, 5000),
          p_problem_location: sanitizeText(form.problem_location, 250) || null,
          p_landmark: sanitizeText(form.landmark, 200) || null,
          p_privacy_consent: form.privacy_consent,
        });

        if (error) {
          return { success: false, error: error.message || 'Complaint submission failed.' };
        }

        const result = data as ComplaintSubmissionResult;

        // Upload compressed photos to Cloudflare R2 (with Supabase Storage fallback) & register metadata
        for (const file of files) {
          let storedPath: string | null = null;

          try {
            console.info(`[Upload] Requesting R2 presigned URL for ${file.name} (${file.type}, ${file.size} bytes)`);
            const { data: presignData, error: presignErr } = await supabase.functions.invoke('r2-presign', {
              body: {
                action: 'upload',
                complaint_number: result.complaint_number,
                filename: file.name,
                content_type: file.type,
                file_size: file.size,
              },
            });

            if (presignErr) {
              const ctx = (presignErr as any).context;
              const status = ctx?.status ?? 'unknown';
              let bodyText = '';
              try {
                if (ctx && typeof ctx.text === 'function') {
                  bodyText = await ctx.text();
                }
              } catch {
                // ignore body read error
              }
              console.warn(
                `[Upload] r2-presign error (${status}) for ${file.name}:`,
                presignErr.message,
                bodyText ? `| Response: ${bodyText.slice(0, 300)}` : ''
              );
            } else if (!presignData?.uploadUrl || !presignData?.storagePath) {
              console.warn(`[Upload] r2-presign returned incomplete payload for ${file.name}.`);
            } else {
              const presignHost = (() => {
                try {
                  return new URL(presignData.uploadUrl).host;
                } catch {
                  return 'invalid-url';
                }
              })();
              console.info(`[Upload] Sending R2 PUT to ${presignHost} for ${presignData.storagePath}`);

              const putRes = await fetch(presignData.uploadUrl, {
                method: 'PUT',
                headers: { 'Content-Type': file.type },
                body: file,
              });
              if (putRes.ok) {
                console.info(`[Upload] R2 PUT succeeded (${putRes.status}) for ${presignData.storagePath}`);
                storedPath = presignData.storagePath;
              } else {
                const errText = await putRes.text().catch(() => '');
                console.warn(
                  `[Upload] R2 PUT failed (${putRes.status} ${putRes.statusText}) for ${file.name}: ${errText.slice(0, 300)}`
                );
              }
            }
          } catch (r2Err) {
            console.warn(`[Upload] R2 upload exception for ${file.name}, falling back to Supabase Storage:`, r2Err);
          }

          if (!storedPath) {
            const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
            const fallbackPath = `${result.complaint_number}/${safeName}`;
            const { error: uploadErr } = await supabase.storage
              .from('complaint-attachments')
              .upload(fallbackPath, file, { contentType: file.type, upsert: false });

            if (!uploadErr) {
              storedPath = fallbackPath;
            }
          }

          if (storedPath) {
            await supabase.rpc('add_complaint_attachment', {
              p_complaint_id: result.id,
              p_complaint_number: result.complaint_number,
              p_storage_path: storedPath,
              p_original_filename: file.name,
              p_file_type: file.type,
              p_file_size: file.size,
            });
          }
        }

        return { success: true, data: result };
      } catch (err: any) {
        return { success: false, error: err?.message || 'Network error while submitting complaint.' };
      }
    }

    // Local development fallback (strictly DEV when Supabase not configured)
    if (import.meta.env.DEV && !isSupabaseConfigured) {
      const seq = Number(localStorage.getItem(LOCAL_COUNTER_KEY) || '0') + 1;
      localStorage.setItem(LOCAL_COUNTER_KEY, String(seq));
      const year = new Date().getFullYear();
      const complaintNumber = `WTL-${year}-${String(seq).padStart(6, '0')}`;
      const now = new Date().toISOString();
      const id = crypto.randomUUID ? crypto.randomUUID() : `cmp-${Date.now()}`;

      const newComplaint: Complaint = {
        id,
        complaint_number: complaintNumber,
        full_name: sanitizeText(form.full_name, 150),
        mobile_number: cleanMobile,
        email: sanitizeText(form.email, 150) || null,
        village: finalVillage,
        ward_number: sanitizeText(form.ward_number, 40) || null,
        street_area: sanitizeText(form.street_area, 200),
        category: sanitizeText(form.category, 150),
        title: sanitizeText(form.title, 200),
        description: sanitizeText(form.description, 5000),
        problem_location: sanitizeText(form.problem_location, 250) || null,
        landmark: sanitizeText(form.landmark, 200) || null,
        status: 'received',
        privacy_consent: true,
        created_at: now,
        updated_at: now,
      };

      const complaints = getLocalList<Complaint>(LOCAL_COMPLAINTS_KEY);
      complaints.unshift(newComplaint);
      setLocalList(LOCAL_COMPLAINTS_KEY, complaints);

      const history = getLocalList<ComplaintStatusHistory>(LOCAL_HISTORY_KEY);
      history.push({
        id: `hist-${Date.now()}`,
        complaint_id: id,
        previous_status: null,
        new_status: 'received',
        changed_by_label: 'System',
        public_note: 'புகார் பெறப்பட்டது / Complaint received and registered for review.',
        created_at: now,
      });
      setLocalList(LOCAL_HISTORY_KEY, history);

      return {
        success: true,
        data: {
          id,
          complaint_number: complaintNumber,
          category: newComplaint.category,
          status: 'received',
          created_at: now,
        },
      };
    }

    return { success: false, error: 'Database connection is not configured.' };
  },

  // ===========================================================================
  // PUBLIC TRACKING (Secure RPC - Requires both Reference No & Mobile No)
  // ===========================================================================
  async trackComplaint(
    complaintNumber: string,
    mobileNumber: string
  ): Promise<ComplaintTrackingResult> {
    const cleanNumber = sanitizeText(complaintNumber, 40).toUpperCase();
    const cleanMobile = normalizeIndianMobile(mobileNumber);

    if (!cleanNumber || !isValidIndianMobile(cleanMobile)) {
      return { found: false, status_history: [], public_updates: [] };
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.rpc('track_public_complaint', {
        p_complaint_number: cleanNumber,
        p_mobile_number: cleanMobile,
      });

      if (error || !data || !data.found) {
        return { found: false, status_history: [], public_updates: [] };
      }

      const rawEvidence: ComplaintAttachment[] = data.public_evidence || [];
      const publicEvidence: ComplaintAttachment[] = await Promise.all(
        rawEvidence.map(async (att) => {
          if (att.storage_path?.startsWith('r2:')) {
            const signedUrl = await this.getPublicEvidenceSignedUrl(att.storage_path);
            return { ...att, signedUrl };
          }
          return att;
        })
      );

      return {
        found: true,
        complaint: data.complaint,
        status_history: data.status_history || [],
        public_updates: data.public_updates || [],
        public_evidence: publicEvidence,
      };
    }

    // Local dev fallback
    if (import.meta.env.DEV && !isSupabaseConfigured) {
      const complaints = getLocalList<Complaint>(LOCAL_COMPLAINTS_KEY);
      const match = complaints.find(
        (c) =>
          c.complaint_number.toUpperCase() === cleanNumber &&
          c.mobile_number === cleanMobile
      );
      if (!match) return { found: false, status_history: [], public_updates: [] };

      const history = getLocalList<ComplaintStatusHistory>(LOCAL_HISTORY_KEY)
        .filter((h) => h.complaint_id === match.id)
        .map(({ internal_note: _omit, ...safe }) => safe);
      const updates = getLocalList<ComplaintUpdate>(LOCAL_UPDATES_KEY).filter(
        (u) => u.complaint_id === match.id
      );

      return {
        found: true,
        complaint: {
          complaint_number: match.complaint_number,
          title: match.title,
          category: match.category,
          village: match.village,
          status: match.status,
          assigned_team_name: match.assigned_team_name || null,
          created_at: match.created_at,
          updated_at: match.updated_at,
          resolved_at: match.resolved_at,
          closed_at: match.closed_at,
        },
        status_history: history,
        public_updates: updates,
      };
    }

    return { found: false, status_history: [], public_updates: [] };
  },

  // ===========================================================================
  // ADMIN PORTAL OPERATIONS
  // ===========================================================================
  async getAdminTeams(): Promise<ComplaintTeam[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('wtl_complaint_teams')
        .select('*')
        .eq('is_active', true)
        .order('team_name', { ascending: true });
      if (!error && data) return data as ComplaintTeam[];
    }
    return DEFAULT_COMPLAINT_TEAMS.map((name, idx) => ({
      id: `team-${idx + 1}`,
      team_name: name,
      is_active: true,
    }));
  },

  async getAdminCoordinators(): Promise<{ id: string; full_name: string; role: string }[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, role')
        .in('role', ['admin', 'coordinator'])
        .eq('is_active', true);
      if (!error && data) return data;
    }
    return [];
  },

  async getAllComplaintsAdmin(): Promise<Complaint[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('wtl_complaints')
        .select(`
          *,
          team:wtl_complaint_teams(team_name)
        `)
        .order('created_at', { ascending: false });

      if (error) {
        // Fallback without foreign-key join in case relationship/RLS on teams blocks the join
        const { data: plainData, error: plainError } = await supabase
          .from('wtl_complaints')
          .select('*')
          .order('created_at', { ascending: false });

        if (plainError) {
          console.error('Error fetching complaints:', plainError.message);
          throw new Error(plainError.message || 'Failed to load complaints.');
        }

        return (plainData || []).map((row: any) => ({
          ...row,
          assigned_team_name: null,
        }));
      }

      return (data || []).map((row: any) => ({
        ...row,
        assigned_team_name: row.team?.team_name || null,
      }));
    }

    if (import.meta.env.DEV && !isSupabaseConfigured) {
      return getLocalList<Complaint>(LOCAL_COMPLAINTS_KEY);
    }

    return [];
  },

  computeStats(complaints: Complaint[]): ComplaintStats {
    return {
      total: complaints.length,
      received: complaints.filter((c) => c.status === 'received').length,
      under_review: complaints.filter((c) => c.status === 'under_review').length,
      forwarded: complaints.filter((c) => c.status === 'forwarded_to_department').length,
      action_in_progress: complaints.filter((c) => c.status === 'action_in_progress').length,
      resolved: complaints.filter((c) => c.status === 'resolved').length,
      closed: complaints.filter((c) => c.status === 'closed').length,
    };
  },

  async getComplaintDetailsAdmin(complaintId: string): Promise<{
    attachments: ComplaintAttachment[];
    history: ComplaintStatusHistory[];
    updates: ComplaintUpdate[];
    assignments: ComplaintAssignment[];
    auditLogs: ComplaintAuditLog[];
  }> {
    if (isSupabaseConfigured && supabase) {
      const [attRes, histRes, updRes, assignRes, auditRes] = await Promise.all([
        supabase
          .from('wtl_complaint_attachments')
          .select('*')
          .eq('complaint_id', complaintId)
          .order('uploaded_at', { ascending: false }),
        supabase
          .from('wtl_complaint_status_history')
          .select('*')
          .eq('complaint_id', complaintId)
          .order('created_at', { ascending: true }),
        supabase
          .from('wtl_complaint_updates')
          .select('*')
          .eq('complaint_id', complaintId)
          .order('created_at', { ascending: false }),
        supabase
          .from('wtl_complaint_assignments')
          .select('*, team:wtl_complaint_teams(team_name)')
          .eq('complaint_id', complaintId)
          .order('assigned_at', { ascending: false }),
        supabase
          .from('wtl_complaint_audit_logs')
          .select('*')
          .eq('complaint_id', complaintId)
          .order('created_at', { ascending: false }),
      ]);

      // Generate signed URLs for private attachments (R2 + legacy Supabase Storage)
      const attachmentsWithUrls: ComplaintAttachment[] = await Promise.all(
        (attRes.data || []).map(async (att: ComplaintAttachment) => {
          if (att.storage_path.startsWith('r2:')) {
            try {
              const { data: r2Signed } = await supabase!.functions.invoke('r2-presign', {
                body: { action: 'download', storage_path: att.storage_path },
              });
              return { ...att, signedUrl: r2Signed?.signedUrl || null };
            } catch {
              return { ...att, signedUrl: null };
            }
          }

          const { data: signed } = await supabase!.storage
            .from('complaint-attachments')
            .createSignedUrl(att.storage_path, 3600);
          return { ...att, signedUrl: signed?.signedUrl || null };
        })
      );

      return {
        attachments: attachmentsWithUrls,
        history: (histRes.data || []) as ComplaintStatusHistory[],
        updates: (updRes.data || []) as ComplaintUpdate[],
        assignments: (assignRes.data || []).map((a: any) => ({
          ...a,
          team_name: a.team?.team_name || null,
        })),
        auditLogs: (auditRes.data || []) as ComplaintAuditLog[],
      };
    }

    // Local dev fallback
    return {
      attachments: getLocalList<ComplaintAttachment>(LOCAL_ATTACHMENTS_KEY).filter(
        (a) => a.complaint_id === complaintId
      ),
      history: getLocalList<ComplaintStatusHistory>(LOCAL_HISTORY_KEY).filter(
        (h) => h.complaint_id === complaintId
      ),
      updates: getLocalList<ComplaintUpdate>(LOCAL_UPDATES_KEY).filter(
        (u) => u.complaint_id === complaintId
      ),
      assignments: [],
      auditLogs: [],
    };
  },

  async updateComplaintStatusAdmin(
    complaintId: string,
    newStatus: ComplaintStatus,
    publicNote: string,
    internalNote: string
  ): Promise<{ success: boolean; error?: string }> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.rpc('admin_update_complaint_status', {
        p_complaint_id: complaintId,
        p_new_status: newStatus,
        p_public_note: sanitizeText(publicNote, 1000) || null,
        p_internal_note: sanitizeText(internalNote, 2000) || null,
      });
      if (error) return { success: false, error: error.message };
      return { success: true };
    }

    if (import.meta.env.DEV) {
      const complaints = getLocalList<Complaint>(LOCAL_COMPLAINTS_KEY);
      const target = complaints.find((c) => c.id === complaintId);
      if (!target) return { success: false, error: 'Not found' };
      const prev = target.status;
      target.status = newStatus;
      target.updated_at = new Date().toISOString();
      if (newStatus === 'resolved') target.resolved_at = target.updated_at;
      if (newStatus === 'closed') target.closed_at = target.updated_at;
      setLocalList(LOCAL_COMPLAINTS_KEY, complaints);

      const history = getLocalList<ComplaintStatusHistory>(LOCAL_HISTORY_KEY);
      history.push({
        id: `hist-${Date.now()}`,
        complaint_id: complaintId,
        previous_status: prev,
        new_status: newStatus,
        changed_by_label: 'Admin',
        public_note: publicNote || null,
        internal_note: internalNote || null,
        created_at: target.updated_at,
      });
      setLocalList(LOCAL_HISTORY_KEY, history);
      return { success: true };
    }

    return { success: false, error: 'Database not configured' };
  },

  async addPublicUpdateAdmin(
    complaintId: string,
    updateTitle: string,
    publicMessage: string
  ): Promise<{ success: boolean; error?: string }> {
    const title = sanitizeText(updateTitle, 200);
    const msg = sanitizeText(publicMessage, 2000);
    if (!title || !msg) return { success: false, error: 'Title and message are required.' };

    if (isSupabaseConfigured && supabase) {
      const { data: userData } = await supabase.auth.getUser();
      const { error } = await supabase.from('wtl_complaint_updates').insert({
        complaint_id: complaintId,
        update_title: title,
        public_message: msg,
        created_by: userData.user?.id || null,
      });
      if (error) return { success: false, error: error.message };

      await supabase.from('wtl_complaint_audit_logs').insert({
        complaint_id: complaintId,
        action: 'public_update_added',
        actor_id: userData.user?.id || null,
        actor_email: userData.user?.email || null,
        details: { update_title: title },
      });

      return { success: true };
    }

    if (import.meta.env.DEV) {
      const updates = getLocalList<ComplaintUpdate>(LOCAL_UPDATES_KEY);
      updates.unshift({
        id: `upd-${Date.now()}`,
        complaint_id: complaintId,
        update_title: title,
        public_message: msg,
        created_at: new Date().toISOString(),
      });
      setLocalList(LOCAL_UPDATES_KEY, updates);
      return { success: true };
    }

    return { success: false, error: 'Database not configured' };
  },

  async assignTeamAdmin(
    complaintId: string,
    teamId: string,
    teamName: string,
    assignedUserId: string | null,
    assignmentNote: string
  ): Promise<{ success: boolean; error?: string }> {
    if (isSupabaseConfigured && supabase) {
      const { data: userData } = await supabase.auth.getUser();
      const { error: updErr } = await supabase
        .from('wtl_complaints')
        .update({
          assigned_team_id: teamId || null,
          assigned_user_id: assignedUserId || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', complaintId);

      if (updErr) return { success: false, error: updErr.message };

      await supabase.from('wtl_complaint_assignments').insert({
        complaint_id: complaintId,
        team_id: teamId || null,
        assigned_user_id: assignedUserId || null,
        assigned_by: userData.user?.id || null,
        assignment_note: sanitizeText(assignmentNote, 500) || null,
      });

      await supabase.from('wtl_complaint_audit_logs').insert({
        complaint_id: complaintId,
        action: 'team_assigned',
        actor_id: userData.user?.id || null,
        actor_email: userData.user?.email || null,
        details: { team_name: teamName, assigned_user_id: assignedUserId },
      });

      return { success: true };
    }

    if (import.meta.env.DEV) {
      const complaints = getLocalList<Complaint>(LOCAL_COMPLAINTS_KEY);
      const target = complaints.find((c) => c.id === complaintId);
      if (target) {
        target.assigned_team_id = teamId;
        target.assigned_team_name = teamName;
        target.updated_at = new Date().toISOString();
        setLocalList(LOCAL_COMPLAINTS_KEY, complaints);
        return { success: true };
      }
    }

    return { success: false, error: 'Database not configured' };
  },

  async uploadActionEvidenceAdmin(
    complaintId: string,
    complaintNumber: string,
    file: File,
    isPublished = false
  ): Promise<{ success: boolean; storagePath?: string; error?: string }> {
    return this.uploadActionEvidencePhoto(complaintId, complaintNumber, null, file, isPublished);
  },

  async toggleEvidencePublished(
    attachmentId: string,
    isPublished: boolean
  ): Promise<{ success: boolean; is_published?: boolean; error?: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, error: 'Database not configured.' };
    }
    const { data, error } = await supabase
      .from('wtl_complaint_attachments')
      .update({ is_published: isPublished })
      .eq('id', attachmentId)
      .eq('is_action_evidence', true)
      .select('id, is_published')
      .maybeSingle();

    if (error) return { success: false, error: error.message };
    if (!data) {
      return { success: false, error: 'Permission denied or action evidence record not found.' };
    }
    return { success: true, is_published: data.is_published };
  },

  async uploadActionEvidencePhoto(
    complaintId: string,
    complaintNumber: string,
    updateId: string | null,
    file: File,
    isPublished: boolean
  ): Promise<{ success: boolean; storagePath?: string; error?: string }> {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      return { success: false, error: 'Only JPG, JPEG, PNG, and WEBP images are supported.' };
    }
    if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
      return { success: false, error: 'Image size must be 5 MB or less.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, error: 'Storage upload requires Supabase configuration.' };
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) {
      return { success: false, error: 'Admin authentication required.' };
    }

    const isUuid = Boolean(updateId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(updateId));

    const { data: presignData, error: presignErr } = await supabase.functions.invoke('r2-presign', {
      body: {
        action: 'upload_evidence',
        complaint_number: complaintNumber,
        ...(isUuid ? { update_id: updateId } : {}),
        filename: file.name,
        content_type: file.type,
        file_size: file.size,
      },
      headers: { Authorization: `Bearer ${token}` },
    });

    if (presignErr || !presignData?.uploadUrl || !presignData?.storagePath) {
      return { success: false, error: presignErr?.message || presignData?.error || 'Failed to get upload URL.' };
    }

    const putRes = await fetch(presignData.uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': file.type },
      body: file,
    });
    if (!putRes.ok) {
      return { success: false, error: `R2 upload failed (${putRes.status}).` };
    }

    const { data: userData } = await supabase.auth.getUser();
    const { error: dbErr } = await supabase.from('wtl_complaint_attachments').insert({
      complaint_id: complaintId,
      ...(isUuid ? { update_id: updateId } : {}),
      storage_path: presignData.storagePath,
      original_filename: file.name,
      file_type: file.type,
      file_size: file.size,
      is_action_evidence: true,
      is_published: isPublished,
      uploaded_by: userData.user?.email || 'admin',
    });

    if (dbErr) {
      return { success: false, error: dbErr.message };
    }

    return { success: true, storagePath: presignData.storagePath };
  },

  async getPublicEvidenceSignedUrl(storagePath: string): Promise<string | null> {
    if (!isSupabaseConfigured || !supabase || !storagePath.startsWith('r2:')) {
      return null;
    }
    const { data, error } = await supabase.functions.invoke('r2-presign', {
      body: {
        action: 'public_evidence_download',
        storage_path: storagePath,
      },
    });
    if (error || !data?.signedUrl) return null;
    return data.signedUrl;
  },
};
