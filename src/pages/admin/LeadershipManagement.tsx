import React, { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Eye, EyeOff, Users, X, Upload } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import {
  LeadershipProfile,
  getAllLeadershipProfilesAdmin,
  createLeadershipProfile,
  updateLeadershipProfile,
  deleteLeadershipProfile,
  uploadLeadershipPhoto,
  resolveLeadershipPhotoUrl,
} from '../../services/leadershipService';
import { compressImageForR2, formatBytes } from '../../utils/r2ImageCompressor';

const EMPTY_FORM: Omit<LeadershipProfile, 'id'> = {
  full_name_ta: '',
  full_name_en: '',
  designation_ta: '',
  designation_en: '',
  designation_color: '#2878B9',
  village_ta: '',
  village_en: '',
  bio_ta: '',
  bio_en: '',
  photo_url: '',
  phone: '',
  whatsapp: '',
  facebook_url: '',
  instagram_url: '',
  x_url: '',
  linkedin_url: '',
  youtube_url: '',
  display_order: 1,
  is_published: true,
};

type SocialKey = 'facebook_url' | 'instagram_url' | 'x_url' | 'linkedin_url' | 'youtube_url';

const SOCIAL_PLATFORMS: { key: SocialKey; label: string; placeholder: string }[] = [
  { key: 'facebook_url', label: 'Facebook', placeholder: 'https://facebook.com/...' },
  { key: 'instagram_url', label: 'Instagram', placeholder: 'https://instagram.com/...' },
  { key: 'x_url', label: 'X (Twitter)', placeholder: 'https://x.com/...' },
  { key: 'linkedin_url', label: 'LinkedIn', placeholder: 'https://linkedin.com/in/...' },
  { key: 'youtube_url', label: 'YouTube', placeholder: 'https://youtube.com/@...' },
];

export const LeadershipManagement: React.FC = () => {
  const { language } = useLanguage();
  const isTa = language === 'ta';
  const [profiles, setProfiles] = useState<LeadershipProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<LeadershipProfile, 'id'>>(EMPTY_FORM);
  const [socialEnabled, setSocialEnabled] = useState<Record<SocialKey, boolean>>({
    facebook_url: false,
    instagram_url: false,
    x_url: false,
    linkedin_url: false,
    youtube_url: false,
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [compressionStats, setCompressionStats] = useState<{
    originalSize: number;
    compressedSize: number;
    reductionPercent: number;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProfiles = async () => {
    setLoading(true);
    const data = await getAllLeadershipProfilesAdmin();
    setProfiles(data);
    setLoading(false);
  };

  useEffect(() => {
    loadProfiles();
  }, []);

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, display_order: profiles.length + 1 });
    setSocialEnabled({
      facebook_url: false,
      instagram_url: false,
      x_url: false,
      linkedin_url: false,
      youtube_url: false,
    });
    setPhotoFile(null);
    setPhotoPreview('');
    setError(null);
    setShowModal(true);
  };

  const openEdit = (p: LeadershipProfile) => {
    setEditingId(p.id);
    setForm({
      full_name_ta: p.full_name_ta || '',
      full_name_en: p.full_name_en || '',
      designation_ta: p.designation_ta || '',
      designation_en: p.designation_en || '',
      designation_color: p.designation_color || '#2878B9',
      village_ta: p.village_ta || '',
      village_en: p.village_en || '',
      bio_ta: p.bio_ta || '',
      bio_en: p.bio_en || '',
      photo_url: p.photo_url || '',
      phone: p.phone || '',
      whatsapp: p.whatsapp || '',
      facebook_url: p.facebook_url || '',
      instagram_url: p.instagram_url || '',
      x_url: p.x_url || '',
      linkedin_url: p.linkedin_url || '',
      youtube_url: p.youtube_url || '',
      display_order: p.display_order || 1,
      is_published: p.is_published,
    });
    setSocialEnabled({
      facebook_url: Boolean(p.facebook_url),
      instagram_url: Boolean(p.instagram_url),
      x_url: Boolean(p.x_url),
      linkedin_url: Boolean(p.linkedin_url),
      youtube_url: Boolean(p.youtube_url),
    });
    setPhotoFile(null);
    setPhotoPreview(p.resolved_photo_url || (p.photo_url && !p.photo_url.startsWith('r2:') ? p.photo_url : ''));
    setError(null);
    setShowModal(true);
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    try {
      const result = await compressImageForR2(file);
      if (photoPreview.startsWith('blob:')) {
        URL.revokeObjectURL(photoPreview);
      }
      setPhotoFile(result.file);
      setPhotoPreview(result.previewUrl);
      setCompressionStats({
        originalSize: result.originalSize,
        compressedSize: result.compressedSize,
        reductionPercent: result.reductionPercent,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image compression failed.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.full_name_ta.trim() && !form.full_name_en.trim()) {
      setError('Name is required.');
      return;
    }
    setSaving(true);
    setError(null);

    let finalPhotoUrl = form.photo_url || '';
    if (photoFile) {
      const up = await uploadLeadershipPhoto(editingId || 'new', photoFile);
      if (!up.success || !up.storagePath) {
        setSaving(false);
        setError(up.error || 'Photo upload failed.');
        return;
      }
      finalPhotoUrl = up.storagePath;
    }

    const payload: Omit<LeadershipProfile, 'id'> = {
      ...form,
      photo_url: finalPhotoUrl || null,
      facebook_url: socialEnabled.facebook_url ? (form.facebook_url || '').trim() || null : null,
      instagram_url: socialEnabled.instagram_url ? (form.instagram_url || '').trim() || null : null,
      x_url: socialEnabled.x_url ? (form.x_url || '').trim() || null : null,
      linkedin_url: socialEnabled.linkedin_url ? (form.linkedin_url || '').trim() || null : null,
      youtube_url: socialEnabled.youtube_url ? (form.youtube_url || '').trim() || null : null,
    };

    const res = editingId
      ? await updateLeadershipProfile(editingId, payload)
      : await createLeadershipProfile(payload);
    setSaving(false);
    if (!res.success) {
      setError(res.error || 'Failed to save profile.');
      return;
    }
    setShowModal(false);
    await loadProfiles();
  };

  const handleTogglePublish = async (p: LeadershipProfile) => {
    await updateLeadershipProfile(p.id, { is_published: !p.is_published });
    await loadProfiles();
  };

  const handleDelete = async (p: LeadershipProfile) => {
    if (!window.confirm(`Delete ${p.full_name_en || p.full_name_ta}?`)) return;
    await deleteLeadershipProfile(p.id);
    await loadProfiles();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#20223E] font-tamil">
            {isTa ? 'நிர்வாகிகள்' : 'Leadership Management'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {isTa
              ? 'பொது நிர்வாகிகள் பக்கத்தில் காட்டப்படும் சுயவிவரங்களை நிர்வகிக்கவும்'
              : 'Manage leadership profiles displayed on /nirvagigal'}
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#91BD32] hover:bg-[#80a82b] text-[#20223E] font-bold text-xs shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{isTa ? 'புதிய நிர்வாகி சேர்க்க' : 'Add Leadership Profile'}</span>
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl p-8 text-center text-sm text-slate-500">Loading...</div>
      ) : profiles.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 space-y-2">
          <Users className="w-10 h-10 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-[#20223E]">No leadership profiles yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {profiles.map((p) => {
            const displayUrl = p.resolved_photo_url || (p.photo_url && !p.photo_url.startsWith('r2:') ? p.photo_url : null);
            return (
            <div key={p.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-14 h-14 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 flex-shrink-0">
                    {displayUrl ? (
                      <img
                        src={displayUrl}
                        alt={p.full_name_en}
                        className="w-full h-full object-cover"
                        onError={async (e) => {
                          const img = e.currentTarget;
                          if (img.dataset.retried || !p.photo_url?.startsWith('r2:')) return;
                          img.dataset.retried = '1';
                          const fresh = await resolveLeadershipPhotoUrl(p.photo_url);
                          if (fresh) {
                            img.src = fresh;
                          }
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <Users className="w-6 h-6" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-[#20223E] truncate">
                      {isTa ? p.full_name_ta : p.full_name_en || p.full_name_ta}
                    </h3>
                    <p className="text-xs font-bold text-[#2878B9] truncate">
                      {isTa ? p.designation_ta : p.designation_en || p.designation_ta}
                    </p>
                    <p className="text-[11px] text-slate-500">Order: {p.display_order}</p>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    p.is_published ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {p.is_published ? 'Published' : 'Draft'}
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleTogglePublish(p)}
                  className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                  title={p.is_published ? 'Unpublish' : 'Publish'}
                >
                  {p.is_published ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  className="p-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 cursor-pointer"
                  title="Edit"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p)}
                  className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#20223E]/70">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 bg-[#20223E] text-white rounded-t-2xl sticky top-0 z-10">
              <h2 className="text-base font-black">
                {editingId ? 'Edit Leadership Profile' : 'Add Leadership Profile'}
              </h2>
              <button type="button" onClick={() => setShowModal(false)} className="p-1 rounded-lg hover:bg-white/10 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-5 text-xs">
              {error && <p className="p-2.5 rounded-xl bg-red-50 text-red-700 font-bold">{error}</p>}

              {/* 1. Profile Photo */}
              <div className="p-4 rounded-xl bg-[#F5F7FA] border border-slate-200 space-y-3">
                <h3 className="font-black text-[#20223E] uppercase">1. Profile Photo (1:1 · 600×600 · Max 5MB)</h3>
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-xl overflow-hidden border border-slate-300 bg-white flex-shrink-0 flex items-center justify-center">
                    {photoPreview && !photoPreview.startsWith('r2:') ? (
                      <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <Users className="w-8 h-8 text-slate-400" />
                    )}
                  </div>
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#91BD32] text-[#20223E] font-bold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{photoPreview ? 'Change Photo' : 'Upload Photo'}</span>
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={handlePhotoSelect}
                        />
                      </label>
                      {photoPreview && (
                        <button
                          type="button"
                          onClick={() => {
                            setPhotoFile(null);
                            setPhotoPreview('');
                            setForm({ ...form, photo_url: '' });
                          }}
                          className="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 font-bold cursor-pointer"
                        >
                          Remove Photo
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      placeholder="Or paste Photo URL (optional)"
                      value={form.photo_url || ''}
                      onChange={(e) => {
                        setForm({ ...form, photo_url: e.target.value });
                        if (!photoFile) setPhotoPreview(e.target.value);
                      }}
                      className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Personal Information */}
              <div className="space-y-2">
                <h3 className="font-black text-[#20223E] uppercase">2. Personal Information</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Full Name (Tamil)"
                    value={form.full_name_ta}
                    onChange={(e) => setForm({ ...form, full_name_ta: e.target.value })}
                    className="p-2.5 rounded-xl border border-slate-300"
                  />
                  <input
                    type="text"
                    placeholder="Full Name (English)"
                    value={form.full_name_en}
                    onChange={(e) => setForm({ ...form, full_name_en: e.target.value })}
                    className="p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              {/* 3. Designation and Location */}
              <div className="space-y-2">
                <h3 className="font-black text-[#20223E] uppercase">3. Designation & Location</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Designation (Tamil)"
                    value={form.designation_ta}
                    onChange={(e) => setForm({ ...form, designation_ta: e.target.value })}
                    className="p-2.5 rounded-xl border border-slate-300"
                  />
                  <input
                    type="text"
                    placeholder="Designation (English)"
                    value={form.designation_en}
                    onChange={(e) => setForm({ ...form, designation_en: e.target.value })}
                    className="p-2.5 rounded-xl border border-slate-300"
                  />
                  <input
                    type="text"
                    placeholder="Village (Tamil)"
                    value={form.village_ta || ''}
                    onChange={(e) => setForm({ ...form, village_ta: e.target.value })}
                    className="p-2.5 rounded-xl border border-slate-300"
                  />
                  <input
                    type="text"
                    placeholder="Village (English)"
                    value={form.village_en || ''}
                    onChange={(e) => setForm({ ...form, village_en: e.target.value })}
                    className="p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              {/* 4. Contact Information */}
              <div className="space-y-2">
                <h3 className="font-black text-[#20223E] uppercase">
                  4. தொடர்பு விவரங்கள் / Contact Information
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Phone Number (Optional)"
                    value={form.phone || ''}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="p-2.5 rounded-xl border border-slate-300"
                  />
                  <input
                    type="text"
                    placeholder="WhatsApp Number (Optional)"
                    value={form.whatsapp || ''}
                    onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                    className="p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              {/* 5. Social Media Accounts */}
              <div className="space-y-2.5 p-4 rounded-xl bg-[#F5F7FA] border border-slate-200">
                <h3 className="font-black text-[#20223E] uppercase">
                  5. சமூக வலைத்தளங்கள் / Social Media Accounts
                </h3>
                {SOCIAL_PLATFORMS.map((sp) => {
                  const isOn = socialEnabled[sp.key];
                  return (
                    <div key={sp.key} className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#20223E]">{sp.label}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const next = !isOn;
                            setSocialEnabled((prev) => ({ ...prev, [sp.key]: next }));
                            if (!next) setForm((prev) => ({ ...prev, [sp.key]: '' }));
                          }}
                          className={`px-3 py-1 rounded-full text-[11px] font-black cursor-pointer transition-colors ${
                            isOn ? 'bg-[#91BD32] text-[#20223E]' : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {isOn ? 'ON' : 'OFF'}
                        </button>
                      </div>
                      {isOn && (
                        <input
                          type="url"
                          placeholder={sp.placeholder}
                          value={(form[sp.key] as string) || ''}
                          onChange={(e) => setForm({ ...form, [sp.key]: e.target.value })}
                          className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* 6. Biography */}
              <div className="space-y-2">
                <h3 className="font-black text-[#20223E] uppercase">6. Biography</h3>
                <textarea
                  rows={3}
                  placeholder="Biography (Tamil)"
                  value={form.bio_ta || ''}
                  onChange={(e) => setForm({ ...form, bio_ta: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                />
                <textarea
                  rows={3}
                  placeholder="Biography (English)"
                  value={form.bio_en || ''}
                  onChange={(e) => setForm({ ...form, bio_en: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300"
                />
              </div>

              {/* 7. Publication Settings */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[#20223E]">Display Order:</span>
                  <input
                    type="number"
                    min={1}
                    value={form.display_order}
                    onChange={(e) => setForm({ ...form, display_order: Number(e.target.value) || 1 })}
                    className="w-20 p-2 rounded-xl border border-slate-300"
                  />
                </div>
                <label className="flex items-center gap-2 font-bold text-[#20223E]">
                  <input
                    type="checkbox"
                    checked={form.is_published}
                    onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
                  />
                  <span>Published (visible on /nirvagigal)</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#91BD32] hover:bg-[#80a82b] text-[#20223E] font-black cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
