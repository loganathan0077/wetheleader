import React, { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Eye, EyeOff, Users, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import {
  LeadershipProfile,
  getAllLeadershipProfilesAdmin,
  createLeadershipProfile,
  updateLeadershipProfile,
  deleteLeadershipProfile,
} from '../../services/leadershipService';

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
  display_order: 1,
  is_published: true,
};

export const LeadershipManagement: React.FC = () => {
  const { language } = useLanguage();
  const isTa = language === 'ta';
  const [profiles, setProfiles] = useState<LeadershipProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<LeadershipProfile, 'id'>>(EMPTY_FORM);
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
      display_order: p.display_order || 1,
      is_published: p.is_published,
    });
    setError(null);
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.full_name_ta.trim() && !form.full_name_en.trim()) {
      setError('Name is required.');
      return;
    }
    setSaving(true);
    setError(null);
    const res = editingId
      ? await updateLeadershipProfile(editingId, form)
      : await createLeadershipProfile(form);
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
          {profiles.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-14 h-14 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 flex-shrink-0">
                    {p.photo_url ? (
                      <img src={p.photo_url} alt={p.full_name_en} className="w-full h-full object-cover" />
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
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#20223E]/70">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 bg-[#20223E] text-white rounded-t-2xl">
              <h2 className="text-base font-black">
                {editingId ? 'Edit Leadership Profile' : 'Add Leadership Profile'}
              </h2>
              <button type="button" onClick={() => setShowModal(false)} className="p-1 rounded-lg hover:bg-white/10 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4 text-xs">
              {error && <p className="p-2.5 rounded-xl bg-red-50 text-red-700 font-bold">{error}</p>}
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
                <input
                  type="text"
                  placeholder="Photo URL"
                  value={form.photo_url || ''}
                  onChange={(e) => setForm({ ...form, photo_url: e.target.value })}
                  className="p-2.5 rounded-xl border border-slate-300"
                />
                <input
                  type="number"
                  placeholder="Display Order"
                  value={form.display_order}
                  onChange={(e) => setForm({ ...form, display_order: Number(e.target.value) || 1 })}
                  className="p-2.5 rounded-xl border border-slate-300"
                />
                <input
                  type="text"
                  placeholder="Phone"
                  value={form.phone || ''}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="p-2.5 rounded-xl border border-slate-300"
                />
                <input
                  type="text"
                  placeholder="WhatsApp Number"
                  value={form.whatsapp || ''}
                  onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                  className="p-2.5 rounded-xl border border-slate-300"
                />
                <input
                  type="url"
                  placeholder="Facebook URL"
                  value={form.facebook_url || ''}
                  onChange={(e) => setForm({ ...form, facebook_url: e.target.value })}
                  className="p-2.5 rounded-xl border border-slate-300"
                />
                <input
                  type="url"
                  placeholder="Instagram URL"
                  value={form.instagram_url || ''}
                  onChange={(e) => setForm({ ...form, instagram_url: e.target.value })}
                  className="p-2.5 rounded-xl border border-slate-300"
                />
                <input
                  type="url"
                  placeholder="X URL"
                  value={form.x_url || ''}
                  onChange={(e) => setForm({ ...form, x_url: e.target.value })}
                  className="p-2.5 rounded-xl border border-slate-300"
                />
                <input
                  type="url"
                  placeholder="LinkedIn URL"
                  value={form.linkedin_url || ''}
                  onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })}
                  className="p-2.5 rounded-xl border border-slate-300"
                />
              </div>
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
              <label className="flex items-center gap-2 font-bold text-[#20223E]">
                <input
                  type="checkbox"
                  checked={form.is_published}
                  onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
                />
                <span>Published (visible on /nirvagigal)</span>
              </label>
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

