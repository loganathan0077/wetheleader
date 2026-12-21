export type ComplaintStatus =
  | 'received'
  | 'under_review'
  | 'additional_info_required'
  | 'forwarded_to_department'
  | 'action_in_progress'
  | 'resolved'
  | 'closed'
  | 'unable_to_resolve';

export interface ComplaintCategoryItem {
  id: string;
  labelTa: string;
  labelEn: string;
}

export const COMPLAINT_CATEGORIES: ComplaintCategoryItem[] = [
  { id: 'குடிநீர் பிரச்சினை', labelTa: 'குடிநீர் பிரச்சினை', labelEn: 'Drinking Water Issue' },
  { id: 'சாலை மற்றும் போக்குவரத்து', labelTa: 'சாலை மற்றும் போக்குவரத்து', labelEn: 'Road & Traffic' },
  { id: 'தெருவிளக்கு பிரச்சினை', labelTa: 'தெருவிளக்கு பிரச்சினை', labelEn: 'Street Light Issue' },
  { id: 'கழிவுநீர் மற்றும் வடிகால்', labelTa: 'கழிவுநீர் மற்றும் வடிகால்', labelEn: 'Sewage & Drainage' },
  { id: 'குப்பை மற்றும் தூய்மை', labelTa: 'குப்பை மற்றும் தூய்மை', labelEn: 'Waste & Cleanliness' },
  { id: 'சுகாதாரம் மற்றும் மருத்துவ வசதிகள்', labelTa: 'சுகாதாரம் மற்றும் மருத்துவ வசதிகள்', labelEn: 'Health & Medical Facilities' },
  { id: 'கல்வி மற்றும் பள்ளி தொடர்பான பிரச்சினைகள்', labelTa: 'கல்வி மற்றும் பள்ளி தொடர்பான பிரச்சினைகள்', labelEn: 'Education & School Issues' },
  { id: 'அரசு நலத்திட்டங்கள் தொடர்பான குறைகள்', labelTa: 'அரசு நலத்திட்டங்கள் தொடர்பான குறைகள்', labelEn: 'Government Welfare Schemes' },
  { id: 'விவசாயம் மற்றும் விவசாயிகள் பிரச்சினைகள்', labelTa: 'விவசாயம் மற்றும் விவசாயிகள் பிரச்சினைகள்', labelEn: 'Agriculture & Farmers Issues' },
  { id: 'பொதுப் பாதுகாப்பு', labelTa: 'பொதுப் பாதுகாப்பு', labelEn: 'Public Safety' },
  { id: 'பேருந்து மற்றும் பொதுப் போக்குவரத்து', labelTa: 'பேருந்து மற்றும் பொதுப் போக்குவரத்து', labelEn: 'Bus & Public Transport' },
  { id: 'சுற்றுச்சூழல் மற்றும் நீர்நிலைகள்', labelTa: 'சுற்றுச்சூழல் மற்றும் நீர்நிலைகள்', labelEn: 'Environment & Water Bodies' },
  { id: 'அரசு அலுவலக சேவை தொடர்பான குறைகள்', labelTa: 'அரசு அலுவலக சேவை தொடர்பான குறைகள்', labelEn: 'Government Office Services' },
  { id: 'இதர பிரச்சினைகள்', labelTa: 'இதர பிரச்சினைகள்', labelEn: 'Other Issues' },
];

export interface ComplaintStatusMeta {
  value: ComplaintStatus;
  labelTa: string;
  labelEn: string;
  badgeClass: string;
  dotClass: string;
  stepOrder: number;
}

export const COMPLAINT_STATUSES: ComplaintStatusMeta[] = [
  {
    value: 'received',
    labelTa: 'புகார் பெறப்பட்டது',
    labelEn: 'Received',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    dotClass: 'bg-blue-500',
    stepOrder: 1,
  },
  {
    value: 'under_review',
    labelTa: 'ஆய்வில் உள்ளது',
    labelEn: 'Under Review',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dotClass: 'bg-indigo-500',
    stepOrder: 2,
  },
  {
    value: 'additional_info_required',
    labelTa: 'கூடுதல் தகவல் தேவை',
    labelEn: 'Additional Information Required',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
    stepOrder: 3,
  },
  {
    value: 'forwarded_to_department',
    labelTa: 'சம்பந்தப்பட்ட துறைக்கு அனுப்பப்பட்டது',
    labelEn: 'Forwarded to Department',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
    dotClass: 'bg-purple-500',
    stepOrder: 4,
  },
  {
    value: 'action_in_progress',
    labelTa: 'நடவடிக்கை நடைபெறுகிறது',
    labelEn: 'Action in Progress',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
    dotClass: 'bg-[#E98A32]',
    stepOrder: 5,
  },
  {
    value: 'resolved',
    labelTa: 'தீர்வு காணப்பட்டது',
    labelEn: 'Resolved',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-[#91BD32]',
    stepOrder: 6,
  },
  {
    value: 'closed',
    labelTa: 'முடிக்கப்பட்டது',
    labelEn: 'Closed',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    dotClass: 'bg-slate-600',
    stepOrder: 7,
  },
  {
    value: 'unable_to_resolve',
    labelTa: 'தீர்வு காண இயலவில்லை',
    labelEn: 'Unable to Resolve',
    badgeClass: 'bg-red-50 text-red-700 border-red-200',
    dotClass: 'bg-red-500',
    stepOrder: 8,
  },
];

export function getComplaintStatusMeta(status: string): ComplaintStatusMeta {
  return (
    COMPLAINT_STATUSES.find((s) => s.value === status) || COMPLAINT_STATUSES[0]
  );
}

export const DEFAULT_COMPLAINT_TEAMS = [
  'Village Coordination Team',
  'Public Issues Team',
  'Infrastructure Team',
  'Water and Sanitation Team',
  'Road and Transport Team',
  'Agriculture Team',
  'Education Team',
  'Healthcare Team',
  'IT and Documentation Team',
  'General Coordination Team',
];

export interface ComplaintVillage {
  id: string;
  name_en: string;
  name_ta: string;
  is_active: boolean;
  sort_order: number;
}

export const INITIAL_KINATHUKADAVU_VILLAGES: ComplaintVillage[] = [
  { id: 'v-1', name_en: 'Kinathukadavu', name_ta: 'கிணத்துக்கடவு', is_active: true, sort_order: 1 },
  { id: 'v-2', name_en: 'Kodangipalayam', name_ta: 'கோடங்கிபாளையம்', is_active: true, sort_order: 2 },
  { id: 'v-3', name_en: 'Sokkanur', name_ta: 'சொக்கனூர்', is_active: true, sort_order: 3 },
  { id: 'v-4', name_en: 'Solavampalayam', name_ta: 'சோழவம்பாளையம்', is_active: true, sort_order: 4 },
  { id: 'v-5', name_en: 'Vadasithur', name_ta: 'வடசித்தூர்', is_active: true, sort_order: 5 },
  { id: 'v-6', name_en: 'Nallattipalayam', name_ta: 'நல்லாட்டிபாளையம்', is_active: true, sort_order: 6 },
  { id: 'v-7', name_en: 'Kondampatti', name_ta: 'கொண்டம்பட்டி', is_active: true, sort_order: 7 },
  { id: 'v-8', name_en: 'Muthur', name_ta: 'முத்தூர்', is_active: true, sort_order: 8 },
  { id: 'v-9', name_en: 'Devanampalayam', name_ta: 'தேவனாம்பாளையம்', is_active: true, sort_order: 9 },
  { id: 'v-10', name_en: 'Arasampalayam', name_ta: 'அரசம்பாளையம்', is_active: true, sort_order: 10 },
  { id: 'v-11', name_en: 'Chettikkapalayam', name_ta: 'செட்டிக்காபாளையம்', is_active: true, sort_order: 11 },
  { id: 'v-12', name_en: 'Kappalankarai', name_ta: 'கப்பலங்கரை', is_active: true, sort_order: 12 },
  { id: 'v-13', name_en: 'Kovilpalayam', name_ta: 'கோவில்பாளையம்', is_active: true, sort_order: 13 },
  { id: 'v-14', name_en: 'Kurunallipalayam', name_ta: 'குருநல்லிபாளையம்', is_active: true, sort_order: 14 },
  { id: 'v-15', name_en: 'Mullupadi', name_ta: 'முள்ளுப்பாடி', is_active: true, sort_order: 15 },
  { id: 'v-16', name_en: 'Panappatti', name_ta: 'பனப்பட்டி', is_active: true, sort_order: 16 },
  { id: 'v-17', name_en: 'Periapatti', name_ta: 'பெரியப்பட்டி', is_active: true, sort_order: 17 },
  { id: 'v-18', name_en: 'Pottayandipurambu', name_ta: 'பொட்டையாண்டிபுரம்பு', is_active: true, sort_order: 18 },
  { id: 'v-19', name_en: 'Sirukalandai', name_ta: 'சிறுகளந்தை', is_active: true, sort_order: 19 },
  { id: 'v-20', name_en: 'Sulakkal', name_ta: 'சூலக்கல்', is_active: true, sort_order: 20 },
  { id: 'v-99', name_en: 'Vellalore / Surrounding', name_ta: 'சுற்றுவட்டாரப் பகுதி', is_active: true, sort_order: 99 },
];

export interface ComplaintTeam {
  id: string;
  team_name: string;
  description?: string | null;
  is_active: boolean;
  created_at?: string;
}

export interface ComplaintAttachment {
  id: string;
  complaint_id: string;
  update_id?: string | null;
  storage_path: string;
  original_filename: string;
  file_type: string;
  file_size: number;
  is_action_evidence?: boolean;
  is_published?: boolean;
  uploaded_by?: string;
  uploaded_at: string;
  signedUrl?: string | null;
}

export interface ComplaintStatusHistory {
  id: string;
  complaint_id?: string;
  previous_status?: string | null;
  new_status: ComplaintStatus;
  changed_by?: string | null;
  changed_by_label?: string | null;
  public_note?: string | null;
  internal_note?: string | null;
  created_at: string;
}

export interface ComplaintUpdate {
  id: string;
  complaint_id?: string;
  update_title: string;
  public_message: string;
  created_by?: string | null;
  created_at: string;
}

export interface ComplaintAssignment {
  id: string;
  complaint_id: string;
  team_id?: string | null;
  team_name?: string | null;
  assigned_user_id?: string | null;
  assigned_by?: string | null;
  assigned_at: string;
  assignment_note?: string | null;
}

export interface ComplaintAuditLog {
  id: string;
  complaint_id: string;
  action: string;
  actor_id?: string | null;
  actor_email?: string | null;
  details?: Record<string, any>;
  created_at: string;
}

export interface Complaint {
  id: string;
  complaint_number: string;
  full_name: string;
  mobile_number: string;
  email?: string | null;
  village: string;
  ward_number?: string | null;
  street_area: string;
  category: string;
  title: string;
  description: string;
  problem_location?: string | null;
  landmark?: string | null;
  status: ComplaintStatus;
  assigned_team_id?: string | null;
  assigned_team_name?: string | null;
  assigned_user_id?: string | null;
  privacy_consent: boolean;
  created_at: string;
  updated_at: string;
  resolved_at?: string | null;
  closed_at?: string | null;
}

export interface ComplaintFormData {
  full_name: string;
  mobile_number: string;
  email: string;
  village: string;
  other_village: string;
  ward_number: string;
  street_area: string;
  category: string;
  title: string;
  description: string;
  problem_location: string;
  landmark: string;
  privacy_consent: boolean;
}

export interface ComplaintSubmissionResult {
  id: string;
  complaint_number: string;
  category: string;
  status: ComplaintStatus;
  created_at: string;
}

export interface PublicTrackedComplaint {
  complaint_number: string;
  title: string;
  category: string;
  village: string;
  status: ComplaintStatus;
  assigned_team_name?: string | null;
  created_at: string;
  updated_at: string;
  resolved_at?: string | null;
  closed_at?: string | null;
}

export interface ComplaintTrackingResult {
  found: boolean;
  complaint?: PublicTrackedComplaint;
  status_history: ComplaintStatusHistory[];
  public_updates: ComplaintUpdate[];
  public_evidence?: ComplaintAttachment[];
}

export interface ComplaintStats {
  total: number;
  received: number;
  under_review: number;
  forwarded: number;
  action_in_progress: number;
  resolved: number;
  closed: number;
}
