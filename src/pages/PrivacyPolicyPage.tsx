import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { ShieldCheck, Lock, FileText, ArrowLeft, Database, Trash2 } from 'lucide-react';

interface PrivacyPolicyPageProps {
  onBackClick: () => void;
  onComplaintsClick?: () => void;
}

export const PrivacyPolicyPage: React.FC<PrivacyPolicyPageProps> = ({
  onBackClick,
  onComplaintsClick,
}) => {
  const { language } = useLanguage();
  const isTamil = language === 'ta';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <button
        onClick={onBackClick}
        className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#20223E] hover:text-[#91BD32] mb-6 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{isTamil ? 'பின்செல்க' : 'Back'}</span>
      </button>

      <div className="bg-white rounded-3xl shadow-lg border border-slate-200 overflow-hidden">
        <div className="bg-[#20223E] text-white p-6 sm:p-8 border-b-4 border-[#91BD32]">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#91BD32]/20 text-[#91BD32] text-xs font-black uppercase tracking-wider mb-3">
            <ShieldCheck className="w-4 h-4" />
            <span>{isTamil ? 'தனியுரிமைக் கொள்கை' : 'PRIVACY NOTICE & DATA RETENTION'}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black font-tamil">
            {isTamil
              ? 'தனியுரிமைக் கொள்கை மற்றும் தரவுப் பாதுகாப்பு'
              : 'Privacy Policy & Data Retention Policy'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-2">
            We The Leaders – Kinathukadavu, Coimbatore District, Tamil Nadu (https://wetheleaderskkd.in)
          </p>
        </div>

        <div className="p-6 sm:p-8 space-y-6 text-sm text-slate-700 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-base sm:text-lg font-extrabold text-[#20223E] flex items-center gap-2 font-tamil">
              <FileText className="w-5 h-5 text-[#91BD32] flex-shrink-0" />
              <span>{isTamil ? '1. சேகரிக்கப்படும் தகவல்கள்' : '1. Information We Collect'}</span>
            </h2>
            <p className="font-tamil">
              {isTamil
                ? 'மக்கள் குறைதீர்ப்பு மையத்தில் புகார் பதிவு செய்யும்போது, உங்கள் பெயர், கைபேசி எண், ஊர்/கிராமம், தெரு/பகுதி, புகார் விவரம் மற்றும் நீங்கள் விரும்பி இணைக்கும் புகைப்படம்/வீடியோக்கள் மட்டுமே சேகரிக்கப்படுகின்றன. ஆதார் (Aadhaar), பான் (PAN), வாக்காளர் அடையாள அட்டை (Voter ID) போன்ற தேவையற்ற அடையாள ஆவணங்கள் எதுவும் கோரப்படாது.'
                : 'When you submit a public grievance, we collect only your name, mobile number, village/town, street/area, complaint details, and optional supporting photos or videos. We never collect Aadhaar, PAN, Voter ID, or unnecessary government identity documents.'}
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base sm:text-lg font-extrabold text-[#20223E] flex items-center gap-2 font-tamil">
              <Lock className="w-5 h-5 text-[#2878B9] flex-shrink-0" />
              <span>{isTamil ? '2. தரவுப் பாதுகாப்பு மற்றும் ரகசியத்தன்மை' : '2. Data Security & Confidentiality'}</span>
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 font-tamil">
              <li>
                {isTamil
                  ? 'உங்கள் கைபேசி எண், முகவரி மற்றும் தனிப்பட்ட தகவல்கள் பொதுமக்களுக்கு ஒருபோதும் காட்டப்படாது.'
                  : 'Your personal contact details (name, mobile number, email, street address) are never displayed publicly.'}
              </li>
              <li>
                {isTamil
                  ? 'நீங்கள் பதிவேற்றும் புகைப்படங்கள் மற்றும் வீடியோக்கள் பாதுகாப்பான தனிப்பட்ட சேமிப்பகத்தில் (Private Storage) வைக்கப்பட்டு, அங்கீகரிக்கப்பட்ட நிர்வாகிகளால் மட்டுமே பார்க்கப்படும்.'
                  : 'Uploaded photos and videos are stored in a private storage bucket and accessed only by authorized administrators via time-limited signed URLs.'}
              </li>
              <li>
                {isTamil
                  ? 'புகார் நிலையைப் பார்க்க, உங்கள் புகார் எண் மற்றும் பதிவு செய்த கைபேசி எண் இரண்டும் கட்டாயம் சரிபார்க்கப்படும்.'
                  : 'Public complaint tracking requires both the exact complaint reference number and the registered mobile number.'}
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base sm:text-lg font-extrabold text-[#20223E] flex items-center gap-2 font-tamil">
              <Database className="w-5 h-5 text-[#E98A32] flex-shrink-0" />
              <span>{isTamil ? '3. தரவுத் தக்கவைப்புக் கொள்கை (Data Retention)' : '3. Data Retention Policy'}</span>
            </h2>
            <p className="font-tamil">
              {isTamil
                ? 'புகார்கள் மற்றும் அவற்றின் நடவடிக்கை வரலாறு, தீர்வு காணப்பட்டு முடிக்கப்பட்ட (Closed) தேதியிலிருந்து அதிகபட்சம் 24 மாதங்கள் வரை சமூகப் பணி ஆய்வு மற்றும் தணிக்கைக்காகப் பாதுகாக்கப்படும். அதன் பிறகு தனிப்பட்ட தொடர்புத் தகவல்கள் அழிக்கப்படும் அல்லது பெயர் நீக்கம் (Anonymize) செய்யப்படும்.'
                : 'Complaint records and action histories are retained for up to 24 months after closure for community follow-up and audit accountability, after which personal contact identifiers are purged or anonymized.'}
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base sm:text-lg font-extrabold text-[#20223E] flex items-center gap-2 font-tamil">
              <Trash2 className="w-5 h-5 text-red-500 flex-shrink-0" />
              <span>{isTamil ? '4. உங்கள் உரிமைகள்' : '4. Your Rights'}</span>
            </h2>
            <p className="font-tamil">
              {isTamil
                ? 'நீங்கள் பதிவு செய்த புகாரில் உள்ள தனிப்பட்ட தகவல்களைத் திருத்தவோ அல்லது நீக்கவோ கோர விரும்பினால், எங்கள் கிணத்துக்கடவு ஒருங்கிணைப்புக் குழுவைத் தொடர்பு கொள்ளலாம்.'
                : 'You may request correction or deletion of your personal contact details by contacting our Kinathukadavu coordination team with your complaint reference number.'}
            </p>
          </section>

          {onComplaintsClick && (
            <div className="pt-4 border-t border-slate-200 flex justify-end">
              <button
                onClick={onComplaintsClick}
                className="px-6 py-2.5 rounded-xl bg-[#91BD32] hover:bg-[#80a82b] text-[#20223E] font-black text-sm transition-all cursor-pointer"
              >
                {isTamil ? 'மக்கள் குறைகள் பக்கத்திற்குச் செல்ல' : 'Go to Public Grievances'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
