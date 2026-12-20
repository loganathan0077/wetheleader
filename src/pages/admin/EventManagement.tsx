import React, { useEffect, useState } from 'react';
import { Calendar, Plus, Trash2, MapPin, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';

interface EventItem {
  id: string;
  title_ta: string;
  title_en: string;
  event_date: string;
  location: string;
  description: string;
  is_published: boolean;
}

export const EventManagement: React.FC = () => {
  const { language } = useLanguage();
  const isTa = language === 'ta';
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<Omit<EventItem, 'id'>>({
    title_ta: '',
    title_en: '',
    event_date: '',
    location: 'Kinathukadavu',
    description: '',
    is_published: true,
  });
  const [saving, setSaving] = useState(false);

  const loadEvents = async () => {
    setLoading(true);
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase
        .from('wtl_events')
        .select('*')
        .order('event_date', { ascending: false });
      if (data) setEvents(data as EventItem[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title_ta.trim() && !form.title_en.trim()) return;
    setSaving(true);
    if (isSupabaseConfigured && supabase) {
      await supabase.from('wtl_events').insert([form]);
    }
    setSaving(false);
    setShowModal(false);
    setForm({
      title_ta: '',
      title_en: '',
      event_date: '',
      location: 'Kinathukadavu',
      description: '',
      is_published: true,
    });
    await loadEvents();
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this event?')) return;
    if (isSupabaseConfigured && supabase) {
      await supabase.from('wtl_events').delete().eq('id', id);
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
          onClick={() => setShowModal(true)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#91BD32] hover:bg-[#80a82b] text-[#20223E] font-bold text-xs shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{isTa ? 'புதிய நிகழ்வு சேர்க்க' : 'Add Event'}</span>
        </button>
      </div>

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
                  {isTa ? ev.title_ta || ev.title_en : ev.title_en || ev.title_ta}
                </h3>
                <button
                  type="button"
                  onClick={() => handleDelete(ev.id)}
                  className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              {ev.event_date && (
                <p className="text-xs font-bold text-[#2878B9] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{ev.event_date}</span>
                </p>
              )}
              {ev.location && (
                <p className="text-xs text-slate-600 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#E98A32]" />
                  <span>{ev.location}</span>
                </p>
              )}
              {ev.description && <p className="text-xs text-slate-600">{ev.description}</p>}
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#20223E]/70">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg">
            <div className="flex items-center justify-between px-6 py-4 bg-[#20223E] text-white rounded-t-2xl">
              <h2 className="text-base font-black">{isTa ? 'புதிய நிகழ்வு' : 'Add Event'}</h2>
              <button type="button" onClick={() => setShowModal(false)} className="p-1 rounded-lg hover:bg-white/10 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-3 text-xs">
              <input
                type="text"
                placeholder="Event Title (Tamil)"
                value={form.title_ta}
                onChange={(e) => setForm({ ...form, title_ta: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-300"
              />
              <input
                type="text"
                placeholder="Event Title (English)"
                value={form.title_en}
                onChange={(e) => setForm({ ...form, title_en: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-300"
              />
              <input
                type="date"
                value={form.event_date}
                onChange={(e) => setForm({ ...form, event_date: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-300"
              />
              <input
                type="text"
                placeholder="Location"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-300"
              />
              <textarea
                rows={3}
                placeholder="Description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-300"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-xl border border-slate-300 font-bold cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-[#91BD32] hover:bg-[#80a82b] text-[#20223E] font-black cursor-pointer">
                  {saving ? 'Saving...' : 'Save Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
