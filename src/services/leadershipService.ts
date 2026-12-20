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
  phone?: string | null;
  whatsapp?: string | null;
  facebook_url?: string | null;
  instagram_url?: string | null;
  x_url?: string | null;
  linkedin_url?: string | null;
  display_order: number;
  is_published: boolean;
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

  return data as LeadershipProfile[];
}
