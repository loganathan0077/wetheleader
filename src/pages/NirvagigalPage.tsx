import React, { useEffect, useMemo, useState } from 'react';
import { MapPin, Phone, MessageCircle, Leaf, Users, BookOpen, ChevronRight, Quote, Target } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  getPublishedLeadershipProfiles,
  LeadershipProfile,
  resolveLeadershipPhotoUrl,
} from '../services/leadershipService';
import { SEOHead } from '../components/SEOHead';
import { DEFAULT_OG_IMAGE, getOrganizationSchema } from '../utils/seo';

const isValidSocialUrl = (url?: string | null): url is string => {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const FacebookIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M22 12.07C22 6.48 17.52 2 12 2S2 6.48 2 12.07c0 5.02 3.66 9.18 8.44 9.93v-7.03H7.9v-2.9h2.54V9.85c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.24.19 2.24.19v2.47h-1.26c-1.24 0-1.63.77-1.63 1.56v1.89h2.78l-.44 2.9h-2.34V22c4.78-.75 8.43-4.91 8.43-9.93z" />
  </svg>
);

const InstagramIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2zm0 1.8A3.95 3.95 0 0 0 3.8 7.75v8.5a3.95 3.95 0 0 0 3.95 3.95h8.5a3.95 3.95 0 0 0 3.95-3.95v-8.5a3.95 3.95 0 0 0-3.95-3.95h-8.5zm9.15 1.35a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 1.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4z" />
  </svg>
);

const XIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const LinkedInIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
  </svg>
);

const YouTubeIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  </svg>
);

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

  const schemas = useMemo(() => {
    const pageUrl = 'https://www.wetheleaderskkd.in/nirvagigal';
    const orgSchema = getOrganizationSchema();
    const webPageSchema = {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name: 'நிர்வாகிகள் | WE THE LEADERS – கிணத்துக்கடவு',
      description:
        'வீ த லீடர்ஸ் கிணத்துக்கடவு அமைப்பின் நிர்வாகிகள், பொறுப்பாளர்கள் மற்றும் சமூகப் பணியில் ஈடுபடும் தலைவர்களின் விவரங்களை அறிந்துகொள்ளுங்கள்.',
      inLanguage: ['ta', 'en'],
      isPartOf: { '@id': 'https://wetheleaderskkd.in/#website' },
    };

    const personSchemas = profiles.map((p) => {
      const sameAs = [
        p.facebook_url,
        p.instagram_url,
        p.x_url,
        p.linkedin_url,
        p.youtube_url,
      ].filter(isValidSocialUrl);

      const isLoganathan =
        /loganathan/i.test(p.full_name_en || '') ||
        /லோகநாதன்/.test(p.full_name_ta || '');

      if (isLoganathan) {
        return {
          '@context': 'https://schema.org',
          '@type': 'Person',
          '@id': `${pageUrl}#kkr-loganathan`,
          name: 'K.K.R. Loganathan',
          alternateName: Array.from(
            new Set([
              'KKR Loganathan',
              'K. K. R. Loganathan',
              'கி.கே.ஆர். லோகநாதன்',
              p.full_name_ta,
            ].filter(Boolean))
          ),
          jobTitle: p.designation_en || p.designation_ta,
          worksFor: {
            '@type': 'Organization',
            '@id': 'https://wetheleaderskkd.in/#organization',
            name: 'WE THE LEADERS – Kinathukadavu',
            url: 'https://www.wetheleaderskkd.in',
          },
          url: pageUrl,
          ...(p.resolved_photo_url && isValidSocialUrl(p.resolved_photo_url)
            ? { image: p.resolved_photo_url }
            : p.photo_url && !p.photo_url.startsWith('r2:') && isValidSocialUrl(p.photo_url)
            ? { image: p.photo_url }
            : {}),
          ...(sameAs.length > 0 ? { sameAs } : {}),
        };
      }

      return {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: p.full_name_en || p.full_name_ta,
        alternateName: p.full_name_ta,
        jobTitle: p.designation_en || p.designation_ta,
        worksFor: {
          '@type': 'Organization',
          '@id': 'https://wetheleaderskkd.in/#organization',
          name: 'WE THE LEADERS – Kinathukadavu',
        },
        ...(p.resolved_photo_url && isValidSocialUrl(p.resolved_photo_url)
          ? { image: p.resolved_photo_url }
          : p.photo_url && !p.photo_url.startsWith('r2:') && isValidSocialUrl(p.photo_url)
          ? { image: p.photo_url }
          : {}),
        ...(sameAs.length > 0 ? { sameAs } : {}),
      };
    });

    return [orgSchema, webPageSchema, ...personSchemas];
  }, [profiles]);

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex flex-col">
      <SEOHead
        title="நிர்வாகிகள் | WE THE LEADERS – கிணத்துக்கடவு"
        description="வீ த லீடர்ஸ் கிணத்துக்கடவு அமைப்பின் நிர்வாகிகள், பொறுப்பாளர்கள் மற்றும் சமூகப் பணியில் ஈடுபடும் தலைவர்களின் விவரங்களை அறிந்துகொள்ளுங்கள்."
        keywords={[
          'WE THE LEADERS',
          'We The Leaders Kinathukadavu',
          'We The Leaders KKD',
          'வீ த லீடர்ஸ்',
          'கிணத்துக்கடவு நிர்வாகிகள்',
          'கிணத்துக்கடவு சமூக அமைப்பு',
          'Kinathukadavu community',
          'Kinathukadavu leaders',
          'K.K.R. Loganathan',
          'KKR Loganathan',
          'K. K. R. Loganathan',
          'Loganathan Kinathukadavu',
          'K.K.R. Loganathan WE THE LEADERS',
          'KKR Loganathan Kinathukadavu',
          'Loganathan Community Leader',
          'கி.கே.ஆர். லோகநாதன்',
          'லோகநாதன் கிணத்துக்கடவு',
          'வீ த லீடர்ஸ் லோகநாதன்',
        ]}
        canonicalUrl="https://www.wetheleaderskkd.in/nirvagigal"
        ogImage={DEFAULT_OG_IMAGE}
        ogType="website"
        breadcrumbs={[
          { name: 'Home', url: 'https://www.wetheleaderskkd.in/' },
          { name: 'நிர்வாகிகள்', url: 'https://www.wetheleaderskkd.in/nirvagigal' },
        ]}
        schemas={schemas}
      />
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

      {/* Breadcrumb Navigation */}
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
            {isTa ? 'நிர்வாகிகள்' : 'Leadership Team'}
          </li>
        </ol>
      </nav>

      {/* 2. LEADERSHIP PROFILE CARDS GRID */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* APA. MANIKANDAKUMAR PROFILE SECTION (Always visible at top of Nirvagigal page) */}
        <section
          aria-label={isTa ? 'திரு. APA. மணிகண்டகுமார்' : 'Mr. APA. Manikandakumar'}
          className="bg-white rounded-3xl p-6 sm:p-8 lg:p-10 shadow-sm border border-slate-200 mb-10"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Column: Prominent Profile Photograph (5 Cols) */}
            <div className="lg:col-span-5 flex flex-col items-center">
              <div className="relative w-full max-w-sm sm:max-w-md rounded-2xl overflow-hidden shadow-lg border-4 border-white bg-slate-100 group">
                <img
                  src="/apa-manikandakumar.jpg"
                  alt="APA Manikandakumar - WE THE LEADERS Kinathukadavu"
                  className="w-full h-auto object-cover transform transition-transform duration-500 group-hover:scale-102"
                  loading="eager"
                  width="480"
                  height="600"
                />
                <div className="absolute top-3 left-3 bg-[#20223E]/90 backdrop-blur-xs text-white px-3 py-1 rounded-lg text-[10px] font-black tracking-wider uppercase border border-white/20">
                  WE THE LEADERS
                </div>
              </div>
              <div className="mt-4 text-center">
                <h2 className="text-lg sm:text-xl font-black text-[#20223E] leading-tight">
                  {isTa ? 'திரு. APA. மணிகண்டகுமார்' : 'Mr. APA. Manikandakumar'}
                </h2>
                <p className="text-xs font-bold text-[#91BD32] uppercase tracking-wider mt-0.5">
                  WE THE LEADERS – Kinathukadavu
                </p>
              </div>
            </div>

            {/* Right Column: Profile Content & Biography (7 Cols) */}
            <div className="lg:col-span-7 space-y-6 text-left">
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-2xl sm:text-3xl font-black text-[#20223E] tracking-tight">
                  {isTa ? 'திரு. APA. மணிகண்டகுமார்' : 'Mr. APA. Manikandakumar'}
                </h2>
                <p className="text-sm sm:text-base font-bold text-[#2878B9] mt-0.5">
                  WE THE LEADERS – Kinathukadavu
                </p>
              </div>

              {isTa ? (
                <div className="space-y-4 text-sm sm:text-base text-slate-700 leading-relaxed font-tamil">
                  <p>
                    அண்ணாமலை அவர்களின் வழிகாட்டுதலின்படி, கிணத்துக்கடவு, பொள்ளாச்சி மற்றும் கோயம்புத்தூர் மாவட்ட சுற்றுவட்டாரப் பகுதிகளில் இளைஞர்களை ஒன்றிணைத்து, சமூகப் பொறுப்புணர்வு, மக்கள் சேவை மற்றும் தலைமைத்துவச் சிந்தனைகளை வளர்ப்பதை நோக்கமாகக் கொண்டு செயல்பட்டு வருகிறார்.
                  </p>
                  <p>
                    இளைஞர்களின் திறமைகளை வெளிக்கொண்டு வருதல், கிராமப்புற மக்களின் தேவைகளுக்காகக் குரல் கொடுத்தல், சமூக நலப் பணிகளில் பங்கேற்றல் மற்றும் ஊர் வளர்ச்சியில் இளைஞர்களின் ஆக்கப்பூர்வமான பங்களிப்பை அதிகரித்தல் ஆகியவற்றை முக்கிய பணிகளாக முன்னெடுத்துள்ளார்.
                  </p>
                </div>
              ) : (
                <div className="space-y-4 text-sm sm:text-base text-slate-700 leading-relaxed">
                  <p className="font-semibold text-slate-800">
                    Mr. APA. Manikandakumar is the prominent leader and public face of WE THE LEADERS – Kinathukadavu.
                  </p>
                  <p>
                    Under the guidance of Mr. Annamalai, he works dedicatedly to unite and inspire youth across Kinathukadavu, Pollachi and the wider Coimbatore district, instilling social responsibility, grassroots civic action and progressive community leadership.
                  </p>
                  <p>
                    His focus is on empowering youth participation, advocating for local community needs, leading welfare activities and creating opportunities for young people to actively contribute to the sustainable development of our villages and wards.
                  </p>
                </div>
              )}

              {/* Dedicated Vision Box */}
              <div className="p-5 rounded-2xl bg-[#F5F7FA] border-l-4 border-[#91BD32] border border-slate-200 relative">
                <Quote className="w-8 h-8 text-[#91BD32]/30 absolute top-3 right-3" />
                <div className="flex items-center gap-2 mb-1.5 text-xs font-black uppercase tracking-wider text-[#20223E]">
                  <Target className="w-4 h-4 text-[#91BD32]" />
                  <span>{isTa ? 'அவரது நோக்கம்:' : 'His Vision:'}</span>
                </div>
                <p className="text-sm sm:text-base font-bold text-slate-800 leading-snug">
                  {isTa
                    ? 'இளைஞர்கள் ஒன்றிணைந்து, சமூக மாற்றத்திற்கான பொறுப்பை ஏற்று, நமது மண்ணுக்கும் மக்களுக்கும் பயனுள்ள செயல்களை முன்னெடுப்பதே.'
                    : 'To unite young people, inspire responsible leadership and encourage meaningful action for the welfare and development of our people and our community.'}
                </p>
              </div>

              {/* Prominent Motto Ribbon */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#20223E] text-white text-center shadow-md border-2 border-[#91BD32]">
                {!isTa && (
                  <p className="text-xs font-extrabold text-[#91BD32] uppercase tracking-widest mb-1">
                    OUR CORE MOTTO
                  </p>
                )}
                <h3 className="text-base sm:text-xl font-black text-white tracking-tight">
                  {isTa ? '"மாறுவோம்; மாற்றுவோம்.."' : 'Our Land, Our People, Our Responsibility!'}
                </h3>
              </div>
            </div>
          </div>
        </section>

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
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {profiles.map((p) => {
              const name = isTa ? p.full_name_ta : p.full_name_en || p.full_name_ta;
              const designation = isTa ? p.designation_ta : p.designation_en || p.designation_ta;
              const village = isTa ? p.village_ta : p.village_en || p.village_ta;
              const bio = isTa ? p.bio_ta : p.bio_en || p.bio_ta;
              const isExpanded = Boolean(expandedIds[p.id]);
              const cleanPhone = (p.phone || '').replace(/[^0-9+]/g, '');
              const cleanWa = (p.whatsapp || '').replace(/[^0-9]/g, '');

              const isLoganathan =
                /loganathan/i.test(p.full_name_en || '') ||
                /லோகநாதன்/.test(p.full_name_ta || '');
              const photoAlt = isLoganathan
                ? `K.K.R. Loganathan – ${designation}, WE THE LEADERS, Kinathukadavu`
                : `${name} – ${designation}`;

              return (
                <article
                  key={p.id}
                  itemScope
                  itemType="https://schema.org/Person"
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow p-5 sm:p-6 flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    {/* A. Profile Header */}
                    <div className="flex items-start gap-4">
                      <div className="w-[100px] h-[100px] md:w-[110px] md:h-[110px] lg:w-[120px] lg:h-[120px] rounded-[12px] overflow-hidden border border-slate-200 bg-slate-100 flex-shrink-0">
                        {(p.resolved_photo_url || (p.photo_url && !p.photo_url.startsWith('r2:'))) ? (
                          <img
                            src={p.resolved_photo_url || p.photo_url || ''}
                            alt={photoAlt}
                            itemProp="image"
                            width={120}
                            height={120}
                            loading="lazy"
                            className="w-full h-full object-cover"
                            onError={async (e) => {
                              const img = e.currentTarget;
                              if (img.dataset.retried || !p.photo_url?.startsWith('r2:')) return;
                              img.dataset.retried = '1';
                              const fresh = await resolveLeadershipPhotoUrl(p.photo_url);
                              if (fresh) {
                                setProfiles((prev) =>
                                  prev.map((item) =>
                                    item.id === p.id ? { ...item, resolved_photo_url: fresh } : item
                                  )
                                );
                              } else {
                                setProfiles((prev) =>
                                  prev.map((item) =>
                                    item.id === p.id ? { ...item, resolved_photo_url: null } : item
                                  )
                                );
                              }
                            }}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400">
                            <Users className="w-8 h-8" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <h2 itemProp="name" className="text-base sm:text-lg font-black text-[#20223E] leading-snug font-tamil break-words">
                          {name}
                        </h2>
                        <span
                          itemProp="jobTitle"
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
                  {(cleanPhone ||
                    cleanWa ||
                    isValidSocialUrl(p.facebook_url) ||
                    isValidSocialUrl(p.instagram_url) ||
                    isValidSocialUrl(p.x_url) ||
                    isValidSocialUrl(p.linkedin_url) ||
                    isValidSocialUrl(p.youtube_url)) && (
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
                            aria-label={`${name} WhatsApp`}
                            title="WhatsApp"
                            className="p-1.5 rounded-lg bg-green-50 text-green-600 hover:bg-green-100 transition-colors"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
                        )}
                        {isValidSocialUrl(p.facebook_url) && (
                          <a
                            href={p.facebook_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${name} on Facebook`}
                            title="Facebook"
                            className="p-1.5 rounded-lg bg-[#1877F2]/10 text-[#1877F2] hover:bg-[#1877F2]/20 transition-colors"
                          >
                            <FacebookIcon className="w-4 h-4" />
                          </a>
                        )}
                        {isValidSocialUrl(p.instagram_url) && (
                          <a
                            href={p.instagram_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${name} on Instagram`}
                            title="Instagram"
                            className="p-1.5 rounded-lg bg-[#E4405F]/10 text-[#E4405F] hover:bg-[#E4405F]/20 transition-colors"
                          >
                            <InstagramIcon className="w-4 h-4" />
                          </a>
                        )}
                        {isValidSocialUrl(p.x_url) && (
                          <a
                            href={p.x_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${name} on X`}
                            title="X (Twitter)"
                            className="p-1.5 rounded-lg bg-slate-100 text-[#0F1419] hover:bg-slate-200 transition-colors"
                          >
                            <XIcon className="w-4 h-4" />
                          </a>
                        )}
                        {isValidSocialUrl(p.linkedin_url) && (
                          <a
                            href={p.linkedin_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${name} on LinkedIn`}
                            title="LinkedIn"
                            className="p-1.5 rounded-lg bg-[#0A66C2]/10 text-[#0A66C2] hover:bg-[#0A66C2]/20 transition-colors"
                          >
                            <LinkedInIcon className="w-4 h-4" />
                          </a>
                        )}
                        {isValidSocialUrl(p.youtube_url) && (
                          <a
                            href={p.youtube_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${name} on YouTube`}
                            title="YouTube"
                            className="p-1.5 rounded-lg bg-[#FF0000]/10 text-[#FF0000] hover:bg-[#FF0000]/20 transition-colors"
                          >
                            <YouTubeIcon className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
          </>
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
          <div className="pt-2 flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-slate-300">
            <a href="/" className="hover:text-[#91BD32] transition-colors">
              {isTa ? 'முகப்பு' : 'Home'}
            </a>
            <span aria-hidden="true">&bull;</span>
            <a href="/about" className="hover:text-[#91BD32] transition-colors">
              {isTa ? 'எங்களைப் பற்றி' : 'About Us'}
            </a>
            <span aria-hidden="true">&bull;</span>
            <a href="/about-kinathukadavu" className="hover:text-[#91BD32] transition-colors">
              {isTa ? 'நமது கிணத்துக்கடவு' : 'About Kinathukadavu'}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
