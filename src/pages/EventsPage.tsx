import React, { useEffect, useState } from 'react';
import {
  Calendar,
  MapPin,
  ArrowRight,
  ArrowLeft,
  ChevronRight,
  Leaf,
  ExternalLink,
  Youtube,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  EventRecord,
  extractYouTubeVideoId,
  fetchEventBySlugOrId,
  fetchPublishedEvents,
} from '../services/eventService';

export const EventsPage: React.FC = () => {
  const { language } = useLanguage();
  const isTa = language === 'ta';
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<EventRecord | null>(null);
  const [loading, setLoading] = useState(true);

  const pathname = typeof window !== 'undefined' ? window.location.pathname : '/events';
  const detailSlug = pathname.startsWith('/events/') ? pathname.replace('/events/', '').split('/')[0] : '';

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        if (detailSlug) {
          const ev = await fetchEventBySlugOrId(detailSlug);
          if (mounted) setSelectedEvent(ev);
        } else {
          const list = await fetchPublishedEvents();
          if (mounted) setEvents(list);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [detailSlug]);

  if (detailSlug) {
    const title = selectedEvent
      ? isTa
        ? selectedEvent.title_ta || selectedEvent.title_en
        : selectedEvent.title_en || selectedEvent.title_ta
      : '';
    const subtitle = selectedEvent
      ? isTa
        ? selectedEvent.subtitle_ta || selectedEvent.subtitle_en
        : selectedEvent.subtitle_en || selectedEvent.subtitle_ta
      : '';
    const description = selectedEvent
      ? isTa
        ? selectedEvent.description_ta || selectedEvent.description || selectedEvent.description_en
        : selectedEvent.description_en || selectedEvent.description_ta || selectedEvent.description
      : '';
    const ytId = selectedEvent ? extractYouTubeVideoId(selectedEvent.youtube_url) : null;

    return (
      <div className="min-h-screen bg-[#F5F7FA] flex flex-col">
        <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <a
            href="/events"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-xs sm:text-sm font-bold text-[#20223E] mb-6"
          >
            <ArrowLeft className="w-4 h-4 text-[#91BD32]" />
            <span>{isTa ? 'அனைத்து நிகழ்வுகள்' : 'All Events'}</span>
          </a>

          {loading ? (
            <div className="bg-white rounded-3xl p-10 border border-slate-200 h-96 animate-pulse" />
          ) : !selectedEvent ? (
            <div className="bg-white rounded-2xl p-10 border border-slate-200 text-center space-y-2">
              <Calendar className="w-10 h-10 text-[#91BD32] mx-auto" />
              <h1 className="text-xl font-black text-[#20223E] font-tamil">
                {isTa ? 'நிகழ்வு கிடைக்கவில்லை' : 'Event Not Found'}
              </h1>
            </div>
          ) : (
            <article className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
              {selectedEvent.cover_image_url && (
                <div className="aspect-video w-full bg-[#20223E] overflow-hidden">
                  <img
                    src={selectedEvent.cover_image_url}
                    alt={title || 'Event'}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="p-6 sm:p-10 space-y-6">
                <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
                  {selectedEvent.event_date && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 text-[#E98A32] border border-orange-200">
                      <Calendar className="w-3.5 h-3.5" />
                      {selectedEvent.event_date}
                    </span>
                  )}
                  {selectedEvent.location && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#91BD32]/15 text-[#20223E]">
                      <MapPin className="w-3.5 h-3.5 text-[#91BD32]" />
                      {selectedEvent.location}
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  <h1 className="text-2xl sm:text-3xl font-black text-[#20223E] font-tamil">
                    {title}
                  </h1>
                  {subtitle && (
                    <p className="text-sm sm:text-base font-bold text-[#91BD32] font-tamil">
                      {subtitle}
                    </p>
                  )}
                </div>

                {description && (
                  <div className="text-sm sm:text-base text-slate-700 font-tamil leading-relaxed whitespace-pre-line">
                    {description}
                  </div>
                )}

                {ytId && (
                  <div className="space-y-2 pt-2">
                    <h2 className="text-base font-black text-[#20223E] flex items-center gap-2">
                      <Youtube className="w-5 h-5 text-red-600" />
                      <span>{isTa ? 'நிகழ்வு காணொளி' : 'Event Video'}</span>
                    </h2>
                    <div className="aspect-video w-full rounded-2xl overflow-hidden border border-slate-200 bg-black">
                      <iframe
                        src={`https://www.youtube.com/embed/${ytId}`}
                        title={title || 'Event Video'}
                        className="w-full h-full"
                        allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                    {selectedEvent.youtube_url && (
                      <a
                        href={selectedEvent.youtube_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#2878B9] hover:underline"
                      >
                        <span>Watch on YouTube</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                )}

                {Array.isArray(selectedEvent.gallery_image_urls) &&
                  selectedEvent.gallery_image_urls.length > 0 && (
                    <div className="space-y-3 pt-2">
                      <h2 className="text-base font-black text-[#20223E] font-tamil">
                        {isTa ? 'புகைப்படத் தொகுப்பு' : 'Photo Gallery'}
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                        {selectedEvent.gallery_image_urls.map((url, idx) => (
                          <a
                            key={idx}
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            className="aspect-video rounded-xl overflow-hidden border border-slate-200 block"
                          >
                            <img
                              src={url}
                              alt={`Gallery ${idx + 1}`}
                              className="w-full h-full object-cover hover:scale-105 transition-transform"
                            />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                {Array.isArray(selectedEvent.social_links) &&
                  selectedEvent.social_links.length > 0 && (
                    <div className="space-y-2 pt-4 border-t border-slate-100">
                      <h2 className="text-sm font-black text-[#20223E]">
                        {isTa ? 'தொடர்புடைய இணைப்புகள்' : 'Related Links'}
                      </h2>
                      <div className="flex flex-wrap gap-2.5">
                        {selectedEvent.social_links.map((link, idx) => (
                          <a
                            key={idx}
                            href={link.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-[#91BD32]/15 border border-slate-200 text-xs font-bold text-[#20223E]"
                          >
                            <span>{link.label}</span>
                            <ExternalLink className="w-3.5 h-3.5 text-[#91BD32]" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
              </div>
            </article>
          )}
        </main>
      </div>
    );
  }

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
              const title = isTa ? ev.title_ta || ev.title_en : ev.title_en || ev.title_ta;
              const subtitle = isTa ? ev.subtitle_ta || ev.subtitle_en : ev.subtitle_en || ev.subtitle_ta;
              const desc = isTa
                ? ev.description_ta || ev.description || ev.description_en
                : ev.description_en || ev.description_ta || ev.description;
              return (
                <a
                  key={ev.id}
                  href={`/events/${ev.slug || ev.id}`}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md hover:border-[#91BD32] transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="aspect-video w-full bg-[#20223E] overflow-hidden">
                      {ev.cover_image_url ? (
                        <img
                          src={ev.cover_image_url}
                          alt={title || 'Event'}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#20223E] to-[#264336] text-[#91BD32]">
                          <Calendar className="w-9 h-9" />
                        </div>
                      )}
                    </div>
                    <div className="p-5 space-y-2">
                      {ev.event_date && (
                        <div className="text-xs font-bold text-[#E98A32]">{ev.event_date}</div>
                      )}
                      <h2 className="text-base sm:text-lg font-extrabold text-[#20223E] font-tamil">
                        {title}
                      </h2>
                      {subtitle && (
                        <p className="text-xs font-bold text-[#91BD32] font-tamil">{subtitle}</p>
                      )}
                      {desc && (
                        <p className="text-xs sm:text-sm text-slate-600 font-tamil line-clamp-3 leading-relaxed">
                          {desc}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="px-5 pb-5 pt-1">
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#91BD32] font-tamil">
                      <span>மேலும் அறிய</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </a>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
