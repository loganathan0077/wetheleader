import React, { useEffect, useState } from 'react';
import { Calendar, MapPin, ArrowRight, ChevronRight, Leaf } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

interface EventItem {
  id: string;
  title_ta?: string;
  title_en?: string;
  event_date?: string;
  location?: string;
  description?: string;
  cover_image?: string;
  image_url?: string;
  is_published?: boolean;
}

export const EventsPage: React.FC = () => {
  const { language } = useLanguage();
  const isTa = language === 'ta';
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const loadEvents = async () => {
      if (isSupabaseConfigured && supabase) {
        try {
          const { data } = await supabase
            .from('wtl_events')
            .select('*')
            .eq('is_published', true)
            .order('event_date', { ascending: false });
          if (mounted && data) setEvents(data as EventItem[]);
        } finally {
          if (mounted) setLoading(false);
        }
      } else {
        setLoading(false);
      }
    };
    loadEvents();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex flex-col">
      {/* Top Banner */}
      <section className="bg-[#20223E] text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 text-center space-y-2.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#91BD32]/20 border border-[#91BD32]/40 text-[#91BD32] text-xs font-bold">
            <Leaf className="w-3.5 h-3.5" />
            <span>WE THE LEADERS – {isTa ? 'கிணத்துக்கடவு' : 'Kinathukadavu'}</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight font-tamil">
            {isTa ? 'நிகழ்வுகள்' : 'Events'}
          </h1>
          <p className="text-xs sm:text-sm text-white/85 font-tamil max-w-2xl mx-auto leading-relaxed">
            நமது கிணத்துக்கடவு மற்றும் சுற்றுவட்டாரப் பகுதிகளில் நடைபெறும் சமூகப் பணிகள், மக்கள் நல நிகழ்வுகள் மற்றும் முன்னேற்ற நடவடிக்கைகள்.
          </p>
        </div>
        <div className="h-2 w-full bg-gradient-to-r from-[#E98A32] via-[#91BD32] to-[#E98A32]" />
      </section>

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-5">
        <ol className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
          <li>
            <a href="/" className="hover:text-[#20223E] transition-colors">
              {isTa ? 'முகப்பு' : 'Home'}
            </a>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          </li>
          <li className="text-[#20223E] font-bold font-tamil" aria-current="page">
            {isTa ? 'நிகழ்வுகள்' : 'Events'}
          </li>
        </ol>
      </nav>

      {/* Events Grid */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white rounded-2xl border border-slate-200 h-72 animate-pulse" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 border border-slate-200 shadow-sm text-center max-w-xl mx-auto space-y-3">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#91BD32]/15 text-[#20223E] flex items-center justify-center">
              <Calendar className="w-7 h-7 text-[#91BD32]" />
            </div>
            <h2 className="text-lg font-black text-[#20223E] font-tamil">
              தற்போது நிகழ்வுகள் எதுவும் வெளியிடப்படவில்லை.
            </h2>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((ev) => {
              const imgSrc = ev.cover_image || ev.image_url;
              const title = isTa ? ev.title_ta || ev.title_en : ev.title_en || ev.title_ta;
              return (
                <article
                  key={ev.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md hover:border-[#91BD32] transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="aspect-video w-full bg-[#20223E] overflow-hidden">
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={title || 'Event'}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#20223E] to-[#264336] text-[#91BD32]">
                          <Calendar className="w-9 h-9" />
                        </div>
                      )}
                    </div>
                    <div className="p-5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#E98A32]">
                        {ev.event_date && <span>{ev.event_date}</span>}
                        {ev.location && (
                          <span className="inline-flex items-center gap-1 text-slate-500">
                            <MapPin className="w-3.5 h-3.5 text-[#91BD32]" />
                            <span>{ev.location}</span>
                          </span>
                        )}
                      </div>
                      <h2 className="text-base sm:text-lg font-extrabold text-[#20223E] font-tamil">
                        {title}
                      </h2>
                      {ev.description && (
                        <p className="text-xs sm:text-sm text-slate-600 font-tamil line-clamp-3 leading-relaxed">
                          {ev.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="px-5 pb-5 pt-1">
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#91BD32] font-tamil">
                      <span>மேலும் அறிய</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
