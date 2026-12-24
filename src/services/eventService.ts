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

const R2_PUBLIC_BASE_URL = 'https://wetheleader-leadership-media.shermonindustry.workers.dev';

export function resolveActivityImageUrl(imagePath?: string | null): string | null {
  if (!imagePath) return null;
  const trimmed = imagePath.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('r2:')) {
    const key = trimmed.slice(3).replace(/^\/+/, '');
    if (!key) return null;
    return `${R2_PUBLIC_BASE_URL.replace(/\/+$/, '')}/${key}`;
  }

  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }

  if (trimmed.startsWith('/')) {
    return trimmed;
  }

  return `${R2_PUBLIC_BASE_URL.replace(/\/+$/, '')}/${trimmed.replace(/^\/+/, '')}`;
}

function mapActivityRowToEventRecord(row: any): EventRecord {
  const coverImageUrl = resolveActivityImageUrl(row.image_path) || undefined;

  return {
    id: row.id,
    title_ta: row.title_tamil || '',
    title_en: row.title_english || '',
    subtitle_ta: row.subtitle_tamil || undefined,
    subtitle_en: row.subtitle_english || undefined,
    slug: row.id,
    event_date: row.activity_date || row.created_at || '',
    location: row.location || '',
    description_ta: row.description_tamil || undefined,
    description_en: row.description_english || undefined,
    cover_image_url: coverImageUrl,
    social_links: Array.isArray(row.social_links) ? row.social_links : [],
    is_published: Boolean(row.is_published),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function fetchAllEvents(): Promise<EventRecord[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('activities')
    .select('*')
    .order('activity_date', { ascending: false, nullsFirst: false });
  if (error) {
    console.error('fetchAllEvents error:', error.message);
    return [];
  }
  return (data || []).map(mapActivityRowToEventRecord);
}

export async function fetchPublishedEvents(): Promise<EventRecord[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('activities')
    .select('*')
    .eq('is_published', true)
    .order('activity_date', { ascending: false, nullsFirst: false });
  if (error) {
    console.error('fetchPublishedEvents error:', error.message);
    return [];
  }
  return (data || []).map(mapActivityRowToEventRecord);
}

export async function fetchEventBySlugOrId(slugOrId: string): Promise<EventRecord | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('activities')
    .select('*')
    .eq('id', slugOrId)
    .eq('is_published', true)
    .maybeSingle();
  if (error) {
    console.error('fetchEventBySlugOrId error:', error.message);
    return null;
  }
  return data ? mapActivityRowToEventRecord(data) : null;
}
