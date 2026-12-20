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

export async function getAllLeadershipProfilesAdmin(): Promise<LeadershipProfile[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('wtl_leadership_profiles')
    .select('*')
    .order('display_order', { ascending: true });
  if (error || !data) return [];
  return data as LeadershipProfile[];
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
