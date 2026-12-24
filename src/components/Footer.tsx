import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { MapPin, ShieldCheck, Globe } from 'lucide-react';
import { getAdminPortalUrl } from '../utils/subdomain';
import { settingsService, WebsiteSettings, SETTINGS_UPDATED_EVENT } from '../services/settingsService';
import { SocialIcons } from './SocialIcons';

interface FooterProps {
  onNavigate: (view: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const { language, toggleLanguage, t } = useLanguage();
  const [settings, setSettings] = useState<WebsiteSettings>(() => settingsService.getSettings());

  useEffect(() => {
    // 1. Initial load
    settingsService.loadSettings().then(s => setSettings(s)).catch(() => {});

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

    // 4. Window focus refetch (when tab gains focus)
    const handleFocus = () => {
      settingsService.loadSettings().then(s => setSettings(s)).catch(() => {});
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

  return (
    <footer className="bg-[#20223E] text-white border-t border-slate-700/60 mt-auto">
      <div className="max-w-7xl mx-auto px-4 py-4 sm:py-5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          
          {/* Logo & Tagline */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-2.5 text-center sm:text-left">
            <img 
              src="/logo1.png" 
              alt="WE THE LEADERS" 
              className="h-7 w-auto object-contain flex-shrink-0"
              onError={(e) => {
                const target = e.currentTarget;
                if (!target.src.includes('we-the-leader-logo.jpg')) {
                  target.src = '/we-the-leader-logo.jpg';
                }
              }}
            />
            <div>
              <p className="font-extrabold text-xs sm:text-sm tracking-wide">{t('orgName')}</p>
              <p className="text-[11px] font-bold text-[#91BD32] tracking-wider">{t('tagline')}</p>
              <p className="text-[10px] text-slate-400 flex items-center justify-center sm:justify-start gap-1 mt-0.5">
                <MapPin className="w-3 h-3 text-[#E98A32]" />
                {t('location')}
              </p>
            </div>
          </div>

          {/* Social Media Links & Mission Note */}
          <div className="flex flex-col items-center justify-center text-center gap-1.5">
            {settings.show_social_in_footer !== false && settings.social_links && (
              <SocialIcons 
                socialLinks={settings.social_links} 
                variant="dark" 
                size="sm" 
                className="justify-center"
              />
            )}
            <p className="text-[11px] text-slate-300 leading-snug max-w-xs">
              Kinathukadavu grassroots community membership portal.
            </p>
          </div>

          {/* Links, Language Switch & Admin Access */}
          <div className="flex flex-wrap items-center justify-center md:justify-end gap-2 sm:gap-2.5 text-[11px] sm:text-xs">
            <button
              onClick={() => onNavigate('about')}
              className="text-slate-300 hover:text-white font-medium transition-colors cursor-pointer"
            >
              About Us
            </button>
            <span className="hidden sm:inline text-slate-500">•</span>
            <button
              onClick={() => onNavigate('complaints')}
              className="text-[#E98A32] font-semibold hover:underline cursor-pointer"
            >
              Public Grievances
            </button>
            <span className="hidden sm:inline text-slate-500">•</span>
            <button
              onClick={() => onNavigate('register')}
              className="text-[#91BD32] font-semibold hover:underline cursor-pointer"
            >
              {t('navRegister')}
            </button>
            <span className="hidden sm:inline text-slate-500">•</span>
            <button
              onClick={() => onNavigate('privacy')}
              className="text-slate-300 hover:text-white font-medium transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <span className="hidden sm:inline text-slate-500">•</span>
            <a
              href={getAdminPortalUrl()}
              className="text-slate-300 hover:text-white flex items-center gap-1 transition-colors"
              title="WE The Leaders Admin Portal"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#E98A32]" />
              <span>{t('adminPortalLink')}</span>
            </a>
            <span className="hidden sm:inline text-slate-500">•</span>
            <button
              type="button"
              onClick={toggleLanguage}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[#91BD32]/70 text-white hover:bg-[#91BD32]/15 font-semibold transition-colors cursor-pointer"
              title="Switch Language / மொழியை மாற்றவும்"
            >
              <Globe className="w-3 h-3 text-[#91BD32]" />
              <span>{language === 'en' ? 'தமிழ்' : 'English'}</span>
            </button>
          </div>

        </div>

        <div className="mt-4 pt-3 border-t border-slate-800 text-center text-[11px] text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-1.5">
          <span>&copy; {new Date().getFullYear()} {t('allRightsReserved')}</span>
          <span className="flex items-center gap-1 text-[11px] text-slate-400">
            Official Membership Registration System
          </span>
        </div>

        <div className="mt-2.5 pt-2.5 border-t border-slate-800/70 text-center text-[11px] text-slate-400 flex flex-col sm:flex-row items-center justify-center gap-x-2 gap-y-0.5">
          <span>
            Website Designed &amp; Maintained by{' '}
            <a
              href="https://shermonindustries.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#91BD32] hover:underline"
            >
              SHERMON INDUSTRIES
            </a>
          </span>
          <span className="hidden sm:inline text-slate-600">&bull;</span>
          <span>Kinathukadavu, Coimbatore</span>
          <span className="hidden sm:inline text-slate-600">&bull;</span>
          <span>
            Contact:{' '}
            <a
              href="tel:+917530009596"
              className="text-slate-300 hover:text-[#91BD32] transition-colors"
            >
              +91 75300 09596
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
};
