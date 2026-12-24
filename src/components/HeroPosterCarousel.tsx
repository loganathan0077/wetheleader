import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock,
  Shield,
  Megaphone,
  Users,
} from 'lucide-react';
import { WebsiteSettings } from '../services/settingsService';

interface HeroPosterCarouselProps {
  settings: WebsiteSettings;
  onRegisterClick: () => void;
  onComplaintsClick?: () => void;
}

interface SlideData {
  id: number;
  headingLine1: string;
  headingLine2: string;
  tagline?: string;
  description: string;
  ctaText: string;
  ctaAction: 'register' | 'complaints';
  highlights?: { icon: 'clock' | 'check' | 'shield'; text: string }[];
  customImage?: string;
}

const SLIDE_INTERVAL_MS = 3000;

/** Default SVG Illustration 1: Kinathukadavu Landscape */
const Slide1DefaultIllustration: React.FC = () => (
  <svg
    viewBox="0 0 560 400"
    className="w-full h-full max-h-[340px] sm:max-h-[400px] drop-shadow-2xl select-none"
    role="img"
    aria-label="Kinathukadavu mountains, sunrise, fields, temple tower, palm trees, and wind turbines"
  >
    <defs>
      <linearGradient id="s1Sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#161830" />
        <stop offset="55%" stopColor="#20223E" />
        <stop offset="100%" stopColor="#264336" />
      </linearGradient>
      <radialGradient id="s1Sun" cx="50%" cy="55%" r="45%">
        <stop offset="0%" stopColor="#FDE047" stopOpacity="0.95" />
        <stop offset="45%" stopColor="#E98A32" stopOpacity="0.7" />
        <stop offset="100%" stopColor="#E98A32" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="s1Field1" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#91BD32" />
        <stop offset="100%" stopColor="#4B7419" />
      </linearGradient>
      <linearGradient id="s1Field2" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#659220" />
        <stop offset="100%" stopColor="#2D5218" />
      </linearGradient>
    </defs>

    {/* Poster Frame */}
    <rect x="8" y="8" width="544" height="384" rx="24" fill="url(#s1Sky)" stroke="#91BD32" strokeOpacity="0.35" strokeWidth="2" />

    {/* Sunrise Glow */}
    <circle cx="300" cy="215" r="145" fill="url(#s1Sun)" />
    <circle cx="300" cy="215" r="46" fill="#FDBA74" opacity="0.9" />

    {/* Distant Mountains */}
    <path d="M10 240 L110 150 L200 205 L310 135 L425 200 L515 155 L550 185 L550 260 L10 260 Z" fill="#1C2242" />
    <path d="M10 250 L95 185 L185 225 L270 175 L370 225 L475 180 L550 215 L550 270 L10 270 Z" fill="#23314A" opacity="0.9" />

    {/* Wind Turbines */}
    {[
      { x: 115, y: 150, s: 0.9 },
      { x: 165, y: 168, s: 0.72 },
      { x: 455, y: 158, s: 0.85 },
    ].map((t, i) => (
      <g key={i} transform={`translate(${t.x}, ${t.y}) scale(${t.s})`}>
        <line x1="0" y1="0" x2="0" y2="62" stroke="#CBD5E1" strokeWidth="2.5" />
        <circle cx="0" cy="0" r="3.5" fill="#E98A32" />
        <path d="M0 0 L-4 -28 L2 -28 Z" fill="#E2E8F0" />
        <path d="M0 0 L24 14 L20 19 Z" fill="#E2E8F0" />
        <path d="M0 0 L-22 16 L-25 11 Z" fill="#E2E8F0" />
      </g>
    ))}

    {/* Green Agricultural Fields */}
    <path d="M8 258 Q160 228 310 255 T552 246 L552 392 L8 392 Z" fill="url(#s1Field2)" />
    <path d="M8 288 Q180 260 350 295 T552 278 L552 392 L8 392 Z" fill="url(#s1Field1)" />
    {/* Field Furrows */}
    <path d="M35 335 Q190 308 360 342" stroke="#BCE367" strokeOpacity="0.35" strokeWidth="2.5" fill="none" />
    <path d="M25 360 Q200 332 390 368" stroke="#BCE367" strokeOpacity="0.3" strokeWidth="2.5" fill="none" />

    {/* Temple Gopuram (Tower) */}
    <g transform="translate(245, 198)">
      <rect x="6" y="42" width="38" height="22" fill="#E98A32" rx="2" />
      <polygon points="8,42 42,42 38,28 12,28" fill="#D97706" />
      <polygon points="12,28 38,28 34,15 16,15" fill="#E98A32" />
      <polygon points="16,15 34,15 29,4 21,4" fill="#F59E0B" />
      <rect x="21" y="0" width="8" height="4" fill="#FDE047" rx="1" />
      <rect x="20" y="49" width="10" height="15" fill="#20223E" rx="1" />
    </g>

    {/* Village Houses */}
    <g transform="translate(78, 254)">
      <rect x="0" y="14" width="34" height="20" fill="#F1F5F9" rx="2" />
      <polygon points="-4,14 17,0 38,14" fill="#E98A32" />
      <rect x="12" y="21" width="9" height="13" fill="#20223E" />
    </g>
    <g transform="translate(124, 260)">
      <rect x="0" y="12" width="28" height="18" fill="#E2E8F0" rx="2" />
      <polygon points="-3,12 14,0 31,12" fill="#2878B9" />
      <rect x="10" y="18" width="7" height="12" fill="#20223E" />
    </g>

    {/* Palm Trees */}
    {[
      { x: 398, y: 272, s: 1 },
      { x: 432, y: 282, s: 0.85 },
      { x: 486, y: 270, s: 1.05 },
    ].map((p, i) => (
      <g key={i} transform={`translate(${p.x}, ${p.y}) scale(${p.s})`}>
        <path d="M0 45 Q4 20 2 0" stroke="#3F2E21" strokeWidth="4.5" fill="none" strokeLinecap="round" />
        <path d="M2 0 Q-18 -8 -26 6" stroke="#91BD32" strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M2 0 Q-14 -18 -20 -10" stroke="#A3D13E" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d="M2 0 Q20 -10 28 5" stroke="#91BD32" strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M2 0 Q18 -18 22 -8" stroke="#A3D13E" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d="M2 0 Q4 -20 0 -24" stroke="#BCE367" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      </g>
    ))}
  </svg>
);

/** Default SVG Illustration 2: Public Grievances (Clipboard, Megaphone & Community) */
const Slide2DefaultIllustration: React.FC = () => (
  <svg
    viewBox="0 0 560 400"
    className="w-full h-full max-h-[340px] sm:max-h-[400px] drop-shadow-2xl select-none"
    role="img"
    aria-label="Clipboard with green checkmarks, orange-accented megaphone, and community members"
  >
    <defs>
      <linearGradient id="s2Bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#1A1D38" />
        <stop offset="100%" stopColor="#1F3B2E" />
      </linearGradient>
    </defs>

    <rect x="8" y="8" width="544" height="384" rx="24" fill="url(#s2Bg)" stroke="#E98A32" strokeOpacity="0.4" strokeWidth="2" />

    {/* Subtle Village Horizon */}
    <path d="M8 295 Q150 265 290 290 T552 280 L552 392 L8 392 Z" fill="#2A4D22" opacity="0.7" />
    <path d="M8 328 Q210 305 390 330 T552 320 L552 392 L8 392 Z" fill="#46721A" opacity="0.8" />

    {/* Large Clipboard */}
    <g transform="translate(155, 58)">
      <rect x="0" y="16" width="168" height="224" rx="16" fill="#20223E" stroke="#91BD32" strokeWidth="3" />
      <rect x="14" y="34" width="140" height="190" rx="10" fill="#F8FAFC" />
      {/* Clip */}
      <rect x="52" y="0" width="64" height="26" rx="8" fill="#E98A32" />
      <circle cx="84" cy="13" r="5" fill="#20223E" />

      {/* Checklist Rows with Green Checkmarks */}
      {[56, 108, 160].map((y, idx) => (
        <g key={idx} transform={`translate(28, ${y})`}>
          <circle cx="14" cy="14" r="12" fill="#91BD32" />
          <path d="M8 14 L12 18 L20 9" stroke="#20223E" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="34" y="6" width="76" height="6" rx="3" fill="#20223E" opacity="0.8" />
          <rect x="34" y="17" width="54" height="5" rx="2.5" fill="#64748B" opacity="0.6" />
        </g>
      ))}
    </g>

    {/* Megaphone with Orange Accents */}
    <g transform="translate(332, 95) rotate(-14)">
      <polygon points="0,35 92,0 92,86 0,51" fill="#E98A32" />
      <ellipse cx="92" cy="43" rx="10" ry="43" fill="#F59E0B" />
      <rect x="-14" y="33" width="20" height="20" rx="4" fill="#2878B9" />
      <path d="M8 53 L14 82 L28 80 L20 55 Z" fill="#20223E" stroke="#91BD32" strokeWidth="2" />
      {/* Sound Waves */}
      <path d="M112 22 Q128 43 112 64" stroke="#91BD32" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M126 10 Q148 43 126 76" stroke="#E98A32" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    </g>

    {/* Community Members */}
    {[
      { x: 90, c: '#2878B9' },
      { x: 390, c: '#91BD32' },
      { x: 455, c: '#E98A32' },
    ].map((m, i) => (
      <g key={i} transform={`translate(${m.x}, 255)`}>
        <circle cx="20" cy="18" r="14" fill="#FDBA74" />
        <path d="M2 70 C2 42 38 42 38 70 Z" fill={m.c} />
      </g>
    ))}
  </svg>
);

/** Default SVG Illustration 3: Unity & New Membership */
const Slide3DefaultIllustration: React.FC = () => (
  <svg
    viewBox="0 0 560 400"
    className="w-full h-full max-h-[340px] sm:max-h-[400px] drop-shadow-2xl select-none"
    role="img"
    aria-label="Diverse community members standing united with arms around one another at sunrise over green hills"
  >
    <defs>
      <linearGradient id="s3Sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1A1C36" />
        <stop offset="100%" stopColor="#264D2C" />
      </linearGradient>
      <radialGradient id="s3Sun" cx="50%" cy="48%" r="42%">
        <stop offset="0%" stopColor="#FDE047" stopOpacity="0.95" />
        <stop offset="55%" stopColor="#E98A32" stopOpacity="0.65" />
        <stop offset="100%" stopColor="#E98A32" stopOpacity="0" />
      </radialGradient>
    </defs>

    <rect x="8" y="8" width="544" height="384" rx="24" fill="url(#s3Sky)" stroke="#91BD32" strokeOpacity="0.4" strokeWidth="2" />

    {/* Sunrise */}
    <circle cx="280" cy="175" r="150" fill="url(#s3Sun)" />
    <circle cx="280" cy="175" r="48" fill="#FDBA74" opacity="0.9" />

    {/* Green Hills */}
    <path d="M8 250 Q140 190 280 235 T552 215 L552 392 L8 392 Z" fill="#3B6919" />
    <path d="M8 295 Q190 250 360 288 T552 275 L552 392 L8 392 Z" fill="#63961F" />

    {/* United Community Members Standing Together */}
    {[
      { x: 118, h: 0.92, shirt: '#2878B9', skin: '#E2A878' },
      { x: 192, h: 1.0, shirt: '#91BD32', skin: '#C68652' },
      { x: 268, h: 1.06, shirt: '#E98A32', skin: '#F1C29B' },
      { x: 344, h: 1.0, shirt: '#2878B9', skin: '#D49566' },
      { x: 418, h: 0.94, shirt: '#91BD32', skin: '#E2A878' },
    ].map((p, idx) => (
      <g key={idx} transform={`translate(${p.x}, ${200 + (1.06 - p.h) * 80}) scale(${p.h})`}>
        {/* Arms linked */}
        <path d="M-16 54 Q15 44 46 54" stroke={p.shirt} strokeWidth="12" strokeLinecap="round" fill="none" />
        {/* Body */}
        <rect x="0" y="42" width="32" height="72" rx="12" fill={p.shirt} />
        {/* Head */}
        <circle cx="16" cy="20" r="16" fill={p.skin} />
      </g>
    ))}
  </svg>
);

export const HeroPosterCarousel: React.FC<HeroPosterCarouselProps> = ({
  settings,
  onRegisterClick,
  onComplaintsClick,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const slides: SlideData[] = [
    {
      id: 1,
      headingLine1: 'நம் மண், நம் மக்கள்,',
      headingLine2: 'நம் பொறுப்பு!',
      tagline: '"Be the Beginning of Change" • Kinathukadavu, Coimbatore',
      description:
        'WE THE LEADERS (வீ த லீடர்ஸ்) அமைப்பிற்கு உங்களை வரவேற்கிறோம். கிணத்துக்கடவு, பொள்ளாச்சி மற்றும் கோயம்புத்தூர் சுற்றுவட்டாரப் பகுதிகளில் உள்ள கிராமங்கள் மற்றும் வார்டுகளை இணைக்கும் ஒரு வலிமையான, இளைஞர் தலைமையிலான சமூக சேவை மக்கள் இயக்கம்.',
      ctaText: 'இன்றே இணைந்திடுங்கள்!',
      ctaAction: 'register',
      highlights: [
        { icon: 'clock', text: '1 நிமிடத்தில் விரைவான பதிவு' },
        { icon: 'check', text: 'உடனடி உறுப்பினர் எண் உருவாக்கம்' },
        { icon: 'shield', text: '100% இலவசம் & பாதுகாப்பானது' },
      ],
      customImage: settings.hero_slide_1_image,
    },
    {
      id: 2,
      headingLine1: 'உங்கள் குறைகள் –',
      headingLine2: 'எங்கள் கவனம்!',
      description:
        'கிணத்துக்கடவு பகுதி மக்களின் குறைகள் மற்றும் பொதுப் பிரச்சினைகளை எங்களிடம் தெரிவியுங்கள். உங்கள் குரலுக்கு முக்கியத்துவம் அளிப்போம்.',
      ctaText: 'குறையைப் பதிவு செய்ய',
      ctaAction: 'complaints',
      customImage: settings.hero_slide_2_image,
    },
    {
      id: 3,
      headingLine1: 'மாற்றத்தின் பயணத்தில்',
      headingLine2: 'இணையுங்கள்!',
      tagline: 'நம் ஊர் • நம் மக்கள் • நம் பொறுப்பு',
      description:
        'நமது மண், மக்கள் மற்றும் சமூகத்தின் வளர்ச்சிக்காக ஒன்றிணைந்து செயல்படுவோம். இன்று உறுப்பினராக இணையுங்கள்.',
      ctaText: 'உறுப்பினராக இணைய',
      ctaAction: 'register',
      customImage: settings.hero_slide_3_image,
    },
  ];

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const goToNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  const goToPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  // Auto-rotate every 3 seconds when not paused and reduced motion is not preferred
  useEffect(() => {
    if (isPaused || prefersReducedMotion) return;
    const timer = window.setInterval(goToNext, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isPaused, prefersReducedMotion, goToNext]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 45) {
      if (diff > 0) goToNext();
      else goToPrev();
    }
    touchStartX.current = null;
  };

  const currentSlide = slides[activeIndex];

  const handleCtaClick = () => {
    if (currentSlide.ctaAction === 'complaints' && onComplaintsClick) {
      onComplaintsClick();
    } else {
      onRegisterClick();
    }
  };

  const renderDefaultVisual = (slideId: number) => {
    if (slideId === 1) return <Slide1DefaultIllustration />;
    if (slideId === 2) return <Slide2DefaultIllustration />;
    return <Slide3DefaultIllustration />;
  };

  return (
    <section
      id="about"
      aria-label="WE THE LEADERS Poster Carousel"
      className="relative overflow-hidden bg-gradient-to-br from-[#20223E] via-[#1c2b3a] to-[#1e4620] text-white select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Subtle Ambient Lighting */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#91BD32]/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 right-10 w-96 h-96 rounded-full bg-[#E98A32]/15 blur-3xl" />

      {/* Main Poster Container - Fixed consistent height across all 3 slides */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 pt-8 pb-16 sm:pt-10 sm:pb-20 lg:py-12 lg:pb-20 h-[760px] sm:h-[720px] lg:h-[560px] flex items-center">
        <div
          key={currentSlide.id}
          className={`w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center ${
            prefersReducedMotion ? '' : 'animate-fadeIn'
          }`}
        >
          {/* LEFT COLUMN: Poster Typography & CTA */}
          <div className="lg:col-span-7 flex flex-col justify-center space-y-4 sm:space-y-5 text-left">
            {/* Orange Accent Stroke */}
            <div className="flex items-center gap-3">
              <span className="h-1.5 w-14 rounded-full bg-[#E98A32]" />
              <span className="h-1.5 w-4 rounded-full bg-[#91BD32]" />
            </div>

            {/* Bold Tamil Poster Heading */}
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black font-tamil leading-tight tracking-tight text-white">
              <span className="block">{currentSlide.headingLine1}</span>
              <span className="block text-[#91BD32] drop-shadow-sm mt-1">
                {currentSlide.headingLine2}
              </span>
            </h1>

            {/* Supporting Tagline */}
            {currentSlide.tagline && (
              <div className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-lg bg-[#20223E]/80 border border-[#E98A32]/60 text-[#E98A32] font-bold text-xs sm:text-sm">
                <span className="w-2 h-2 rounded-full bg-[#E98A32] flex-shrink-0" />
                <span>{currentSlide.tagline}</span>
              </div>
            )}

            {/* White Tamil Body Text */}
            <p className="text-sm sm:text-base lg:text-lg text-white/90 font-medium font-tamil leading-relaxed max-w-2xl">
              {currentSlide.description}
            </p>

            {/* Green Gradient CTA Button */}
            <div className="pt-1">
              <button
                type="button"
                onClick={handleCtaClick}
                className="w-full sm:w-auto px-8 sm:px-10 py-3.5 sm:py-4 rounded-xl bg-gradient-to-r from-[#91BD32] to-[#74a11b] hover:from-[#9ecf38] hover:to-[#82b321] text-[#20223E] font-black text-base sm:text-lg tracking-wide shadow-lg shadow-[#91BD32]/25 transition-all transform hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-2.5 group cursor-pointer"
              >
                {currentSlide.ctaAction === 'complaints' ? (
                  <Megaphone className="w-5 h-5 flex-shrink-0" />
                ) : (
                  <Users className="w-5 h-5 flex-shrink-0" />
                )}
                <span>{currentSlide.ctaText}</span>
                <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1 flex-shrink-0" />
              </button>
            </div>

            {/* Bottom Highlights (Slide 1) */}
            {currentSlide.highlights && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3 border-t border-white/15 max-w-2xl">
                {currentSlide.highlights.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-xs font-bold text-white/95 font-tamil">
                    {item.icon === 'clock' && <Clock className="w-4 h-4 text-[#91BD32] flex-shrink-0" />}
                    {item.icon === 'check' && <CheckCircle2 className="w-4 h-4 text-[#2878B9] flex-shrink-0" />}
                    {item.icon === 'shield' && <Shield className="w-4 h-4 text-[#E98A32] flex-shrink-0" />}
                    <span>{item.text}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Poster Illustration (Custom Uploaded or Default SVG) */}
          <div className="lg:col-span-5 flex items-center justify-center">
            {currentSlide.customImage ? (
              <div className="w-full max-w-[520px] h-[220px] sm:h-[300px] lg:h-[360px] rounded-2xl overflow-hidden shadow-2xl border-2 border-[#91BD32]/40 bg-[#20223E]/60">
                <img
                  src={currentSlide.customImage}
                  alt={`Slide ${currentSlide.id} illustration`}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="w-full max-w-[520px] h-[220px] sm:h-[300px] lg:h-[360px] flex items-center justify-center">
                {renderDefaultVisual(currentSlide.id)}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Previous / Next Arrows */}
      <button
        type="button"
        onClick={goToPrev}
        aria-label="Previous slide"
        className="hidden sm:flex items-center justify-center absolute left-3 lg:left-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#20223E]/70 hover:bg-[#91BD32] text-white hover:text-[#20223E] border border-white/20 transition-colors cursor-pointer"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
      <button
        type="button"
        onClick={goToNext}
        aria-label="Next slide"
        className="hidden sm:flex items-center justify-center absolute right-3 lg:right-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#20223E]/70 hover:bg-[#91BD32] text-white hover:text-[#20223E] border border-white/20 transition-colors cursor-pointer"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      {/* Three Pagination Indicators */}
      <div className="absolute bottom-5 sm:bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5">
        {slides.map((s, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              aria-current={isActive ? 'true' : 'false'}
              className={`h-2.5 rounded-full transition-all cursor-pointer ${
                isActive ? 'w-8 bg-[#91BD32]' : 'w-2.5 bg-white/40 hover:bg-white/70'
              }`}
            />
          );
        })}
      </div>

      {/* Layered Flowing Green, Orange & Blue Wave Decorations */}
      <div className="pointer-events-none absolute bottom-0 inset-x-0 z-10 overflow-hidden leading-none">
        <svg viewBox="0 0 1440 90" className="w-full h-12 sm:h-16" preserveAspectRatio="none">
          <path
            d="M0,45 C240,85 480,10 720,45 C960,80 1200,20 1440,50 L1440,90 L0,90 Z"
            fill="#2878B9"
            fillOpacity="0.45"
          />
          <path
            d="M0,60 C300,20 600,85 920,45 C1150,18 1310,60 1440,42 L1440,90 L0,90 Z"
            fill="#E98A32"
            fillOpacity="0.55"
          />
          <path
            d="M0,72 C360,40 720,90 1080,55 C1260,38 1360,65 1440,60 L1440,90 L0,90 Z"
            fill="#91BD32"
            fillOpacity="0.85"
          />
        </svg>
      </div>
    </section>
  );
};
