import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { 
  ArrowLeft, 
  MapPin, 
  Users, 
  Target, 
  HeartHandshake, 
  ChevronRight, 
  Sparkles,
  Quote
} from 'lucide-react';

interface AboutUsPageProps {
  onBackToHome: () => void;
  onRegisterClick: () => void;
}

export const AboutUsPage: React.FC<AboutUsPageProps> = ({ onBackToHome, onRegisterClick }) => {
  const { language } = useLanguage();
  const isTamil = language === 'ta';

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#20223E] py-6 sm:py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">

        {/* Back Navigation & Breadcrumb */}
        <div className="flex items-center justify-between">
          <button
            onClick={onBackToHome}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-xs sm:text-sm font-bold text-slate-700 transition-colors shadow-xs cursor-pointer group"
          >
            <ArrowLeft className="w-4 h-4 text-[#91BD32] group-hover:-translate-x-0.5 transition-transform" />
            <span>{isTamil ? 'முகப்புக்குத் திரும்பு' : 'Back to Home'}</span>
          </button>

          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
            <span className="hover:text-slate-700 cursor-pointer" onClick={onBackToHome}>
              {isTamil ? 'முகப்பு' : 'Home'}
            </span>
            <span>/</span>
            <span className="font-bold text-[#20223E]">
              {isTamil ? 'எங்களைப் பற்றி' : 'About Us'}
            </span>
          </div>
        </div>

        {/* =========================================================================
            NEW EDITORIAL SECTIONS: K. ANNAMALAI & WE THE LEADERS
           ========================================================================= */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 lg:p-12 shadow-sm border border-slate-200 space-y-12">

          {/* 2. K. Annamalai Profile & Biography */}
          <section className="space-y-6">
            <div className="space-y-2 border-b border-[#91BD32]/40 pb-5">
              <p className="text-xs sm:text-sm font-black text-[#91BD32] tracking-wider uppercase font-tamil">
                தலைமைத்துவம் • சமூகப் பொறுப்பு • மக்கள் முன்னேற்றம்
              </p>
              <h1 className="text-2xl sm:text-4xl font-black text-[#20223E] font-tamil leading-tight">
                கே. அண்ணாமலை – ஒரு தலைமைத்துவப் பயணம்
              </h1>
              <p className="text-sm sm:text-base font-bold text-[#20223E]/80 font-tamil">
                கல்வி, காவல்துறை அனுபவம் மற்றும் பொதுவாழ்வுப் பயணம் மூலம் தனித்துவமான அடையாளத்தை உருவாக்கியவர்.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
              {/* Portrait on the left (desktop) / top (mobile) */}
              <div className="lg:col-span-4 flex flex-col items-center lg:items-start">
                <div className="w-full max-w-sm rounded-2xl overflow-hidden shadow-md border-2 border-slate-100 bg-slate-50">
                  <img
                    src="/annamalai.jpg"
                    alt="கே. அண்ணாமலை – K. Annamalai"
                    className="w-full h-auto object-cover"
                    loading="eager"
                  />
                </div>
              </div>

              {/* Complete biography on the right */}
              <div className="lg:col-span-8 space-y-4 text-sm sm:text-base text-slate-700 leading-relaxed font-tamil">
                <p>
                  தமிழகத்தின் கரூர் மாவட்டத்தைச் சேர்ந்த கே. அண்ணாமலை அவர்கள், கல்வி, காவல்துறை மற்றும் பொதுவாழ்வு எனப் பல்வேறு துறைகளில் பயணித்தவர். கோயம்புத்தூரில் உள்ள PSG தொழில்நுட்பக் கல்லூரியில் பொறியியல் பட்டமும், இந்திய மேலாண்மைக் கல்வி நிறுவனமான IIM லக்னோவில் மேலாண்மைக் கல்வியும் பெற்றார்.
                </p>
                <p>
                  2011ஆம் ஆண்டு இந்தியக் காவல் பணியில் (IPS) இணைந்து கர்நாடக மாநிலத்தில் தனது காவல்துறைப் பணியைத் தொடங்கினார். உடுப்பி, சிக்கமகளூரு உள்ளிட்ட மாவட்டங்களில் காவல் கண்காணிப்பாளராகவும், பெங்களூருவில் துணைக் காவல் ஆணையராகவும் பணியாற்றிய அனுபவம் பெற்றார்.
                </p>
                <p>
                  2019ஆம் ஆண்டு காவல்துறைப் பணியிலிருந்து விலகி பொதுவாழ்வில் ஈடுபட்டார். 2021 முதல் 2025 வரை தமிழ்நாடு பாரதிய ஜனதா கட்சியின் மாநிலத் தலைவராகப் பொறுப்பு வகித்தார்.
                </p>
                <p>
                  அவரது கல்விப் பின்னணி, நிர்வாக அனுபவம், காவல்துறைப் பணி மற்றும் பொதுவாழ்வுப் பயணம் ஆகியவை தலைமைத்துவம், பொறுப்புணர்வு மற்றும் மக்கள் பங்கேற்பு குறித்து சிந்திக்க வைக்கும் முக்கிய அம்சங்களாகும்.
                </p>
                <p>
                  தலைமைத்துவம் என்பது ஒரு பதவியுடன் முடிவடைவதில்லை. மக்களின் தேவைகளைப் புரிந்துகொள்வது, சமூகப் பிரச்சினைகளில் அக்கறை செலுத்துவது, புதிய சிந்தனைகளை உருவாக்குவது மற்றும் பொறுப்புடன் செயல்படுவது ஆகியவற்றிலும் தலைமைத்துவம் வெளிப்படுகிறது.
                </p>
              </div>
            </div>
          </section>

          <hr className="border-t border-[#91BD32]/30" />

          {/* 3. தலைமைப் பண்பு ஒவ்வொருவரிடமும் உள்ளது */}
          <section className="space-y-4">
            <h2 className="text-xl sm:text-2xl font-black text-[#20223E] font-tamil">
              தலைமைப் பண்பு ஒவ்வொருவரிடமும் உள்ளது
            </h2>
            <p className="text-sm sm:text-base font-bold text-[#91BD32] font-tamil">
              ஒவ்வொருவருக்குள்ளும் மாற்றத்தை உருவாக்கும் திறன் உள்ளது.
            </p>
            <div className="space-y-3 text-sm sm:text-base text-slate-700 leading-relaxed font-tamil">
              <p>
                தலைமைத்துவம் என்பது குறிப்பிட்ட சிலருக்கான பண்பு மட்டுமல்ல. ஒவ்வொரு தனிநபரிடமும் தன்னம்பிக்கை, சிந்தனை, பொறுப்புணர்வு மற்றும் சமூகத்திற்கு பங்களிக்கும் திறன் இயல்பாகவே உள்ளது.
              </p>
              <p>
                அந்தத் திறன்களை அடையாளம் கண்டு வளர்த்து, தனிநபர்களையும் இளைஞர்களையும் சமூக வளர்ச்சியில் பங்கேற்க ஊக்குவிப்பதே WE THE LEADERS அமைப்பின் அடிப்படை நோக்கமாகும்.
              </p>
              <p>
                மக்கள் தங்கள் ஊரின் தேவைகளை அறிந்து, பொதுப் பிரச்சினைகளை அடையாளம் கண்டு, அவற்றுக்கான தீர்வுகளை நோக்கி ஒன்றிணைந்து செயல்படும்போது உண்மையான சமூக மாற்றம் உருவாகிறது.
              </p>
            </div>
          </section>

          <hr className="border-t border-[#91BD32]/30" />

          {/* 4. நம்ம ஏரியா. நம்ம பொறுப்பு. */}
          <section className="space-y-4">
            <h2 className="text-xl sm:text-2xl font-black text-[#20223E] font-tamil">
              நம்ம ஏரியா. நம்ம பொறுப்பு.
            </h2>
            <div className="space-y-3 text-sm sm:text-base text-slate-700 leading-relaxed font-tamil">
              <p>
                வலிமையான சமூகங்கள் விழிப்புணர்வு, ஒற்றுமை மற்றும் சுறுசுறுப்பான மக்கள் பங்கேற்பின் மூலமே உருவாகின்றன.
              </p>
              <p>
                கிணத்துக்கடவு பகுதியிலுள்ள கிராமங்கள் மற்றும் வார்டுகளின் தேவைகளை அறிந்து, மக்களின் கருத்துகளையும் கோரிக்கைகளையும் கேட்டறிந்து, உள்ளூர் வளர்ச்சிக்கான முயற்சிகளில் அனைவரையும் ஒன்றிணைப்பதே எங்களது அணுகுமுறை.
              </p>
              <p>
                மக்கள் தங்கள் பகுதியின் வளர்ச்சியில் பார்வையாளர்களாக மட்டும் இல்லாமல், மாற்றத்தை உருவாக்கும் பங்காளிகளாகவும் செயல்பட வேண்டும்.
              </p>
            </div>
          </section>

          <hr className="border-t border-[#91BD32]/30" />

          {/* 5 & 6. Vision & Mission (Two balanced text columns) */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
            <div className="space-y-3">
              <p className="text-xs font-black uppercase tracking-wider text-[#91BD32] font-tamil">
                இயக்கத்தின் தொலைநோக்குப் பார்வை
              </p>
              <h2 className="text-xl sm:text-2xl font-black text-[#20223E] font-tamil">
                எல்லா நிலைகளிலும் தலைமைத்துவம்
              </h2>
              <div className="space-y-3 text-sm sm:text-base text-slate-700 leading-relaxed font-tamil">
                <p>
                  ஒவ்வொரு கிராமத்திலும், ஒவ்வொரு வார்டிலும், ஒவ்வொரு சமூகத்திலும் தலைமைத்துவப் பண்புகள் வளர்ச்சியடையும் சூழலை உருவாக்குவதே எங்களது தொலைநோக்குப் பார்வையாகும்.
                </p>
                <p>
                  இளைஞர்கள், பெண்கள் மற்றும் பொதுமக்கள் தங்களது திறன்களையும் சிந்தனைகளையும் சமூக முன்னேற்றத்திற்குப் பயன்படுத்தும் வாய்ப்புகளை உருவாக்கி, பொறுப்புணர்வும் ஒற்றுமையும் கொண்ட வளமான சமூகத்தை உருவாக்குவதே எங்கள் இலக்கு.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-black uppercase tracking-wider text-[#E98A32] font-tamil">
                இயக்கத்தின் நோக்கம்
              </p>
              <h2 className="text-xl sm:text-2xl font-black text-[#20223E] font-tamil">
                திறனை முன்னேற்றமாக மாற்றுதல்
              </h2>
              <div className="space-y-3 text-sm sm:text-base text-slate-700 leading-relaxed font-tamil">
                <p>
                  வழிகாட்டுதல், விழிப்புணர்வு, தன்னார்வப் பங்கேற்பு மற்றும் சமூகச் செயல்பாடுகள் மூலம் ஒவ்வொருவரின் திறனையும் வெளிக்கொணர்வதே எங்களது நோக்கம்.
                </p>
                <p>
                  மக்களின் தேவைகளைப் புரிந்துகொண்டு, பொதுப் பிரச்சினைகளுக்குத் தீர்வு காணும் முயற்சிகளை முன்னெடுத்து, இளைஞர்களை சமூகப் பொறுப்புடன் செயல்பட ஊக்குவித்து, கிணத்துக்கடவு பகுதியின் வளர்ச்சிக்குப் பங்களிப்பதே எங்களது செயல்பாட்டு இலக்காகும்.
                </p>
              </div>
            </div>
          </section>

          <hr className="border-t border-[#91BD32]/30" />

          {/* 7. Four Core Principles */}
          <section className="space-y-6">
            <h2 className="text-xl sm:text-2xl font-black text-[#20223E] font-tamil">
              எங்களது முக்கியக் கொள்கைகள்
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6">
              <div className="border-l-2 border-[#91BD32] pl-4 space-y-1.5">
                <h3 className="text-base sm:text-lg font-extrabold text-[#20223E] font-tamil">
                  01. செயல்பாட்டின் மூலம் அதிகாரமளித்தல்
                </h3>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed font-tamil">
                  தனிநபர்களும் சமூகங்களும் தங்களது வளர்ச்சிக்குத் தாங்களே பொறுப்பேற்கும் வகையில் விழிப்புணர்வு மற்றும் பங்கேற்பை ஊக்குவிக்கிறோம். மக்களின் கருத்துகளுக்கு முக்கியத்துவம் அளித்து, உள்ளூர் அளவில் நேர்மறையான மாற்றங்களை உருவாக்க உதவுகிறோம்.
                </p>
              </div>

              <div className="border-l-2 border-[#91BD32] pl-4 space-y-1.5">
                <h3 className="text-base sm:text-lg font-extrabold text-[#20223E] font-tamil">
                  02. கூட்டு வளர்ச்சி
                </h3>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed font-tamil">
                  கிராமங்கள், வார்டுகள் மற்றும் பல்வேறு சமூகப் பிரிவுகளைச் சேர்ந்த மக்களை ஒன்றிணைத்து, அனைவரையும் உள்ளடக்கிய வளர்ச்சியை ஊக்குவிக்கிறோம். ஒவ்வொருவரின் குரலும் கேட்கப்படுவதையும், அவர்களின் தேவைகள் கவனத்தில் கொள்ளப்படுவதையும் வலியுறுத்துகிறோம்.
                </p>
              </div>

              <div className="border-l-2 border-[#91BD32] pl-4 space-y-1.5">
                <h3 className="text-base sm:text-lg font-extrabold text-[#20223E] font-tamil">
                  03. வருங்காலத் தலைமுறைகளுக்கான நிலைத்தன்மை
                </h3>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed font-tamil">
                  சுற்றுச்சூழல் பாதுகாப்பு, மரம் நடுதல், நீர்நிலைகள் பாதுகாப்பு, தூய்மைப் பணிகள் மற்றும் இயற்கை வளங்களைப் பாதுகாத்தல் போன்ற முயற்சிகள் மூலம் எதிர்காலத் தலைமுறைகளுக்கான பொறுப்புணர்வை வளர்க்கிறோம்.
                </p>
              </div>

              <div className="border-l-2 border-[#91BD32] pl-4 space-y-1.5">
                <h3 className="text-base sm:text-lg font-extrabold text-[#20223E] font-tamil">
                  04. ஒத்துழைப்பும் புதுமையும்
                </h3>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed font-tamil">
                  மக்கள், இளைஞர்கள், தன்னார்வலர்கள் மற்றும் உள்ளூர் அமைப்புகளை ஒன்றிணைத்து, சமூகப் பிரச்சினைகளுக்குப் பயனுள்ள தீர்வுகளை உருவாக்க ஊக்குவிக்கிறோம். புதிய சிந்தனைகளையும் நடைமுறைச் செயல்பாடுகளையும் ஆதரிக்கிறோம்.
                </p>
              </div>
            </div>
          </section>

          <hr className="border-t border-[#91BD32]/30" />

          {/* 8. Six Focus Areas */}
          <section className="space-y-6">
            <h2 className="text-xl sm:text-2xl font-black text-[#20223E] font-tamil">
              எங்களது முக்கியச் செயல்பாட்டுத் துறைகள்
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6">
              <div className="space-y-1.5">
                <h3 className="text-base sm:text-lg font-extrabold text-[#20223E] font-tamil">
                  இளைஞர் திறன் மேம்பாடு
                </h3>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed font-tamil">
                  இளைஞர்களின் கல்வி, திறமை, தன்னம்பிக்கை மற்றும் தலைமைத்துவப் பண்புகளை மேம்படுத்தும் முயற்சிகளை ஊக்குவித்தல். வழிகாட்டுதல், விழிப்புணர்வு மற்றும் சமூகப் பங்கேற்புக்கான வாய்ப்புகளை உருவாக்குதல்.
                </p>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-base sm:text-lg font-extrabold text-[#20223E] font-tamil">
                  ஆரோக்கியமான சமூகம்
                </h3>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed font-tamil">
                  மக்கள் நலன், கல்வி உதவி, சுகாதார விழிப்புணர்வு மற்றும் சமூக ஒற்றுமையை மேம்படுத்தும் செயல்பாடுகளுக்கு முக்கியத்துவம் அளித்தல்.
                </p>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-base sm:text-lg font-extrabold text-[#20223E] font-tamil">
                  நிலையான சுற்றுச்சூழல்
                </h3>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed font-tamil">
                  மரம் நடுதல், பள்ளி மற்றும் பொது இடத் தூய்மை, நீர்நிலைகள் பாதுகாப்பு மற்றும் சுற்றுச்சூழல் விழிப்புணர்வு மூலம் பசுமையான எதிர்காலத்தை உருவாக்குதல்.
                </p>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-base sm:text-lg font-extrabold text-[#20223E] font-tamil">
                  கிராம மற்றும் வார்டு மேம்பாடு
                </h3>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed font-tamil">
                  உள்ளூர் மக்களின் தேவைகள், அடிப்படை வசதிகள், சாலை, குடிநீர், தெருவிளக்கு மற்றும் பிற பொதுப் பிரச்சினைகளை அடையாளம் கண்டு, அவற்றை உரிய முறையில் முன்னெடுத்தல்.
                </p>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-base sm:text-lg font-extrabold text-[#20223E] font-tamil">
                  பொருளாதார மற்றும் வாழ்வாதார முன்னேற்றம்
                </h3>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed font-tamil">
                  தொழில் முனைவோர் சிந்தனை, திறன் வளர்ச்சி, வேலைவாய்ப்பு விழிப்புணர்வு மற்றும் வாழ்வாதார முன்னேற்றத்திற்கான தகவல்களை மக்களிடம் கொண்டு சேர்த்தல்.
                </p>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-base sm:text-lg font-extrabold text-[#20223E] font-tamil">
                  மக்கள் அதிகாரமளித்தல்
                </h3>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed font-tamil">
                  மக்கள் தங்கள் உரிமைகள், பொறுப்புகள் மற்றும் பொதுத் தேவைகள் குறித்து விழிப்புணர்வு பெறவும், தங்களது கருத்துகளையும் கோரிக்கைகளையும் முன்வைக்கவும் வாய்ப்புகளை உருவாக்குதல்.
                </p>
              </div>
            </div>
          </section>

          <hr className="border-t border-[#91BD32]/30" />

          {/* 9. Our Social Transformation Journey */}
          <section className="space-y-4">
            <h2 className="text-xl sm:text-2xl font-black text-[#20223E] font-tamil">
              நமது மாற்றத்திற்கான பயணம்
            </h2>
            <div className="space-y-3 text-sm sm:text-base text-slate-700 leading-relaxed font-tamil">
              <p>
                சமூக மாற்றம் என்பது ஒரே நாளில் நிகழ்வதல்ல. அது சிறிய முயற்சிகள், பொறுப்பான செயல்பாடுகள், மக்களின் ஒற்றுமை மற்றும் தொடர்ச்சியான பங்களிப்புகளால் உருவாகிறது.
              </p>
              <p>
                ஒரு மாணவருக்கு வழங்கப்படும் கல்வி உதவி, ஒரு கிராமத்தில் மேற்கொள்ளப்படும் தூய்மைப் பணி, ஒரு மரக்கன்றை நட்டு வளர்ப்பது, மக்களின் பொதுப் பிரச்சினையை உரிய இடத்தில் கொண்டு செல்வது என ஒவ்வொரு சிறிய முயற்சியும் சமூக முன்னேற்றத்திற்கான ஒரு முக்கியப் படியாகும்.
              </p>
              <p>
                கிணத்துக்கடவு பகுதியின் வளர்ச்சியில் ஒவ்வொருவருக்கும் பங்கு உண்டு. அந்தப் பங்களிப்பை ஒன்றிணைத்து, நமது ஊரையும் மக்களையும் முன்னேற்றப் பாதையில் கொண்டு செல்வதே எங்களது நோக்கம்.
              </p>
              <p className="font-black text-[#20223E] pt-2">
                நம் மண், நம் மக்கள், நம் பொறுப்பு!
              </p>
              <p className="text-xs sm:text-sm font-black tracking-wider text-[#91BD32] uppercase">
                WE THE LEADERS – KINATHUKADAVU
              </p>
            </div>
          </section>
        </div>

        {/* Top Header Badge & Recommended SEO H1 */}
        <div className="text-center space-y-2.5 max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#20223E] text-white text-xs font-black tracking-wider uppercase shadow-xs">
            <span className="w-2 h-2 rounded-full bg-[#91BD32]" />
            <span>WE THE LEADERS &bull; KINATHUKADAVU</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-[#20223E] tracking-tight leading-tight font-sans">
            {isTamil 
              ? 'திரு. APA. மணிகண்டகுமார் – வீ த லீடர்ஸ், கிணத்துக்கடவு' 
              : 'APA Manikandakumar – WE THE LEADERS, Kinathukadavu'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium flex items-center justify-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[#E98A32]" />
            <span>Kinathukadavu &bull; Pollachi &bull; Coimbatore District &bull; Tamil Nadu</span>
          </p>
        </div>

        {/* Profile Card: Two-Column Responsive Layout */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 lg:p-10 shadow-sm border border-slate-200">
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
                
                {/* Brand Corner Accent Ribbon */}
                <div className="absolute top-3 left-3 bg-[#20223E]/90 backdrop-blur-xs text-white px-3 py-1 rounded-lg text-[10px] font-black tracking-wider uppercase border border-white/20">
                  WE THE LEADERS
                </div>
              </div>

              {/* Quick Profile Tag below photo */}
              <div className="mt-4 text-center">
                <h2 className="text-lg sm:text-xl font-black text-[#20223E] leading-tight">
                  {isTamil ? 'திரு. APA. மணிகண்டகுமார்' : 'Mr. APA. Manikandakumar'}
                </h2>
                <p className="text-xs font-bold text-[#91BD32] uppercase tracking-wider mt-0.5">
                  WE THE LEADERS – Kinathukadavu
                </p>
              </div>
            </div>

            {/* Right Column: Profile Content & Biography (7 Cols) */}
            <div className="lg:col-span-7 space-y-6 text-left">
              
              {/* Header Title & Subtitle */}
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-2xl sm:text-3xl font-black text-[#20223E] tracking-tight">
                  {isTamil ? 'திரு. APA. மணிகண்டகுமார்' : 'Mr. APA. Manikandakumar'}
                </h2>
                <p className="text-sm sm:text-base font-bold text-[#2878B9] mt-0.5">
                  WE THE LEADERS – Kinathukadavu
                </p>
              </div>

              {/* Content Body Paragraphs */}
              {isTamil ? (
                // TAMIL CONTENT
                <div className="space-y-4 text-sm sm:text-base text-slate-700 leading-relaxed font-tamil">
                  <p>
                    அண்ணாமலை அவர்களின் வழிகாட்டுதலின்படி, கிணத்துக்கடவு, பொள்ளாச்சி மற்றும் கோயம்புத்தூர் மாவட்ட சுற்றுவட்டாரப் பகுதிகளில் இளைஞர்களை ஒன்றிணைத்து, சமூகப் பொறுப்புணர்வு, மக்கள் சேவை மற்றும் தலைமைத்துவச் சிந்தனைகளை வளர்ப்பதை நோக்கமாகக் கொண்டு செயல்பட்டு வருகிறார்.
                  </p>

                  <p>
                    இளைஞர்களின் திறமைகளை வெளிக்கொண்டு வருதல், கிராமப்புற மக்களின் தேவைகளுக்காகக் குரல் கொடுத்தல், சமூக நலப் பணிகளில் பங்கேற்றல் மற்றும் ஊர் வளர்ச்சியில் இளைஞர்களின் ஆக்கப்பூர்வமான பங்களிப்பை அதிகரித்தல் ஆகியவற்றை முக்கிய பணிகளாக முன்னெடுத்துள்ளார்.
                  </p>
                </div>
              ) : (
                // ENGLISH CONTENT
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
                  <span>{isTamil ? 'அவரது நோக்கம்:' : 'His Vision:'}</span>
                </div>
                <p className="text-sm sm:text-base font-bold text-slate-800 leading-snug">
                  {isTamil
                    ? 'இளைஞர்கள் ஒன்றிணைந்து, சமூக மாற்றத்திற்கான பொறுப்பை ஏற்று, நமது மண்ணுக்கும் மக்களுக்கும் பயனுள்ள செயல்களை முன்னெடுப்பதே.'
                    : 'To unite young people, inspire responsible leadership and encourage meaningful action for the welfare and development of our people and our community.'}
                </p>
              </div>

              {/* Prominent Motto Ribbon */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#20223E] text-white text-center shadow-md border-2 border-[#91BD32]">
                {!isTamil && (
                  <p className="text-xs font-extrabold text-[#91BD32] uppercase tracking-widest mb-1">
                    OUR CORE MOTTO
                  </p>
                )}
                <h3 className="text-base sm:text-xl font-black text-white tracking-tight">
                  {isTamil
                    ? '"மாறுவோம்; மாற்றுவோம்.."'
                    : 'Our Land, Our People, Our Responsibility!'}
                </h3>
              </div>

            </div>

          </div>
        </div>

        {/* 4 Pillars of Engagement Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#91BD32]/20 text-[#20223E] flex items-center justify-center flex-shrink-0">
              <Users className="w-5 h-5 text-[#91BD32]" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-500 uppercase">
                {isTamil ? 'இளைஞர் ஒற்றுமை' : 'Youth Leadership'}
              </h4>
              <p className="text-sm font-extrabold text-[#20223E] mt-0.5">
                {isTamil ? 'இளைஞர்களை ஒன்றிணைத்தல்' : 'Bringing Youth Together'}
              </p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2878B9] flex items-center justify-center flex-shrink-0">
              <HeartHandshake className="w-5 h-5 text-[#2878B9]" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-500 uppercase">
                {isTamil ? 'மக்கள் சேவை' : 'Public Service'}
              </h4>
              <p className="text-sm font-extrabold text-[#20223E] mt-0.5">
                {isTamil ? 'சமூகப் பொறுப்புணர்வு' : 'Social Responsibility'}
              </p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#E98A32] flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-5 h-5 text-[#E98A32]" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-500 uppercase">
                {isTamil ? 'மக்கள் குரல்' : 'Community Voice'}
              </h4>
              <p className="text-sm font-extrabold text-[#20223E] mt-0.5">
                {isTamil ? 'தேவைகளுக்காகக் குரல்' : 'Advocating Local Needs'}
              </p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
              <MapPin className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-500 uppercase">
                {isTamil ? 'ஊர் வளர்ச்சி' : 'Local Growth'}
              </h4>
              <p className="text-sm font-extrabold text-[#20223E] mt-0.5">
                {isTamil ? 'மண்ணின் முன்னேற்றம்' : 'Constituency Welfare'}
              </p>
            </div>
          </div>
        </div>

        {/* Call to Action Banner */}
        <div className="bg-[#20223E] text-white rounded-3xl p-6 sm:p-8 text-center border-2 border-[#91BD32] space-y-4">
          <div className="max-w-2xl mx-auto space-y-2">
            <h3 className="text-xl sm:text-2xl font-black text-white">
              {isTamil ? 'கிணத்துக்கடவு இளைஞர் இயக்கத்தில் இணையுங்கள்!' : 'Join the Kinathukadavu Youth Movement!'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-300">
              {isTamil
                ? 'இலவச உறுப்பினர் பதிவு செய்து நமது பகுதிக்கான சமூக நலப் பணிகளில் பங்காற்றிடுங்கள்.'
                : 'Register as a free member and participate in positive community development.'}
            </p>
          </div>

          <div>
            <button
              onClick={onRegisterClick}
              className="px-8 py-3.5 rounded-xl bg-[#91BD32] hover:bg-[#80a82b] text-[#20223E] font-black text-sm sm:text-base inline-flex items-center gap-2 shadow-lg transition-all cursor-pointer"
            >
              <span>{isTamil ? 'இன்றே பதிவு செய்யுங்கள்' : 'Register Now'}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
