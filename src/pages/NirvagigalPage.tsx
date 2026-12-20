import React, { useEffect, useState } from 'react';
import { MapPin, Phone, MessageCircle, Leaf, Users, BookOpen } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getPublishedLeadershipProfiles, LeadershipProfile } from '../services/leadershipService';

export const NirvagigalPage: React.FC = () => {
  const { language } = useLanguage();
  const isTa = language === 'ta';
  const [profiles, setProfiles] = useState<LeadershipProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let mounted = true;
    getPublishedLeadershipProfiles()
      .then((data) => {
        if (mounted) setProfiles(data);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex flex-col">
      {/* 1. TOP HERO BANNER */}
      <section className="relative bg-[#20223E] text-white overflow-hidden">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9 relative z-10 text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#91BD32]/20 border border-[#91BD32]/40 text-[#91BD32] text-xs font-bold">
            <Leaf className="w-3.5 h-3.5" />
            <span>WE THE LEADERS – {isTa ? 'கிணத்துக்கடவு' : 'Kinathukadavu'}</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight font-tamil">
            {isTa ? 'நிர்வாகிகள்' : 'Leadership Team'}
          </h1>
          <p className="text-xs sm:text-sm font-bold text-[#E98A32] font-tamil">
            {isTa ? 'நம் மண், நம் மக்கள், நம் பொறுப்பு!' : 'Our Land, Our People, Our Responsibility!'}
          </p>
        </div>

        {/* Orange & Green Bottom Border */}
        <div className="h-2 w-full bg-gradient-to-r from-[#E98A32] via-[#91BD32] to-[#E98A32]" />
      </section>

      {/* 2. LEADERSHIP PROFILE CARDS GRID */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm animate-pulse h-72" />
            ))}
          </div>
        ) : profiles.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 border border-slate-200 shadow-sm text-center max-w-xl mx-auto space-y-3">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#91BD32]/15 text-[#20223E] flex items-center justify-center">
              <Users className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-black text-[#20223E] font-tamil">
              {isTa ? 'நிர்வாகிகள் விவரங்கள் விரைவில் புதுப்பிக்கப்படும்' : 'Leadership Profiles Coming Soon'}
            </h2>
            <p className="text-sm text-slate-600 font-tamil">
              {isTa
                ? 'தற்போது வெளியிடப்பட்ட நிர்வாகி விவரங்கள் இல்லை.'
                : 'No published leadership profiles are available at the moment.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {profiles.map((p) => {
              const name = isTa ? p.full_name_ta : p.full_name_en || p.full_name_ta;
              const designation = isTa ? p.designation_ta : p.designation_en || p.designation_ta;
              const village = isTa ? p.village_ta : p.village_en || p.village_ta;
              const bio = isTa ? p.bio_ta : p.bio_en || p.bio_ta;
              const isExpanded = Boolean(expandedIds[p.id]);
              const cleanPhone = (p.phone || '').replace(/[^0-9+]/g, '');
              const cleanWa = (p.whatsapp || '').replace(/[^0-9]/g, '');

              return (
                <article
                  key={p.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow p-5 sm:p-6 flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    {/* A. Profile Header */}
                    <div className="flex items-start gap-4">
                      <div className="w-[100px] h-[100px] md:w-[110px] md:h-[110px] lg:w-[120px] lg:h-[120px] rounded-[12px] overflow-hidden border border-slate-200 bg-slate-100 flex-shrink-0">
                        {p.photo_url && !p.photo_url.startsWith('r2:') ? (
                          <img
                            src={p.photo_url}
                            alt={name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400">
                            <Users className="w-8 h-8" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <h2 className="text-base sm:text-lg font-black text-[#20223E] leading-snug font-tamil break-words">
                          {name}
                        </h2>
                        <span
                          className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold text-white"
                          style={{ backgroundColor: p.designation_color || '#2878B9' }}
                        >
                          {designation}
                        </span>
                        {village && (
                          <p className="flex items-center gap-1 text-xs text-slate-600 font-medium pt-0.5">
                            <MapPin className="w-3.5 h-3.5 text-[#E98A32] flex-shrink-0" />
                            <span className="truncate">{village}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    {/* B. Biography Section */}
                    {bio && bio.trim().length > 0 && (
                      <div className="pt-3 border-t border-slate-100 space-y-1.5">
                        <h3 className="text-xs font-black text-[#91BD32] uppercase flex items-center gap-1.5 font-tamil">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>{isTa ? 'சுயவிவரம் (Bio)' : 'Biography'}</span>
                        </h3>
                        <p
                          className={`text-xs sm:text-sm text-slate-600 leading-relaxed font-tamil ${
                            isExpanded ? '' : 'line-clamp-4'
                          }`}
                        >
                          {bio}
                        </p>
                        {bio.length > 140 && (
                          <button
                            type="button"
                            onClick={() => toggleExpand(p.id)}
                            className="text-xs font-bold text-[#2878B9] hover:underline cursor-pointer"
                          >
                            {isExpanded
                              ? isTa ? 'சுருக்கு' : 'Show Less'
                              : isTa ? 'மேலும் படிக்க' : 'Read More'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* C. Contact & Social Media */}
                  {(cleanPhone || cleanWa || p.facebook_url || p.instagram_url || p.x_url || p.linkedin_url) && (
                    <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      {cleanPhone && (
                        <a
                          href={`tel:${cleanPhone}`}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#20223E] hover:text-[#2878B9]"
                        >
                          <Phone className="w-3.5 h-3.5 text-[#91BD32]" />
                          <span>{p.phone}</span>
                        </a>
                      )}
                      <div className="flex items-center gap-2 ml-auto">
                        {cleanWa && (
                          <a
                            href={`https://wa.me/${cleanWa}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="WhatsApp"
                            className="p-1.5 rounded-lg bg-green-50 text-green-600 hover:bg-green-100"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
                        )}
                        {p.facebook_url && (
                          <a
                            href={p.facebook_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2 py-1 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-bold hover:bg-blue-100"
                          >
                            FB
                          </a>
                        )}
                        {p.instagram_url && (
                          <a
                            href={p.instagram_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2 py-1 rounded-lg bg-pink-50 text-pink-600 text-[11px] font-bold hover:bg-pink-100"
                          >
                            IG
                          </a>
                        )}
                        {p.x_url && (
                          <a
                            href={p.x_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2 py-1 rounded-lg bg-slate-100 text-slate-800 text-[11px] font-bold hover:bg-slate-200"
                          >
                            X
                          </a>
                        )}
                        {p.linkedin_url && (
                          <a
                            href={p.linkedin_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2 py-1 rounded-lg bg-sky-50 text-sky-700 text-[11px] font-bold hover:bg-sky-100"
                          >
                            IN
                          </a>
                        )}
                        {p.youtube_url && (
                          <a
                            href={p.youtube_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2 py-1 rounded-lg bg-red-50 text-red-600 text-[11px] font-bold hover:bg-red-100"
                          >
                            YT
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* 3. BOTTOM COMMUNITY BANNER */}
      <section className="bg-[#20223E] text-white border-t-4 border-[#91BD32]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 text-center space-y-3">
          <img src="/logo1.png" alt="WE THE LEADERS" className="h-10 w-auto mx-auto object-contain" />
          <h2 className="text-lg sm:text-2xl font-black font-tamil text-[#91BD32]">
            {isTa ? 'நாம் ஒரு அணியாக... சமூக நலனுக்காக!' : 'Together as One Team... For Community Welfare!'}
          </h2>
          <p className="text-xs sm:text-sm font-bold text-slate-300 font-tamil">
            {isTa ? 'நம் மண், நம் மக்கள், நம் பொறுப்பு!' : 'Our Land, Our People, Our Responsibility!'}
          </p>
        </div>
      </section>
    </div>
  );
};
