import { supabase, isSupabaseConfigured } from '../lib/supabase';

export interface EventSocialLink {
  label: string;
  url: string;
}

export interface EventRecord {
  id: string;
  title_ta: string;
  title_en?: string;
  subtitle_ta?: string;
  subtitle_en?: string;
  slug?: string;
  event_date: string;
  location: string;
  description?: string;
  description_ta?: string;
  description_en?: string;
  cover_image_url?: string;
  gallery_image_urls?: string[];
  youtube_url?: string;
  social_links?: EventSocialLink[];
  status?: 'draft' | 'published';
  is_published: boolean;
  created_at?: string;
  updated_at?: string;
}

export function generateEventSlug(titleEn?: string, titleTa?: string, date?: string): string {
  const base = (titleEn || titleTa || 'event')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const suffix = date ? `-${date}` : `-${Date.now().toString(36)}`;
  return `${base || 'event'}${suffix}`;
}

export function extractYouTubeVideoId(url?: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    if (parsed.hostname.includes('youtu.be')) {
      return parsed.pathname.replace('/', '').split('/')[0] || null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      if (parsed.pathname.startsWith('/shorts/')) {
        return parsed.pathname.split('/')[2] || null;
      }
      if (parsed.pathname.startsWith('/embed/')) {
        return parsed.pathname.split('/')[2] || null;
      }
      return parsed.searchParams.get('v');
    }
  } catch {
    return null;
  }
  return null;
}

export async function uploadEventImageToR2(
  file: File,
  onProgress?: (pct: number) => void
): Promise<string> {
  const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type.toLowerCase())) {
    throw new Error('Only JPG, JPEG, PNG, and WEBP images are allowed.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Image size must be 10 MB or less.');
  }

  onProgress?.(15);
  let accessToken = '';
  if (isSupabaseConfigured && supabase) {
    const { data: { session } } = await supabase.auth.getSession();
    accessToken = session?.access_token || '';
  }

  const presignRes = await fetch('/api/r2-presign', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    body: JSON.stringify({
      fileName: file.name,
      contentType: file.type,
      fileSize: file.size,
    }),
  });

  if (!presignRes.ok) {
    if (presignRes.status === 401) throw new Error('Login required.');
    if (presignRes.status === 403) throw new Error('Admin permission required.');
    const err = await presignRes.json().catch(() => ({}));
    if (presignRes.status === 400) throw new Error(err.error || 'Invalid file.');
    throw new Error(err.error || 'Upload service error.');
  }

  const { uploadUrl, publicUrl } = await presignRes.json();
  onProgress?.(45);

  const putRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': file.type },
    body: file,
  });

  if (!putRes.ok) {
    throw new Error('Failed to upload image to Cloudflare R2.');
  }

  onProgress?.(100);
  return publicUrl;
}

export async function fetchAllEvents(): Promise<EventRecord[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data } = await supabase
    .from('wtl_events')
    .select('*')
    .order('event_date', { ascending: false });
  return (data as EventRecord[]) || [];
}

export async function fetchPublishedEvents(): Promise<EventRecord[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data } = await supabase
    .from('wtl_events')
    .select('*')
    .eq('is_published', true)
    .order('event_date', { ascending: false });
  return (data as EventRecord[]) || [];
}

export async function fetchEventBySlugOrId(slugOrId: string): Promise<EventRecord | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data: bySlug } = await supabase
    .from('wtl_events')
    .select('*')
    .eq('slug', slugOrId)
    .eq('is_published', true)
    .maybeSingle();
  if (bySlug) return bySlug as EventRecord;

  const { data: byId } = await supabase
    .from('wtl_events')
    .select('*')
    .eq('id', slugOrId)
    .eq('is_published', true)
    .maybeSingle();
  return (byId as EventRecord) || null;
}
