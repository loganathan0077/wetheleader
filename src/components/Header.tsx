import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { 
  Globe, 
  UserPlus, 
  Menu, 
  X, 
  User, 
  Info, 
  MapPin,
  Megaphone,
  ChevronRight,
  Phone,
  FileText,
  MessageCircle,
  CreditCard,
  Calendar
} from 'lucide-react';
import { settingsService, WebsiteSettings, buildWhatsAppUrl, SETTINGS_UPDATED_EVENT } from '../services/settingsService';
import { SocialIcons } from './SocialIcons';

interface HeaderProps {
  currentView: string;
  onNavigate: (view: string) => void;
  isAdminLoggedIn?: boolean;
}

export const Header: React.FC<HeaderProps> = ({ currentView, onNavigate }) => {
  const { language, toggleLanguage, setLanguage, t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const [settings, setSettings] = useState<WebsiteSettings>(() => settingsService.getSettings());

  // Subscribe to live Admin Settings updates
  useEffect(() => {
    // 1. Initial load
    settingsService.loadSettings().then((s: WebsiteSettings) => setSettings(s)).catch(() => {});

    // 2. Custom event listener (within same tab)
    const handleSettingsUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<WebsiteSettings>;
      if (customEvent.detail) {
        setSettings(customEvent.detail);
      } else {
        setSettings(settingsService.getSettings());
      }
    };
    window.addEventListener(SETTINGS_UPDATED_EVENT, handleSettingsUpdate);

    // 3. Storage event listener (across browser tabs)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'wtl_website_settings' && e.newValue) {
        try {
          setSettings(JSON.parse(e.newValue));
        } catch {
          setSettings(settingsService.getSettings());
        }
      }
    };
    window.addEventListener('storage', handleStorageChange);

    // 4. Window focus refetch
    const handleFocus = () => {
      settingsService.loadSettings().then((s: WebsiteSettings) => setSettings(s)).catch(() => {});
    };
    window.addEventListener('focus', handleFocus);

    // 5. Supabase Realtime channel subscription
    const unsubscribe = settingsService.subscribeToSettings((updated) => {
      setSettings(updated);
    });

    return () => {
      window.removeEventListener(SETTINGS_UPDATED_EVENT, handleSettingsUpdate);
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('focus', handleFocus);
      unsubscribe();
    };
  }, []);

  // Keyboard Escape listener and body scroll lock
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && menuOpen) {
        setMenuOpen(false);
      }
    };

    if (menuOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  // Smooth scroll to homepage sections
  const scrollToSection = (sectionId: string) => {
    if (currentView === 'home') {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      onNavigate('home');
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 150);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#20213E] text-white shadow-md border-b-2 border-[#91BD32] max-w-full">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-20">
            
            {/* Logo & Brand Info */}
            <button 
              onClick={() => onNavigate('home')}
              className="flex items-center gap-2.5 sm:gap-3 text-left focus:outline-none group flex-shrink-0 cursor-pointer"
            >
              <img 
                src="/logo1.png" 
                alt="WE THE LEADERS Logo" 
                className="h-9 sm:h-11 w-auto object-contain transition-transform group-hover:scale-105"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (!target.src.includes('logo.svg')) {
                    target.src = '/logo.svg';
                  }
                }}
              />
              <div>
                <div className="font-extrabold text-sm sm:text-lg tracking-tight text-white leading-tight">
                  WE THE LEADERS
                </div>
                <div className="text-[10px] sm:text-xs font-bold text-[#FF8500] tracking-wider uppercase">
                  LEAD THE CHANGE
                </div>
                <div className="text-[10px] text-white/90 font-medium tracking-wide">
                  கிணத்துக்கடவு | கோயம்புத்தூர்
                </div>
              </div>
            </button>

            {/* Right: Desktop Navigation, Language Switcher & Hamburger Menu */}
            <div className="flex items-center gap-2 sm:gap-3">
              {/* Quick Navigation (Desktop Only - Register CTA kept in main header) */}
              <nav className="hidden md:flex items-center gap-2.5">
                <button
                  onClick={() => onNavigate('register')}
                  className={`px-3.5 py-2 rounded-lg text-sm font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap shadow-sm cursor-pointer bg-[#91BD32] hover:bg-[#80a82b] text-[#20223E] ${
                    currentView === 'register' ? 'ring-2 ring-white/50' : ''
                  }`}
                >
                  <UserPlus className="w-4 h-4 text-white flex-shrink-0" />
                  <span>{language === 'ta' ? 'உறுப்பினராக இணைய' : 'Join as a Member'}</span>
                </button>
              </nav>

              {/* Language Switcher Pill (Desktop Only - Hidden on Mobile) */}
              <button
                onClick={toggleLanguage}
                className="hidden md:flex items-center gap-1.5 px-3 py-2 rounded-lg bg-transparent hover:bg-[#91BD32]/15 border border-[#91BD32] text-sm font-bold text-white transition-all shadow-sm flex-shrink-0 cursor-pointer"
                title="Switch Language / மொழியை மாற்றவும்"
              >
                <Globe className="w-4 h-4 text-[#91BD32]" />
                <span>{language === 'en' ? 'தமிழ்' : 'English'}</span>
              </button>

              {/* Three-Line Hamburger Icon Button (☰) - Always visible, right-aligned on mobile */}
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="p-2 rounded-lg bg-transparent hover:bg-[#91BD32]/15 border border-[#91BD32] text-white transition-all shadow-sm flex items-center justify-center cursor-pointer group"
                aria-label="Toggle Navigation Menu"
                title="Menu / பட்டியல்"
              >
                <Menu className="w-5 h-5 text-white group-hover:scale-110 transition-transform" />
              </button>
            </div>

          </div>
        </div>

        {/* Secondary Slim Navigation Strip (Desktop) */}
        <nav
          aria-label="Secondary Navigation"
          className="hidden md:block bg-[#f4f8ec] border-t border-white/10 border-b border-[#91BD32]/30 text-[#20223E]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-center gap-1 py-1.5 text-sm font-bold">
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  currentView === 'about'
                    ? 'bg-[#91BD32] text-[#20223E] shadow-xs'
                    : 'text-[#20223E] hover:bg-[#91BD32]/20'
                }`}
              >
                <Info className="w-4 h-4 flex-shrink-0" />
                <span>{language === 'ta' ? 'எங்களைப் பற்றி' : 'About Us'}</span>
              </button>

              <span className="text-slate-300 select-none">|</span>

              <button
                type="button"
                onClick={() => onNavigate('nirvagigal')}
                className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  currentView === 'nirvagigal'
                    ? 'bg-[#91BD32] text-[#20223E] shadow-xs'
                    : 'text-[#20223E] hover:bg-[#91BD32]/20'
                }`}
              >
                <User className="w-4 h-4 flex-shrink-0" />
                <span>{language === 'ta' ? 'நிர்வாகிகள்' : 'Leaders'}</span>
              </button>

              <span className="text-slate-300 select-none">|</span>

              <button
                type="button"
                onClick={() => onNavigate('complaints')}
                className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  currentView === 'complaints' || currentView === 'complaints/track'
                    ? 'bg-[#91BD32] text-[#20223E] shadow-xs'
                    : 'text-[#20223E] hover:bg-[#91BD32]/20'
                }`}
              >
                <Megaphone className="w-4 h-4 flex-shrink-0" />
                <span>{language === 'ta' ? 'மக்கள் குறைகள்' : 'Public Grievances'}</span>
              </button>

              <span className="text-slate-300 select-none">|</span>

              <button
                type="button"
                onClick={() => onNavigate('about-kinathukadavu')}
                className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  currentView === 'about-kinathukadavu'
                    ? 'bg-[#91BD32] text-[#20223E] shadow-xs'
                    : 'text-[#20223E] hover:bg-[#91BD32]/20'
                }`}
              >
                <MapPin className="w-4 h-4 flex-shrink-0" />
                <span>{language === 'ta' ? 'நமது கிணத்துக்கடவு' : 'About Kinathukadavu'}</span>
              </button>

              <span className="text-slate-300 select-none">|</span>

              <button
                type="button"
                onClick={() => onNavigate('events')}
                className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  currentView === 'events'
                    ? 'bg-[#91BD32] text-[#20223E] shadow-xs'
                    : 'text-[#20223E] hover:bg-[#91BD32]/20'
                }`}
              >
                <Calendar className="w-4 h-4 flex-shrink-0" />
                <span>{language === 'ta' ? 'நிகழ்வுகள்' : 'Events'}</span>
              </button>
            </div>
          </div>
        </nav>
      </header>

      {/* Slide-out Backdrop Overlay */}
      {menuOpen && (
        <div
          className="fixed inset-0 bg-[#20223E]/60 backdrop-blur-xs z-50 transition-opacity animate-fadeIn"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Slide-out Navigation Drawer */}
      <div
        className={`fixed inset-y-0 right-0 z-50 w-[92vw] sm:w-[440px] max-w-full bg-white text-slate-900 shadow-2xl transform transition-transform duration-300 ease-in-out flex flex-col ${
          menuOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation Menu"
      >
        {/* Drawer Top: Brand Identity & Close Button */}
        <div className="px-5 pt-5 pb-4 bg-white flex items-start justify-between gap-3 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm flex-shrink-0">
              <img
                src="/logo1.png"
                alt="WE THE LEADERS Logo"
                className="h-10 w-auto object-contain"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (!target.src.includes('we-the-leader-logo.jpg')) {
                    target.src = '/we-the-leader-logo.jpg';
                  }
                }}
              />
            </div>
            <div>
              <div className="font-extrabold text-base text-[#20223E] leading-tight">
                WE THE LEADERS
              </div>
              <div className="text-[11px] font-bold text-[#7aa327] uppercase tracking-wider">
                LEAD THE CHANGE
              </div>
              <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                கிணத்துக்கடவு | கோயம்புத்தூர்
              </div>
            </div>
          </div>

          <button
            onClick={() => setMenuOpen(false)}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Subtle Green Decorative Divider */}
        <div className="mx-5 h-1 rounded-full bg-gradient-to-r from-[#91BD32] via-emerald-500 to-[#91BD32]/20 flex-shrink-0" />

        {/* Drawer Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-3.5">
          {/* Card 1: Member Registration */}
          <button
            type="button"
            onClick={() => {
              onNavigate('register');
              setMenuOpen(false);
            }}
            className={`w-full p-3.5 rounded-2xl bg-emerald-50/90 hover:bg-emerald-100/90 border transition-all flex items-center justify-between gap-3 text-left cursor-pointer ${
              currentView === 'register' ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-emerald-200/80'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-emerald-700 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                <UserPlus className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-slate-900 text-base leading-snug">உறுப்பினர் பதிவு</div>
                <div className="text-xs font-medium text-emerald-800/80">Member Registration</div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-emerald-700 flex-shrink-0" />
          </button>

          {/* Card 2: Public Grievances */}
          <button
            type="button"
            onClick={() => {
              onNavigate('complaints');
              setMenuOpen(false);
            }}
            className={`w-full p-3.5 rounded-2xl bg-orange-50/90 hover:bg-orange-100/90 border transition-all flex items-center justify-between gap-3 text-left cursor-pointer ${
              currentView === 'complaints' || currentView === 'complaints/track'
                ? 'border-orange-500 ring-2 ring-orange-500/20'
                : 'border-orange-200/80'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-orange-500 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                <Megaphone className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-slate-900 text-base leading-snug">மக்கள் குறைகள்</div>
                <div className="text-xs font-medium text-orange-800/80">Public Grievances</div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-orange-600 flex-shrink-0" />
          </button>

          {/* Card 3: About Us */}
          <button
            type="button"
            onClick={() => {
              onNavigate('about');
              setMenuOpen(false);
            }}
            className={`w-full p-3.5 rounded-2xl bg-sky-50/90 hover:bg-sky-100/90 border transition-all flex items-center justify-between gap-3 text-left cursor-pointer ${
              currentView === 'about' ? 'border-sky-500 ring-2 ring-sky-500/20' : 'border-sky-200/80'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-sky-600 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                <Info className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-slate-900 text-base leading-snug">அமைப்பைப் பற்றி</div>
                <div className="text-xs font-medium text-sky-800/80">About Us</div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-sky-600 flex-shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              onNavigate('nirvagigal');
              setMenuOpen(false);
            }}
            className={`w-full p-3.5 rounded-2xl bg-emerald-50/90 hover:bg-emerald-100/90 border transition-all flex items-center justify-between gap-3 text-left cursor-pointer ${
              currentView === 'nirvagigal' ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-emerald-200/80'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                <User className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-slate-900 text-base leading-snug">நிர்வாகிகள்</div>
                <div className="text-xs font-medium text-emerald-800/80">Leaders</div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              onNavigate('events');
              setMenuOpen(false);
            }}
            className={`w-full p-3.5 rounded-2xl bg-amber-50/90 hover:bg-amber-100/90 border transition-all flex items-center justify-between gap-3 text-left cursor-pointer ${
              currentView === 'events' ? 'border-amber-500 ring-2 ring-amber-500/20' : 'border-amber-200/80'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-amber-600 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-slate-900 text-base leading-snug">நிகழ்வுகள்</div>
                <div className="text-xs font-medium text-amber-800/80">Events</div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-amber-600 flex-shrink-0" />
          </button>

          {/* Member Services: Download Member ID Card */}
          <button
            type="button"
            onClick={() => {
              onNavigate('download-id');
              setMenuOpen(false);
            }}
            className={`relative overflow-hidden w-full p-3.5 rounded-2xl bg-sky-50/90 hover:bg-sky-100/90 border transition-all flex items-center justify-between gap-3 text-left cursor-pointer ${
              currentView === 'download-id'
                ? 'border-sky-500 ring-2 ring-sky-500/20'
                : 'border-sky-200/80'
            }`}
          >
            <div className="flex items-center gap-3.5 relative z-10">
              <div className="w-11 h-11 rounded-xl bg-[#2878B9] text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[10px] font-bold text-[#2878B9] uppercase tracking-wider">
                  {language === 'ta' ? 'உறுப்பினர் சேவை' : 'Member Services'}
                </div>
                <div className="text-sm font-black text-[#20223E] font-tamil">
                  {language === 'ta' ? 'அடையாள அட்டை பதிவிறக்கம்' : 'Download Member ID Card'}
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
          </button>

          {/* Card 4b: Nirvagigal / Leadership Team */}
          <button
            type="button"
            onClick={() => {
              onNavigate('nirvagigal');
              setMenuOpen(false);
            }}
            className={`relative overflow-hidden w-full p-3.5 rounded-2xl bg-emerald-50/90 hover:bg-emerald-100/90 border transition-all flex items-center justify-between gap-3 text-left cursor-pointer ${
              currentView === 'nirvagigal'
                ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                : 'border-emerald-200/80'
            }`}
          >
            <div className="flex items-center gap-3.5 relative z-10">
              <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                <User className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-black text-[#20223E] font-tamil">
                  {language === 'ta' ? 'நிர்வாகிகள்' : 'Leadership Team'}
                </div>
                <div className="text-[11px] font-medium text-slate-600">
                  {language === 'ta' ? 'WE THE LEADERS தலைமைக் குழு' : 'WE THE LEADERS Office Bearers'}
                </div>
              </div>
            </div>
          </button>

          {/* Card 4: About Kinathukadavu */}
          <button
            type="button"
            onClick={() => {
              onNavigate('about-kinathukadavu');
              setMenuOpen(false);
            }}
            className={`relative overflow-hidden w-full p-3.5 rounded-2xl bg-purple-50/90 hover:bg-purple-100/90 border transition-all flex items-center justify-between gap-3 text-left cursor-pointer ${
              currentView === 'about-kinathukadavu'
                ? 'border-purple-500 ring-2 ring-purple-500/20'
                : 'border-purple-200/80'
            }`}
          >
            <div className="flex items-center gap-3.5 relative z-10">
              <div className="w-11 h-11 rounded-xl bg-purple-600 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-slate-900 text-base leading-snug">நமது கிணத்துக்கடவு</div>
                <div className="text-xs font-medium text-purple-800/80">About Kinathukadavu</div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-purple-600 flex-shrink-0 relative z-10" />
          </button>

          {/* Horizontal Divider */}
          <div className="border-t border-slate-200 my-2 pt-3">
            {/* Contact Section Heading */}
            <div className="flex items-center gap-2 mb-3">
              <Phone className="w-4 h-4 text-emerald-700" />
              <h3 className="text-sm font-extrabold text-slate-800">தொடர்புக்கு</h3>
            </div>

            {/* Administrator Card */}
            <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/70 flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-emerald-700 text-white flex items-center justify-center flex-shrink-0">
                <User className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-slate-900 text-sm">கிணத்துக்கடவு நிர்வாகி</div>
                <div className="text-xs text-slate-600 font-medium">Kinathukadavu Admin</div>
              </div>
            </div>

            {/* WhatsApp & Phone Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <a
                href={buildWhatsAppUrl(settings.country_code, settings.whatsapp_number, settings.whatsapp_message)}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <MessageCircle className="w-4 h-4 flex-shrink-0" />
                <span>வாட்ஸ்அப் உதவி – Chat</span>
              </a>
              <a
                href={`tel:+${(settings.country_code || '91').replace(/\D/g, '')}${(settings.whatsapp_number || '').replace(/\D/g, '')}`}
                className="py-2.5 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <Phone className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                <span>+{settings.country_code || '91'} {settings.whatsapp_number}</span>
              </a>
            </div>
          </div>

          {/* LAST MENU ITEM: Information Section (Dark Navy Card) */}
          <button
            type="button"
            onClick={() => {
              onNavigate('privacy');
              setMenuOpen(false);
            }}
            className="w-full p-3.5 rounded-2xl bg-[#20223E] hover:bg-[#2a2d52] text-white transition-all flex items-center justify-between gap-3 text-left shadow-sm cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-white/15 text-white flex items-center justify-center flex-shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-base leading-snug">தகவல்கள்</div>
                <div className="text-xs font-medium text-slate-300">Information</div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-300 flex-shrink-0" />
          </button>
        </div>

        {/* Bottom Decorative Landscape Illustration */}
        <div className="pointer-events-none select-none flex-shrink-0 overflow-hidden">
          <svg
            viewBox="0 0 440 72"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-16 block"
            preserveAspectRatio="none"
          >
            <path d="M0 48 Q110 22 220 44 T440 36 L440 72 L0 72 Z" fill="#E8F5E9" />
            <path d="M0 56 Q140 36 280 54 T440 48 L440 72 L0 72 Z" fill="#C8E6C9" />
            <path d="M0 62 Q120 50 240 60 T440 58 L440 72 L0 72 Z" fill="#81C784" opacity="0.55" />
            <path d="M350 56 L356 40 L362 56 Z" fill="#66BB6A" opacity="0.5" />
            <path d="M55 58 Q58 42 62 34" stroke="#4CAF50" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
            <path d="M62 34 Q52 30 46 36 M62 34 Q70 28 76 34 M62 34 Q58 24 64 22" stroke="#4CAF50" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
            <path d="M90 60 Q92 46 95 40" stroke="#4CAF50" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
            <path d="M95 40 Q87 36 82 41 M95 40 Q102 36 106 41" stroke="#4CAF50" strokeWidth="1.8" strokeLinecap="round" opacity="0.55" />
          </svg>
        </div>
      </div>
    </>
  );
};


