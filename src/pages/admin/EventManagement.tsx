import React, { useEffect, useState } from 'react';
import { Calendar, Plus, Trash2, Edit3, X, Upload, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { resolveActivityImageUrl } from '../../services/eventService';
import { compressImageForR2, formatBytes } from '../../utils/r2ImageCompressor';

interface SocialLinkItem {
  label: string;
  url: string;
}

interface ActivityItem {
  id: string;
  title_tamil: string;
  title_english: string;
  subtitle_tamil?: string | null;
  subtitle_english?: string | null;
  description_tamil: string | null;
  description_english: string | null;
  image_path: string | null;
  activity_date: string | null;
  location?: string | null;
  social_links?: SocialLinkItem[] | null;
  is_published: boolean;
  created_at?: string;
  updated_at?: string;
}

const EMPTY_FORM = {
  title_tamil: '',
  title_english: '',
  subtitle_tamil: '',
  subtitle_english: '',
  description_tamil: '',
  description_english: '',
  activity_date: '',
  location: '',
  image_path: '',
  social_links: [] as SocialLinkItem[],
  is_published: true,
};

export const EventManagement: React.FC = () => {
  const { language } = useLanguage();
  const isTa = language === 'ta';
  const [events, setEvents] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [compressionStats, setCompressionStats] = useState<{
    originalSize: number;
    compressedSize: number;
    reductionPercent: number;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadEvents = async () => {
    setLoading(true);
    if (isSupabaseConfigured && supabase) {
      const { data, error: fetchErr } = await supabase
        .from('activities')
        .select('*')
        .order('activity_date', { ascending: false, nullsFirst: false });
      if (fetchErr) {
        setError(`Failed to load events: ${fetchErr.message}`);
      } else if (data) {
        setEvents(data as ActivityItem[]);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setPhotoFile(null);
    setPhotoPreview('');
    setError(null);
    setShowModal(true);
  };

  const openEdit = (ev: ActivityItem) => {
    setEditingId(ev.id);
    setForm({
      title_tamil: ev.title_tamil || '',
      title_english: ev.title_english || '',
      subtitle_tamil: ev.subtitle_tamil || '',
      subtitle_english: ev.subtitle_english || '',
      description_tamil: ev.description_tamil || '',
      description_english: ev.description_english || '',
      activity_date: ev.activity_date ? ev.activity_date.slice(0, 10) : '',
      location: ev.location || '',
      image_path: ev.image_path || '',
      social_links: Array.isArray(ev.social_links) ? ev.social_links : [],
      is_published: ev.is_published,
    });
    setPhotoFile(null);
    setPhotoPreview(resolveActivityImageUrl(ev.image_path) || '');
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

  const uploadActivityImageToR2 = async (activityId: string, file: File): Promise<string> => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Supabase is not configured.');
    }
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) {
      throw new Error('401: Login/session expired. Please sign in again.');
    }

    const { data: presignData, error: presignErr } = await supabase.functions.invoke('r2-presign', {
      body: {
        action: 'upload_activity_photo',
        activity_id: activityId,
        filename: file.name,
        content_type: file.type,
        file_size: file.size,
      },
      headers: { Authorization: `Bearer ${token}` },
    });

    if (presignErr || !presignData?.uploadUrl || !presignData?.storagePath) {
      const status = (presignErr as any)?.context?.status;
      if (status === 401) throw new Error('401: Login/session expired. Please sign in again.');
      if (status === 403) throw new Error('403: Admin permission denied.');
      if (status === 400) throw new Error(presignData?.error || '400: Invalid image.');
      throw new Error(presignData?.error || presignErr?.message || '500: R2 presign server error.');
    }

    let putRes: Response;
    try {
      putRes = await fetch(presignData.uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': file.type },
        body: file,
      });
    } catch {
      throw new Error('Network or CORS failure while uploading image to Cloudflare R2.');
    }

    if (!putRes.ok) {
      throw new Error(`R2 upload failed (${putRes.status}).`);
    }

    return presignData.storagePath as string;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || uploading) return;

    if (!form.title_tamil.trim() && !form.title_english.trim()) {
      setError('Please enter at least a Tamil or English event title.');
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      setError('Supabase is not configured.');
      return;
    }

    setSaving(true);
    setError(null);
    setSuccessMsg(null);

    try {
      let finalImagePath = form.image_path.trim() || null;

      if (photoFile) {
        setUploading(true);
        try {
          finalImagePath = await uploadActivityImageToR2(editingId || 'new', photoFile);
          setForm((prev) => ({ ...prev, image_path: finalImagePath || '' }));
        } finally {
          setUploading(false);
        }
      }

      const payload: Record<string, any> = {
        title_tamil: form.title_tamil.trim() || form.title_english.trim(),
        title_english: form.title_english.trim() || form.title_tamil.trim(),
        description_tamil: form.description_tamil.trim() || null,
        description_english: form.description_english.trim() || null,
        activity_date: form.activity_date || null,
        image_path: finalImagePath,
        is_published: form.is_published,
      };
      if (form.subtitle_tamil.trim()) payload.subtitle_tamil = form.subtitle_tamil.trim();
      if (form.subtitle_english.trim()) payload.subtitle_english = form.subtitle_english.trim();
      if (form.location.trim()) payload.location = form.location.trim();
      const validLinks = form.social_links.filter((l) => l.label.trim() && l.url.trim());
      if (validLinks.length > 0) payload.social_links = validLinks;

      const { error: dbErr } = editingId
        ? await supabase.from('activities').update(payload).eq('id', editingId)
        : await supabase.from('activities').insert([payload]);

      if (dbErr) {
        setError(`Database save failed: ${dbErr.message}`);
        return;
      }

      setSuccessMsg(editingId ? 'Event updated successfully.' : 'Event created successfully.');
      setShowModal(false);
      setForm(EMPTY_FORM);
      setPhotoFile(null);
      setPhotoPreview('');
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save event.');
    } finally {
      setSaving(false);
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this event?')) return;
    if (isSupabaseConfigured && supabase) {
      const { error: delErr } = await supabase.from('activities').delete().eq('id', id);
      if (delErr) {
        setError(`Delete failed: ${delErr.message}`);
        return;
      }
    }
    await loadEvents();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#20223E] font-tamil">
            {isTa ? 'நிகழ்வுகள்' : 'Events'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {isTa ? 'அமைப்பின் நிகழ்வுகளை நிர்வகிக்கவும்' : 'Manage WE THE LEADERS community events'}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#91BD32] hover:bg-[#80a82b] text-[#20223E] font-bold text-xs shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{isTa ? 'புதிய நிகழ்வு சேர்க்க' : 'Add Event'}</span>
        </button>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && !showModal && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl p-8 text-center text-sm text-slate-500">Loading...</div>
      ) : events.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 space-y-2">
          <Calendar className="w-10 h-10 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-[#20223E]">
            {isTa ? 'நிகழ்வுகள் எதுவும் இல்லை.' : 'No events added yet.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {events.map((ev) => (
            <div key={ev.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-black text-[#20223E]">
                  {isTa ? ev.title_tamil || ev.title_english : ev.title_english || ev.title_tamil}
                </h3>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(ev)}
                    className="p-1.5 rounded-lg bg-slate-100 text-[#20223E] hover:bg-slate-200 cursor-pointer"
                    title="Edit Event"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(ev.id)}
                    className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 cursor-pointer"
                    title="Delete Event"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              {ev.activity_date && (
                <p className="text-xs text-slate-500 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#E98A32]" />
                  <span>{ev.activity_date.slice(0, 10)}</span>
                </p>
              )}
              {(ev.description_tamil || ev.description_english) && (
                <p className="text-xs text-slate-600 line-clamp-3">
                  {isTa ? ev.description_tamil || ev.description_english : ev.description_english || ev.description_tamil}
                </p>
              )}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px]">
                <span className={ev.is_published ? 'text-emerald-700 font-bold' : 'text-slate-400 font-bold'}>
                  {ev.is_published ? 'Published' : 'Draft'}
                </span>
                {ev.image_path && (
                  <span className="text-slate-400 font-mono truncate max-w-[140px]">
                    {ev.image_path}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-[#20223E]">
                {editingId ? 'Edit Event' : 'Add Event'}
              </h2>
              <button type="button" onClick={() => setShowModal(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <input
              type="text"
              placeholder="Title (Tamil)"
              value={form.title_tamil}
              onChange={(e) => setForm({ ...form, title_tamil: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <input
              type="text"
              placeholder="Title (English)"
              value={form.title_english}
              onChange={(e) => setForm({ ...form, title_english: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <input
              type="text"
              placeholder="Subtitle (Tamil)"
              value={form.subtitle_tamil}
              onChange={(e) => setForm({ ...form, subtitle_tamil: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <input
              type="text"
              placeholder="Subtitle (English)"
              value={form.subtitle_english}
              onChange={(e) => setForm({ ...form, subtitle_english: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <input
              type="date"
              value={form.activity_date}
              onChange={(e) => setForm({ ...form, activity_date: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <input
              type="text"
              placeholder="Event Location (e.g. கிணத்துக்கடவு / Kinathukadavu)"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <textarea
              placeholder="Description (Tamil)"
              rows={2}
              value={form.description_tamil}
              onChange={(e) => setForm({ ...form, description_tamil: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <textarea
              placeholder="Description (English)"
              rows={2}
              value={form.description_english}
              onChange={(e) => setForm({ ...form, description_english: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />

            <div className="space-y-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
              <label className="block text-xs font-bold text-[#20223E]">Event Photo (Cloudflare R2)</label>
              {photoPreview && (
                <img
                  src={photoPreview}
                  alt="Preview"
                  className="w-full h-36 object-cover rounded-xl border border-slate-200 bg-white"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              )}
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#20223E] text-white text-xs font-bold cursor-pointer hover:bg-[#2c2f54]">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{photoPreview || form.image_path ? 'Replace Photo' : 'Upload Photo'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoSelect}
                    className="hidden"
                  />
                </label>
                {uploading && (
                  <span className="text-xs font-bold text-[#2878B9] flex items-center gap-1">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Uploading to R2...
                  </span>
                )}
              </div>
              {compressionStats && (
                <p className="text-[11px] text-emerald-700 font-semibold">
                  Original: {formatBytes(compressionStats.originalSize)} &bull; Compressed:{' '}
                  {formatBytes(compressionStats.compressedSize)} &bull; Reduced:{' '}
                  {compressionStats.reductionPercent}%
                </p>
              )}
              {form.image_path && (
                <p className="text-[11px] font-mono text-slate-500 truncate">{form.image_path}</p>
              )}
            </div>

            <div className="space-y-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[#20223E]">Social Links</label>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      social_links: [...form.social_links, { label: 'Instagram', url: '' }],
                    })
                  }
                  className="text-xs font-bold text-[#2878B9] hover:underline cursor-pointer"
                >
                  + Add Link
                </button>
              </div>
              {form.social_links.map((link, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Platform (e.g. Instagram)"
                    value={link.label}
                    onChange={(e) => {
                      const next = [...form.social_links];
                      next[idx] = { ...next[idx], label: e.target.value };
                      setForm({ ...form, social_links: next });
                    }}
                    className="w-1/3 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                  />
                  <input
                    type="url"
                    placeholder="https://..."
                    value={link.url}
                    onChange={(e) => {
                      const next = [...form.social_links];
                      next[idx] = { ...next[idx], url: e.target.value };
                      setForm({ ...form, social_links: next });
                    }}
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        social_links: form.social_links.filter((_, i) => i !== idx),
                      })
                    }
                    className="text-xs font-bold text-red-600 hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <label className="flex items-center gap-2 text-xs font-bold text-[#20223E] cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
              />
              <span>Publish Event</span>
            </label>

            <button
              type="submit"
              disabled={saving || uploading}
              className="w-full py-2.5 rounded-xl bg-[#91BD32] hover:bg-[#80a82b] text-[#20223E] font-bold text-sm cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {(saving || uploading) && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{uploading ? 'Uploading...' : saving ? 'Saving...' : 'Save Event'}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
