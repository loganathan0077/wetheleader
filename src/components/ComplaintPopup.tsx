import React, { useEffect, useState } from 'react';
import { X, Megaphone, ArrowRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface ComplaintPopupProps {
  onRegisterComplaint: () => void;
}

const SESSION_KEY = 'wtl_complaint_popup_dismissed';

export const ComplaintPopup: React.FC<ComplaintPopupProps> = ({ onRegisterComplaint }) => {
  const { language } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      const dismissed = sessionStorage.getItem(SESSION_KEY);
      if (dismissed === 'true') return;
    } catch {
      // Ignore sessionStorage errors in restricted environments
    }

    const timer = window.setTimeout(() => {
      setIsOpen(true);
    }, 400);

    return () => window.clearTimeout(timer);
  }, []);

  const handleClose = () => {
    setIsOpen(false);
    try {
      sessionStorage.setItem(SESSION_KEY, 'true');
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  const isTa = language === 'ta';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#20213E]/65 backdrop-blur-xs animate-fadeIn"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="complaint-popup-title"
    >
      <div
        className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transform transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Accent Bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#20213E] via-[#91BD32] to-[#20213E]" />

        {/* Close Button */}
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-3.5 right-3.5 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label={isTa ? 'மூடு' : 'Close'}
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-6 sm:p-7 text-center">
          {/* Icon */}
          <div className="mx-auto mb-4 w-14 h-14 rounded-2xl bg-[#91BD32]/15 border border-[#91BD32]/30 flex items-center justify-center">
            <Megaphone className="w-7 h-7 text-[#20213E]" />
          </div>

          {/* Heading */}
          <h2
            id="complaint-popup-title"
            className="text-xl sm:text-2xl font-extrabold text-[#20213E] leading-snug mb-2"
          >
            {isTa ? 'உங்கள் பகுதி வளர்ச்சிக்காக உங்கள் கருத்துகளைப் பகிருங்கள்!' : 'Share Your Ideas for Community Development!'}
          </h2>

          {/* Description */}
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-6">
            {isTa
              ? 'உங்கள் பகுதி மற்றும் கிராமங்களில் உள்ள பொதுத் தேவைகள், அடிப்படை வசதிகளை மேம்படுத்துவதற்கான கோரிக்கைகள் மற்றும் மக்கள் நலன் சார்ந்த கருத்துகளைப் பதிவு செய்யுங்கள்.'
              : 'Share community needs, requests for improving basic facilities and suggestions related to public welfare.'}
          </p>

          {/* Actions */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => {
                handleClose();
                onRegisterComplaint();
              }}
              className="w-full py-3 px-4 rounded-xl bg-[#91BD32] hover:bg-[#80a82b] text-[#20213E] font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
            >
              <span>{isTa ? 'கோரிக்கையைப் பதிவு செய்யுங்கள்' : 'Register Your Request'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleClose}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold text-xs sm:text-sm transition-colors cursor-pointer"
            >
              {isTa ? 'பின்னர் பார்க்கலாம்' : 'Maybe Later'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
