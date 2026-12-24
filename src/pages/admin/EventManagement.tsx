import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Plus,
  Trash2,
  MapPin,
  X,
  Edit3,
  Eye,
  Upload,
  Youtube,
  Link2,
  Search,
  CheckCircle2,
  AlertCircle,
  Globe,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import {
  EventRecord,
  EventSocialLink,
  extractYouTubeVideoId,
  fetchAllEvents,
  generateEventSlug,
  uploadEventImageToR2,
} from '../../services/eventService';

interface EventFormState {
  title_ta: string;
  title_en: string;
  subtitle_ta: string;
  subtitle_en: string;
  event_date: string;
  location: string;
  description_ta: string;
  description_en: string;
  cover_image_url: string;
  gallery_image_urls: string[];
  youtube_url: string;
  social_links: EventSocialLink[];
  status: 'draft' | 'published';
}

const EMPTY_FORM: EventFormState = {
  title_ta: '',
  title_en: '',
  subtitle_ta: '',
  subtitle_en: '',
  event_date: '',
  location: 'Kinathukadavu',
  description_ta: '',
  description_en: '',
  cover_image_url: '',
  gallery_image_urls: [],
  youtube_url: '',
  social_links: [],
  status: 'published',
};

export const EventManagement: React.FC = () => {
  const { language } = useLanguage();
  const isTa = language === 'ta';

  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<EventFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Upload & Notification states
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Table filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [sortAsc, setSortAsc] = useState(false);

  // Custom social link inputs
  const [customLinkLabel, setCustomLinkLabel] = useState('');
  const [customLinkUrl, setCustomLinkUrl] = useState('');

  const loadEvents = async () => {
    setLoading(true);
    const data = await fetchAllEvents();
    setEvents(data);
    setLoading(false);
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const showToast = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => setNotice(null), 5000);
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  };

  const openEditModal = (ev: EventRecord) => {
    setEditingId(ev.id);
    setForm({
      title_ta: ev.title_ta || '',
      title_en: ev.title_en || '',
      subtitle_ta: ev.subtitle_ta || '',
      subtitle_en: ev.subtitle_en || '',
      event_date: ev.event_date || '',
      location: ev.location || 'Kinathukadavu',
      description_ta: ev.description_ta || ev.description || '',
      description_en: ev.description_en || '',
      cover_image_url: ev.cover_image_url || '',
      gallery_image_urls: Array.isArray(ev.gallery_image_urls) ? ev.gallery_image_urls : [],
      youtube_url: ev.youtube_url || '',
      social_links: Array.isArray(ev.social_links) ? ev.social_links : [],
      status: ev.is_published ? 'published' : 'draft',
    });
    setShowModal(true);
  };

  const handleCoverUpload = async (file: File) => {
    try {
      setUploadProgress(5);
      const url = await uploadEventImageToR2(file, setUploadProgress);
      setForm((prev) => ({ ...prev, cover_image_url: url }));
      showToast('success', 'Cover image uploaded to Cloudflare R2.');
    } catch (err: any) {
      showToast('error', err.message || 'Cover upload failed.');
    } finally {
      setUploadProgress(null);
    }
  };

  const handleGalleryUpload = async (files: FileList) => {
    const uploaded: string[] = [];
    try {
      for (let i = 0; i < files.length; i++) {
        setUploadProgress(Math.round(((i + 0.2) / files.length) * 100));
        const url = await uploadEventImageToR2(files[i]);
        uploaded.push(url);
      }
      setForm((prev) => ({
        ...prev,
        gallery_image_urls: [...prev.gallery_image_urls, ...uploaded],
      }));
      showToast('success', `${uploaded.length} gallery image(s) uploaded to Cloudflare R2.`);
    } catch (err: any) {
      showToast('error', err.message || 'Gallery upload failed.');
    } finally {
      setUploadProgress(null);
    }
  };

  const handleAddSocialLink = () => {
    if (!customLinkLabel.trim() || !customLinkUrl.trim()) return;
    try {
      const parsed = new URL(customLinkUrl.trim());
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error('Invalid protocol');
      }
      setForm((prev) => ({
        ...prev,
        social_links: [...prev.social_links, { label: customLinkLabel.trim(), url: parsed.toString() }],
      }));
      setCustomLinkLabel('');
      setCustomLinkUrl('');
    } catch {
      showToast('error', 'Please enter a valid http/https URL.');
    }
  };

  const handleSave = async (targetStatus: 'draft' | 'published') => {
    if (!form.title_ta.trim()) {
      showToast('error', 'Event Title (Tamil) is required.');
      return;
    }
    if (!form.event_date) {
      showToast('error', 'Event Date is required.');
      return;
    }
    if (!form.description_ta.trim()) {
      showToast('error', 'Event Description (Tamil) is required.');
      return;
    }
    if (form.youtube_url.trim() && !extractYouTubeVideoId(form.youtube_url)) {
      showToast('error', 'Invalid YouTube URL. Please paste a valid YouTube, Shorts, or Share link.');
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      showToast('error', 'Supabase is not configured.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title_ta: form.title_ta.trim(),
        title_en: form.title_en.trim() || null,
        subtitle_ta: form.subtitle_ta.trim() || null,
        subtitle_en: form.subtitle_en.trim() || null,
        slug: generateEventSlug(form.title_en, form.title_ta, form.event_date),
        event_date: form.event_date,
        location: form.location.trim() || 'Kinathukadavu',
        description: form.description_ta.trim(),
        description_ta: form.description_ta.trim(),
        description_en: form.description_en.trim() || null,
        cover_image_url: form.cover_image_url || null,
        gallery_image_urls: form.gallery_image_urls,
        youtube_url: form.youtube_url.trim() || null,
        social_links: form.social_links,
        status: targetStatus,
        is_published: targetStatus === 'published',
        updated_at: new Date().toISOString(),
      };

      if (editingId) {
        const { error } = await supabase.from('wtl_events').update(payload).eq('id', editingId);
        if (error) throw error;
        showToast('success', 'Event updated successfully.');
      } else {
        const { error } = await supabase.from('wtl_events').insert([payload]);
        if (error) throw error;
        showToast('success', targetStatus === 'published' ? 'Event published!' : 'Event saved as draft.');
      }

      setShowModal(false);
      await loadEvents();
    } catch (err: any) {
      showToast('error', err.message || 'Failed to save event.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (ev: EventRecord) => {
    if (!isSupabaseConfigured || !supabase) return;
    const nextPublished = !ev.is_published;
    const { error } = await supabase
      .from('wtl_events')
      .update({
        is_published: nextPublished,
        status: nextPublished ? 'published' : 'draft',
        updated_at: new Date().toISOString(),
      })
      .eq('id', ev.id);

    if (error) {
      showToast('error', 'Failed to update event status.');
    } else {
      showToast('success', nextPublished ? 'Event published.' : 'Event unpublished.');
      loadEvents();
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(isTa ? 'இந்த நிகழ்வை நீக்கவா?' : 'Delete this event?')) return;
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('wtl_events').delete().eq('id', id);
      if (error) {
        showToast('error', 'Failed to delete event.');
      } else {
        showToast('success', 'Event deleted.');
        loadEvents();
      }
    }
  };

  const filteredEvents = useMemo(() => {
    return events
      .filter((ev) => {
        if (statusFilter === 'published' && !ev.is_published) return false;
        if (statusFilter === 'draft' && ev.is_published) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return (
            (ev.title_ta || '').toLowerCase().includes(q) ||
            (ev.title_en || '').toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        const da = a.event_date || '';
        const db = b.event_date || '';
        return sortAsc ? da.localeCompare(db) : db.localeCompare(da);
      });
  }, [events, statusFilter, searchQuery, sortAsc]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-[#20223E]">
            {isTa ? 'நிகழ்வுகள் மேலாண்மை' : 'Events Management'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {isTa
              ? 'Cloudflare R2 படங்கள் & Supabase தரவுடன் நிகழ்வுகளை நிர்வகிக்கவும்.'
              : 'Manage events with Cloudflare R2 media uploads and Supabase storage.'}
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#91BD32] hover:bg-[#82ab2b] text-[#20223E] font-black text-sm shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{isTa ? '+ புதிய நிகழ்வு சேர்க்க' : '+ Add New Event'}</span>
        </button>
      </div>

      {/* Toast Notification */}
      {notice && (
        <div
          className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-sm font-bold ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Search, Filter & Sort Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isTa ? 'நிகழ்வு தலைப்பைத் தேடு...' : 'Search by event title...'}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#91BD32]"
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-[#20223E] bg-white"
          >
            <option value="all">{isTa ? 'அனைத்தும்' : 'All Status'}</option>
            <option value="published">{isTa ? 'வெளியிடப்பட்டது' : 'Published'}</option>
            <option value="draft">{isTa ? 'வரைவு' : 'Draft'}</option>
          </select>
          <button
            type="button"
            onClick={() => setSortAsc((prev) => !prev)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-[#20223E] hover:bg-slate-50 cursor-pointer"
          >
            {isTa ? 'தேதி' : 'Date'} {sortAsc ? '↑' : '↓'}
          </button>
        </div>
      </div>

      {/* Events Table */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          {isTa ? 'ஏற்றுகிறது...' : 'Loading events...'}
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
          <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-600">
            {isTa ? 'நிகழ்வுகள் எதுவும் இல்லை.' : 'No events found.'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
          <table className="w-full text-left border-collapse min-w-[720px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-black uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Cover</th>
                <th className="py-3 px-4">Tamil Title</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredEvents.map((ev) => (
                <tr key={ev.id} className="hover:bg-slate-50/60">
                  <td className="py-3 px-4">
                    {ev.cover_image_url ? (
                      <img
                        src={ev.cover_image_url}
                        alt={ev.title_ta}
                        className="w-14 h-10 rounded-lg object-cover border border-slate-200"
                      />
                    ) : (
                      <div className="w-14 h-10 rounded-lg bg-[#20223E]/10 flex items-center justify-center text-[#20223E]">
                        <Calendar className="w-4 h-4" />
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 font-bold text-[#20223E] font-tamil max-w-xs truncate">
                    {ev.title_ta || ev.title_en}
                  </td>
                  <td className="py-3 px-4 text-xs font-semibold text-slate-600">{ev.event_date}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">{ev.location || 'Kinathukadavu'}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-black ${
                        ev.is_published
                          ? 'bg-[#91BD32]/20 text-[#20223E]'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {ev.is_published ? 'Published' : 'Draft'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <a
                        href={`/events/${ev.slug || ev.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#20223E]"
                        title="View"
                      >
                        <Eye className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => openEditModal(ev)}
                        className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 cursor-pointer"
                        title="Edit"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(ev)}
                        className="px-2 py-1 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-[#20223E] cursor-pointer"
                      >
                        {ev.is_published ? 'Unpublish' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(ev.id)}
                        className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Event Creation / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-lg font-black text-[#20223E]">
                {editingId ? 'Edit Event' : isTa ? 'புதிய நிகழ்வு சேர்க்க' : 'Create New Event'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Section A: Event Information */}
            <div className="space-y-4">
              <h4 className="text-xs font-black uppercase tracking-wider text-[#91BD32]">
                A. Event Information
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Event Title (Tamil) *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title_ta}
                    onChange={(e) => setForm({ ...form, title_ta: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-tamil"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Event Title (English)
                  </label>
                  <input
                    type="text"
                    value={form.title_en}
                    onChange={(e) => setForm({ ...form, title_en: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Subtitle (Tamil)
                  </label>
                  <input
                    type="text"
                    value={form.subtitle_ta}
                    onChange={(e) => setForm({ ...form, subtitle_ta: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-tamil"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Subtitle (English)
                  </label>
                  <input
                    type="text"
                    value={form.subtitle_en}
                    onChange={(e) => setForm({ ...form, subtitle_en: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Event Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.event_date}
                    onChange={(e) => setForm({ ...form, event_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Event Location
                  </label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Event Description (Tamil) *
                </label>
                <textarea
                  rows={4}
                  required
                  value={form.description_ta}
                  onChange={(e) => setForm({ ...form, description_ta: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-tamil"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Event Description (English)
                </label>
                <textarea
                  rows={3}
                  value={form.description_en}
                  onChange={(e) => setForm({ ...form, description_en: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            {/* Section B: Event Image Upload (Cloudflare R2) */}
            <div className="space-y-4 border-t border-slate-100 pt-4">
              <h4 className="text-xs font-black uppercase tracking-wider text-[#91BD32]">
                B. Event Images (Cloudflare R2)
              </h4>
              {uploadProgress !== null && (
                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-[#91BD32] h-full transition-all"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Cover Image (JPG, PNG, WEBP)
                  </label>
                  {form.cover_image_url ? (
                    <div className="relative rounded-xl overflow-hidden border border-slate-200 h-36">
                      <img
                        src={form.cover_image_url}
                        alt="Cover"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, cover_image_url: '' })}
                        className="absolute top-2 right-2 p-1 rounded-lg bg-red-600 text-white cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center h-36 rounded-xl border-2 border-dashed border-slate-300 hover:border-[#91BD32] cursor-pointer text-xs text-slate-500 gap-1.5">
                      <Upload className="w-5 h-5 text-[#91BD32]" />
                      <span>Upload Cover Image</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleCoverUpload(file);
                        }}
                      />
                    </label>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Gallery Images (Multiple)
                  </label>
                  <label className="flex flex-col items-center justify-center h-36 rounded-xl border-2 border-dashed border-slate-300 hover:border-[#91BD32] cursor-pointer text-xs text-slate-500 gap-1.5">
                    <Upload className="w-5 h-5 text-[#2878B9]" />
                    <span>Upload Gallery Images</span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/jpg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files?.length) handleGalleryUpload(e.target.files);
                      }}
                    />
                  </label>
                </div>
              </div>

              {form.gallery_image_urls.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                  {form.gallery_image_urls.map((url, idx) => (
                    <div key={idx} className="relative h-20 rounded-lg overflow-hidden border border-slate-200">
                      <img src={url} alt={`Gallery ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            gallery_image_urls: prev.gallery_image_urls.filter((_, i) => i !== idx),
                          }))
                        }
                        className="absolute top-1 right-1 p-0.5 rounded bg-red-600 text-white cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Section C: Event Video */}
            <div className="space-y-3 border-t border-slate-100 pt-4">
              <h4 className="text-xs font-black uppercase tracking-wider text-[#91BD32] flex items-center gap-1.5">
                <Youtube className="w-4 h-4 text-red-600" />
                <span>C. Event Video (YouTube / Shorts / Share URL)</span>
              </h4>
              <input
                type="url"
                value={form.youtube_url}
                onChange={(e) => setForm({ ...form, youtube_url: e.target.value })}
                placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            {/* Section D: Social Media & External Links */}
            <div className="space-y-3 border-t border-slate-100 pt-4">
              <h4 className="text-xs font-black uppercase tracking-wider text-[#91BD32] flex items-center gap-1.5">
                <Link2 className="w-4 h-4 text-[#2878B9]" />
                <span>D. Social Media & External Links</span>
              </h4>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={customLinkLabel}
                  onChange={(e) => setCustomLinkLabel(e.target.value)}
                  placeholder="Label (e.g. Facebook, Instagram)"
                  className="sm:w-1/3 px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
                <input
                  type="url"
                  value={customLinkUrl}
                  onChange={(e) => setCustomLinkUrl(e.target.value)}
                  placeholder="https://..."
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
                <button
                  type="button"
                  onClick={handleAddSocialLink}
                  className="px-4 py-2 rounded-xl bg-[#20223E] text-white text-xs font-bold cursor-pointer"
                >
                  Add Link
                </button>
              </div>
              {form.social_links.length > 0 && (
                <div className="space-y-1.5">
                  {form.social_links.map((link, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                    >
                      <span className="font-bold text-[#20223E] flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-[#91BD32]" />
                        {link.label}: <span className="font-normal text-slate-600">{link.url}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            social_links: prev.social_links.filter((_, i) => i !== idx),
                          }))
                        }
                        className="text-red-500 hover:text-red-700 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('draft')}
                className="px-4 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-sm font-bold cursor-pointer"
              >
                Save as Draft
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('published')}
                className="px-5 py-2 rounded-xl bg-[#91BD32] hover:bg-[#82ab2b] text-[#20223E] text-sm font-black cursor-pointer"
              >
                {saving ? 'Saving...' : 'Publish Event'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
