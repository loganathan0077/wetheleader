import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Shield,
  Sparkles,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Megaphone,
  UserPlus,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface HeroCarouselProps {
  onRegisterClick: () => void;
  onComplaintsClick?: () => void;
  slideImages?: [string | undefined, string | undefined, string | undefined];
}

const SLIDE_COUNT = 3;
const AUTO_INTERVAL_MS = 3000;

export const HeroCarousel: React.FC<HeroCarouselProps> = ({
  onRegisterClick,
  onComplaintsClick,
  slideImages,
}) => {
  const { t } = useLanguage();

  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const goToNext = useCallback(() => {
    setActiveSlide((prev) => (prev + 1) % SLIDE_COUNT);
  }, []);

  const goToPrev = useCallback(() => {
    setActiveSlide((prev) => (prev - 1 + SLIDE_COUNT) % SLIDE_COUNT);
  }, []);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(goToNext, AUTO_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isPaused, goToNext]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const diff = touchStartX.current - endX;
    touchStartX.current = null;
    if (Math.abs(diff) > 40) {
      if (diff > 0) goToNext();
      else goToPrev();
    }
  };

  const handleComplaintsNavigate = () => {
    if (onComplaintsClick) {
      onComplaintsClick();
    } else if (typeof window !== 'undefined') {
      window.location.href = '/complaints';
    }
  };

  return (
    <section
      id="about"
      aria-label="WE THE LEADERS Hero Carousel"
      className="relative bg-white border-b border-slate-200 overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top-right soft decorative wave */}
      <svg
        viewBox="0 0 600 220"
        className="pointer-events-none absolute top-0 right-0 w-[340px] sm:w-[480px] lg:w-[600px] h-auto opacity-60"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M120 0C220 75 340 40 440 105C510 150 560 120 600 140V0H120Z"
          fill="#91BD32"
          fillOpacity="0.08"
        />
        <path
          d="M210 0C300 60 410 25 505 85C550 112 580 102 600 115V0H210Z"
          fill="#2878B9"
          fillOpacity="0.06"
        />
      </svg>

      {/* Bottom soft flowing decorative wave */}
      <svg
        viewBox="0 0 1440 110"
        className="pointer-events-none absolute bottom-0 inset-x-0 w-full h-14 sm:h-20"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M0 65C240 20 480 95 720 60C960 25 1200 85 1440 45V110H0V65Z"
          fill="#91BD32"
          fillOpacity="0.08"
        />
        <path
          d="M0 80C300 45 600 105 920 72C1160 48 1320 90 1440 68V110H0V80Z"
          fill="#20223E"
          fillOpacity="0.04"
        />
      </svg>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-8 sm:py-12 lg:py-14 relative z-10">
        {/* Consistent height container */}
        <div className="relative min-h-[560px] sm:min-h-[510px] lg:min-h-[450px] flex items-start lg:items-center">
          {/* SLIDE 1: Organization Introduction */}
          <div
            aria-hidden={activeSlide !== 0}
            className={`w-full ${
              prefersReducedMotion ? '' : 'transition-opacity duration-500 ease-in-out'
            } ${
              activeSlide === 0
                ? 'opacity-100 relative z-10'
                : 'opacity-0 pointer-events-none absolute inset-0 z-0'
            }`}
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-7 flex flex-col justify-center space-y-4 sm:space-y-5 text-left">
                <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                  <div className="bg-white p-1.5 sm:p-2 rounded-xl border border-slate-200 shadow-xs inline-block">
                    <img
                      src="/logo.svg"
                      alt="WE THE LEADERS"
                      className="h-8 sm:h-11 w-auto object-contain max-w-[120px] sm:max-w-[160px]"
                      onError={(e) => {
                        const target = e.currentTarget;
                        if (!target.src.includes('we-the-leader-logo.jpg')) {
                          target.src = '/we-the-leader-logo.jpg';
                        }
                      }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-full bg-[#91BD32] text-[#20223E] text-[11px] sm:text-xs font-black tracking-wider uppercase shadow-xs">
                      <Sparkles className="w-3 h-3 flex-shrink-0" />
                      <span>{t('tagline')}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-full bg-[#20223E] text-white text-[11px] sm:text-xs font-extrabold tracking-wider uppercase shadow-xs">
                      <MapPin className="w-3 h-3 text-[#E98A32] flex-shrink-0" />
                      <span>KINATHUKADAVU | COIMBATORE</span>
                    </span>
                  </div>
                </div>

                <div>
                  <span className="text-xs sm:text-sm font-black text-[#91BD32] tracking-wider uppercase block mb-1 font-tamil">
                    வீ த லீடர்ஸ் – கிணத்துக்கடவு
                  </span>
                  <h1 className="hero-title font-black text-[#20223E] font-tamil tracking-tight text-left">
                    நம் மண், நம் மக்கள், நம் பொறுப்பு!
                  </h1>
                  <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-orange-50 border border-[#E98A32]/40 text-[#E98A32] font-black text-xs sm:text-sm font-sans">
                    <span className="w-2 h-2 rounded-full bg-[#E98A32]" />
                    <span>"Be the Beginning of Change" &bull; Kinathukadavu, Coimbatore</span>
                  </div>
                </div>

                <p className="hero-description text-slate-600 font-medium font-tamil">
                  WE THE LEADERS (வீ த லீடர்ஸ்) அமைப்பிற்கு உங்களை அன்புடன் வரவேற்கிறோம்.
                  கிணத்துக்கடவு, பொள்ளாச்சி மற்றும் கோயம்புத்தூர் சுற்றுவட்டாரப் பகுதிகளில் உள்ள
                  கிராமங்கள் மற்றும் வார்டுகளை இணைக்கும் ஒரு வலிமையான, இளைஞர் தலைமையிலான சமூக
                  சேவை மக்கள் இயக்கம்.
                </p>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={onRegisterClick}
                    className="w-full sm:w-auto px-8 sm:px-10 py-4 rounded-xl bg-[#91BD32] hover:bg-[#80a82b] text-[#20223E] font-black text-base sm:text-lg tracking-wide shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2.5 group cursor-pointer font-tamil"
                  >
                    <span>இன்றே இணைந்திடுங்கள்!</span>
                    <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1 flex-shrink-0" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3 border-t border-slate-100 max-w-xl">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                    <Clock className="w-4 h-4 text-[#91BD32] flex-shrink-0" />
                    <span>{t('fastRegistration')}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-[#2878B9] flex-shrink-0" />
                    <span>{t('instantId')}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                    <Shield className="w-4 h-4 text-[#E98A32] flex-shrink-0" />
                    <span>{t('noPaperwork')}</span>
                  </div>
                </div>
              </div>

              {/* Slide 1 Right Visual: Admin Image or Kinathukadavu Landscape SVG */}
              <div className="lg:col-span-5 flex justify-center">
                <div className="w-full max-w-md rounded-3xl bg-slate-50/80 border border-slate-200/80 p-5 sm:p-7 flex flex-col items-center justify-center shadow-sm">
                  {slideImages?.[0] ? (
                    <img
                      src={slideImages[0]}
                      alt="WE THE LEADERS - Kinathukadavu"
                      className="w-full h-56 sm:h-64 object-contain rounded-2xl"
                    />
                  ) : (
                    <>
                      <svg
                        viewBox="0 0 320 220"
                        className="w-full h-48 sm:h-56"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        aria-hidden="true"
                      >
                        {/* Sun */}
                        <circle cx="255" cy="48" r="20" fill="#E98A32" fillOpacity="0.2" stroke="#E98A32" strokeWidth="2.5" />
                        {/* Hills */}
                        <path d="M12 165C55 110 105 110 148 165" stroke="#2878B9" strokeWidth="2.5" fill="#2878B9" fillOpacity="0.06" />
                        <path d="M95 165C148 92 215 92 278 165" stroke="#91BD32" strokeWidth="2.5" fill="#91BD32" fillOpacity="0.1" />
                        {/* Wind Turbines */}
                        <line x1="65" y1="88" x2="65" y2="145" stroke="#20223E" strokeWidth="2.5" strokeLinecap="round" />
                        <path d="M65 88L53 74M65 88L79 78M65 88L65 104" stroke="#20223E" strokeWidth="2.2" strokeLinecap="round" />
                        <line x1="255" y1="95" x2="255" y2="152" stroke="#20223E" strokeWidth="2.5" strokeLinecap="round" />
                        <path d="M255 95L243 82M255 95L269 86M255 95L255 111" stroke="#20223E" strokeWidth="2.2" strokeLinecap="round" />
                        {/* Temple Tower (Gopuram) */}
                        <path d="M148 165V130H172V165" stroke="#20223E" strokeWidth="2.5" fill="#FFFFFF" />
                        <path d="M145 130L152 108H168L175 130H145Z" stroke="#E98A32" strokeWidth="2.5" fill="#E98A32" fillOpacity="0.15" />
                        <path d="M153 108L160 92L167 108" stroke="#20223E" strokeWidth="2.5" strokeLinejoin="round" />
                        {/* Palm Trees */}
                        <path d="M108 165C108 145 112 132 115 124" stroke="#20223E" strokeWidth="2.5" strokeLinecap="round" />
                        <path d="M115 124C104 118 96 122 93 128M115 124C112 113 120 110 126 114M115 124C125 120 132 125 133 131" stroke="#91BD32" strokeWidth="2.5" strokeLinecap="round" />
                        <path d="M208 165C208 148 205 136 202 128" stroke="#20223E" strokeWidth="2.5" strokeLinecap="round" />
                        <path d="M202 128C192 122 185 126 182 131M202 128C202 117 210 114 216 119M202 128C213 125 219 130 220 136" stroke="#91BD32" strokeWidth="2.5" strokeLinecap="round" />
                        {/* Ground Line */}
                        <line x1="12" y1="165" x2="308" y2="165" stroke="#20223E" strokeWidth="2.5" strokeLinecap="round" />
                      </svg>
                      <p className="mt-2 text-xs font-extrabold tracking-wider uppercase text-[#20223E]">
                        KINATHUKADAVU &bull; VILLAGE &amp; YOUTH
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* SLIDE 2: Public Complaints */}
          <div
            aria-hidden={activeSlide !== 1}
            className={`w-full ${
              prefersReducedMotion ? '' : 'transition-opacity duration-500 ease-in-out'
            } ${
              activeSlide === 1
                ? 'opacity-100 relative z-10'
                : 'opacity-0 pointer-events-none absolute inset-0 z-0'
            }`}
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-7 flex flex-col justify-center space-y-5 text-left">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-50 border border-[#E98A32]/40 text-[#E98A32] text-xs font-black tracking-wider uppercase w-fit">
                  <Megaphone className="w-3.5 h-3.5" />
                  <span>மக்கள் குறைகள் &bull; PUBLIC GRIEVANCES</span>
                </div>

                <h2 className="hero-title font-black text-[#20223E] font-tamil tracking-tight">
                  உங்கள் குறைகள் – எங்கள் கவனம்!
                </h2>

                <p className="hero-description text-slate-600 font-medium font-tamil max-w-2xl">
                  கிணத்துக்கடவு பகுதி மக்களின் குறைகள் மற்றும் பொதுப் பிரச்சினைகளை எங்களிடம்
                  தெரிவியுங்கள். உங்கள் குரலுக்கு முக்கியத்துவம் அளிப்போம்.
                </p>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={handleComplaintsNavigate}
                    className="w-full sm:w-auto px-8 sm:px-10 py-4 rounded-xl bg-[#91BD32] hover:bg-[#80a82b] text-[#20223E] font-black text-base sm:text-lg tracking-wide shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2.5 group cursor-pointer font-tamil"
                  >
                    <span>குறையைப் பதிவு செய்ய</span>
                    <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1 flex-shrink-0" />
                  </button>
                </div>
              </div>

              {/* Slide 2 Right Visual: Admin Image or Checklist + Megaphone SVG */}
              <div className="lg:col-span-5 flex justify-center">
                <div className="w-full max-w-md rounded-3xl bg-slate-50/80 border border-slate-200/80 p-5 sm:p-7 flex flex-col items-center justify-center shadow-sm">
                  {slideImages?.[1] ? (
                    <img
                      src={slideImages[1]}
                      alt="உங்கள் குறைகள் – எங்கள் கவனம்!"
                      className="w-full h-56 sm:h-64 object-contain rounded-2xl"
                    />
                  ) : (
                    <>
                      <svg
                        viewBox="0 0 300 220"
                        className="w-full h-48 sm:h-56"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        aria-hidden="true"
                      >
                        {/* Clipboard */}
                        <rect x="64" y="34" width="136" height="152" rx="16" fill="#FFFFFF" stroke="#20223E" strokeWidth="3" />
                        <rect x="102" y="22" width="60" height="22" rx="8" fill="#20223E" />
                        {/* Checkmarks */}
                        <path d="M84 78L92 86L106 72" stroke="#91BD32" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                        <line x1="118" y1="79" x2="178" y2="79" stroke="#CBD5E1" strokeWidth="5" strokeLinecap="round" />
                        <path d="M84 114L92 122L106 108" stroke="#91BD32" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                        <line x1="118" y1="115" x2="170" y2="115" stroke="#CBD5E1" strokeWidth="5" strokeLinecap="round" />
                        <circle cx="94" cy="150" r="7" stroke="#E98A32" strokeWidth="3" />
                        <line x1="118" y1="150" x2="174" y2="150" stroke="#CBD5E1" strokeWidth="5" strokeLinecap="round" />
                        {/* Megaphone Accent */}
                        <circle cx="222" cy="136" r="34" fill="#FFF7ED" stroke="#E98A32" strokeWidth="2.5" />
                        <path d="M206 136L230 122V150L206 136Z" fill="#E98A32" />
                        <rect x="200" y="132" width="8" height="10" rx="2" fill="#20223E" />
                      </svg>
                      <p className="mt-2 text-xs font-extrabold tracking-wider uppercase text-[#20223E]">
                        FAST TRACK &bull; PUBLIC SUPPORT
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* SLIDE 3: New Membership */}
          <div
            aria-hidden={activeSlide !== 2}
            className={`w-full ${
              prefersReducedMotion ? '' : 'transition-opacity duration-500 ease-in-out'
            } ${
              activeSlide === 2
                ? 'opacity-100 relative z-10'
                : 'opacity-0 pointer-events-none absolute inset-0 z-0'
            }`}
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-7 flex flex-col justify-center space-y-5 text-left">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-[#2878B9]/30 text-[#2878B9] text-xs font-black tracking-wider uppercase w-fit">
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>புதிய உறுப்பினர் சேர்க்கை &bull; MEMBERSHIP</span>
                </div>

                <h2 className="hero-title font-black text-[#20223E] font-tamil tracking-tight">
                  மாற்றத்தின் பயணத்தில் இணையுங்கள்!
                </h2>

                <p className="hero-description text-slate-600 font-medium font-tamil max-w-2xl">
                  நமது மண், மக்கள் மற்றும் சமூகத்தின் வளர்ச்சிக்காக ஒன்றிணைந்து செயல்படுவோம். WE
                  THE LEADERS அமைப்பில் புதிய உறுப்பினராக இணையுங்கள்.
                </p>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={onRegisterClick}
                    className="w-full sm:w-auto px-8 sm:px-10 py-4 rounded-xl bg-[#91BD32] hover:bg-[#80a82b] text-[#20223E] font-black text-base sm:text-lg tracking-wide shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2.5 group cursor-pointer font-tamil"
                  >
                    <span>உறுப்பினராக இணைய</span>
                    <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1 flex-shrink-0" />
                  </button>
                </div>
              </div>

              {/* Slide 3 Right Visual: Admin Image or Unity/Handshake SVG */}
              <div className="lg:col-span-5 flex justify-center">
                <div className="w-full max-w-md rounded-3xl bg-slate-50/80 border border-slate-200/80 p-5 sm:p-7 flex flex-col items-center justify-center shadow-sm">
                  {slideImages?.[2] ? (
                    <img
                      src={slideImages[2]}
                      alt="மாற்றத்தின் பயணத்தில் இணையுங்கள்!"
                      className="w-full h-56 sm:h-64 object-contain rounded-2xl"
                    />
                  ) : (
                    <>
                      <svg
                        viewBox="0 0 300 220"
                        className="w-full h-48 sm:h-56"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        aria-hidden="true"
                      >
                        {/* Three Community Members */}
                        <circle cx="150" cy="64" r="20" stroke="#20223E" strokeWidth="3" fill="#FFFFFF" />
                        <path d="M114 134C114 112 130 98 150 98C170 98 186 112 186 134" stroke="#20223E" strokeWidth="3" fill="#20223E" fillOpacity="0.06" strokeLinecap="round" />
                        <circle cx="84" cy="82" r="15" stroke="#91BD32" strokeWidth="3" fill="#FFFFFF" />
                        <path d="M56 138C56 120 68 108 84 108C96 108 106 115 110 126" stroke="#91BD32" strokeWidth="3" strokeLinecap="round" />
                        <circle cx="216" cy="82" r="15" stroke="#91BD32" strokeWidth="3" fill="#FFFFFF" />
                        <path d="M244 138C244 120 232 108 216 108C204 108 194 115 190 126" stroke="#91BD32" strokeWidth="3" strokeLinecap="round" />
                        {/* Handshake / Unity Badge */}
                        <circle cx="150" cy="164" r="24" fill="#91BD32" fillOpacity="0.18" stroke="#91BD32" strokeWidth="2.5" />
                        <path d="M136 164L145 172L164 155" stroke="#20223E" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <p className="mt-2 text-xs font-extrabold tracking-wider uppercase text-[#20223E]">
                        UNITY &amp; TEAMWORK
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Previous / Next Arrow Controls */}
        <button
          type="button"
          onClick={goToPrev}
          aria-label="Previous slide"
          className="hidden sm:flex absolute left-2 lg:left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/90 hover:bg-white border border-slate-200 shadow-sm items-center justify-center text-[#20223E] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={goToNext}
          aria-label="Next slide"
          className="hidden sm:flex absolute right-2 lg:right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/90 hover:bg-white border border-slate-200 shadow-sm items-center justify-center text-[#20223E] transition-colors cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Pagination Dots */}
        <div className="mt-6 flex items-center justify-center gap-2.5">
          {[0, 1, 2].map((idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveSlide(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              aria-current={activeSlide === idx ? 'true' : undefined}
              className={`h-2.5 rounded-full transition-all cursor-pointer ${
                activeSlide === idx
                  ? 'w-8 bg-[#91BD32]'
                  : 'w-2.5 bg-slate-300 hover:bg-slate-400'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};
