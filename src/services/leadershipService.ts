import { supabase, isSupabaseConfigured } from '../lib/supabase';

export interface LeadershipProfile {
  id: string;
  full_name_ta: string;
  full_name_en: string;
  designation_ta: string;
  designation_en: string;
  designation_color?: string | null;
  village_ta?: string | null;
  village_en?: string | null;
  bio_ta?: string | null;
  bio_en?: string | null;
  photo_url?: string | null;
  resolved_photo_url?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  facebook_url?: string | null;
  instagram_url?: string | null;
  x_url?: string | null;
  linkedin_url?: string | null;
  youtube_url?: string | null;
  display_order: number;
  is_published: boolean;
}

export function normalizeLeadershipStoragePath(photoUrl?: string | null): string | null {
  if (!photoUrl) return null;
  const trimmed = photoUrl.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('r2:')) return trimmed;

  // Self-heal if an expiring R2 signed URL was previously saved into photo_url
  if (
    (trimmed.includes('.r2.cloudflarestorage.com/') || trimmed.includes('X-Amz-Signature=')) &&
    trimmed.includes('/leadership/')
  ) {
    try {
      const parsed = new URL(trimmed);
      const idx = parsed.pathname.indexOf('/leadership/');
      if (idx !== -1) {
        return `r2:${parsed.pathname.slice(idx + 1)}`;
      }
    } catch {
      // ignore URL parse error
    }
  }

  return trimmed;
}

export async function resolveLeadershipPhotoUrl(photoUrl?: string | null): Promise<string | null> {
  const normalized = normalizeLeadershipStoragePath(photoUrl);
  if (!normalized) return null;
  if (!normalized.startsWith('r2:')) return normalized;
  if (!isSupabaseConfigured || !supabase) return null;

  const { data, error } = await supabase.functions.invoke('r2-presign', {
    body: {
      action: 'public_leadership_photo',
      storage_path: normalized,
    },
  });
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

export async function getPublishedLeadershipProfiles(): Promise<LeadershipProfile[]> {
  if (!isSupabaseConfigured || !supabase) {
    return [];
  }

  const { data, error } = await supabase
    .from('wtl_leadership_profiles')
    .select('*')
    .eq('is_published', true)
    .order('display_order', { ascending: true });

  if (error || !data) {
    return [];
  }

  const profiles = data as LeadershipProfile[];
  return Promise.all(
    profiles.map(async (p) => {
      const normalizedPath = normalizeLeadershipStoragePath(p.photo_url);
      return {
        ...p,
        photo_url: normalizedPath,
        resolved_photo_url: await resolveLeadershipPhotoUrl(normalizedPath),
      };
    })
  );
}

export async function getAllLeadershipProfilesAdmin(): Promise<LeadershipProfile[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('wtl_leadership_profiles')
    .select('*')
    .order('display_order', { ascending: true });
  if (error || !data) return [];
  const profiles = data as LeadershipProfile[];
  return Promise.all(
    profiles.map(async (p) => {
      const normalizedPath = normalizeLeadershipStoragePath(p.photo_url);
      return {
        ...p,
        photo_url: normalizedPath,
        resolved_photo_url: await resolveLeadershipPhotoUrl(normalizedPath),
      };
    })
  );
}

export async function createLeadershipProfile(
  profile: Omit<LeadershipProfile, 'id'>
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase not configured' };
  }
  const { error } = await supabase.from('wtl_leadership_profiles').insert([profile]);
  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function updateLeadershipProfile(
  id: string,
  updates: Partial<LeadershipProfile>
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase not configured' };
  }
  const { error } = await supabase.from('wtl_leadership_profiles').update(updates).eq('id', id);
  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function deleteLeadershipProfile(
  id: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase not configured' };
  }
  const { error } = await supabase.from('wtl_leadership_profiles').delete().eq('id', id);
  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function uploadLeadershipPhoto(
  profileId: string,
  file: File
): Promise<{ success: boolean; storagePath?: string; error?: string }> {
  const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    return { success: false, error: 'Only JPG, JPEG, PNG, and WEBP images are supported.' };
  }
  if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
    return { success: false, error: 'Photo size must be 5 MB or less.' };
  }
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase not configured' };
  }

  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) {
    return { success: false, error: 'Admin authentication required.' };
  }

  const { data: presignData, error: presignErr } = await supabase.functions.invoke('r2-presign', {
    body: {
      action: 'upload_leadership_photo',
      profile_id: profileId,
      filename: file.name,
      content_type: file.type,
      file_size: file.size,
    },
    headers: { Authorization: `Bearer ${token}` },
  });

  if (presignErr || !presignData?.uploadUrl || !presignData?.storagePath) {
    let detailedError = presignData?.error || presignErr?.message || 'Failed to get upload URL.';
    if (presignErr && typeof (presignErr as any).context?.json === 'function') {
      try {
        const errBody = await (presignErr as any).context.json();
        if (errBody?.error) detailedError = errBody.error;
      } catch {
        // ignore JSON parse failure
      }
    }
    return { success: false, error: detailedError };
  }

  const putRes = await fetch(presignData.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': file.type },
    body: file,
  });
  if (!putRes.ok) {
    return { success: false, error: `R2 upload failed (${putRes.status}).` };
  }

  return { success: true, storagePath: presignData.storagePath };
}
