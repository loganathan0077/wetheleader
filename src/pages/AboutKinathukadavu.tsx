import React, { useState } from 'react';
import {
  MapPin,
  Building2,
  History,
  Users,
  GraduationCap,
  Sprout,
  HeartPulse,
  Route,
  Sparkles,
  HandHeart,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Globe,
  ShieldCheck,
  Camera
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface AboutKinathukadavuProps {
  onNavigate: (view: string) => void;
}

interface GalleryItem {
  src: string;
  altTa: string;
  altEn: string;
  captionTa: string;
  captionEn: string;
}

const GALLERY_ITEMS: GalleryItem[] = [
  {
    src: '/images/kinathukadavu/hero-kinathukadavu.jpg',
    altTa: 'கிணத்துக்கடவு நகர மற்றும் கிராமப்புற பசுமைத் தோற்றம் – We The Leaders',
    altEn: 'Panoramic view of Kinathukadavu town and surrounding greenery in Coimbatore District',
    captionTa: 'கிணத்துக்கடவு நகரமும் பசுமைச் சூழலும்',
    captionEn: 'Kinathukadavu Town & Green Surroundings'
  },
  {
    src: '/images/kinathukadavu/geography-countryside.jpg',
    altTa: 'கிணத்துக்கடவு சுற்றுவட்டார கிராமப்புற நிலப்பரப்பு மற்றும் மேற்குத் தொடர்ச்சி மலைத் தோற்றம்',
    altEn: 'Representative rural countryside landscape of southern Coimbatore District',
    captionTa: 'புவியியல் மற்றும் கிராமப்புற நிலப்பரப்பு',
    captionEn: 'Geography & Rural Countryside'
  },
  {
    src: '/images/kinathukadavu/agriculture-coconut.jpg',
    altTa: 'கிணத்துக்கடவு தென்னந்தோப்புகள் மற்றும் விவசாய நிலப்பரப்பு',
    altEn: 'Coconut groves and agricultural farmlands representative of Kinathukadavu',
    captionTa: 'தென்னை விவசாயம் மற்றும் வேளாண்மை',
    captionEn: 'Coconut Cultivation & Agriculture'
  },
  {
    src: '/images/kinathukadavu/education-school.jpg',
    altTa: 'கிணத்துக்கடவு பகுதி பள்ளிக்கூடம் மற்றும் கல்விச் சூழல்',
    altEn: 'Representative school campus and educational environment in rural Tamil Nadu',
    captionTa: 'கல்வி மற்றும் அறிவு வளர்ச்சி',
    captionEn: 'Education & Knowledge Development'
  },
  {
    src: '/images/kinathukadavu/infrastructure-roads.jpg',
    altTa: 'கோயம்புத்தூர் - பொள்ளாச்சி சாலை மற்றும் போக்குவரத்து வசதி',
    altEn: 'Regional highway road and transportation connectivity in Tamil Nadu countryside',
    captionTa: 'சாலை மற்றும் போக்குவரத்து கட்டமைப்பு',
    captionEn: 'Roads & Transportation Infrastructure'
  },
  {
    src: '/images/kinathukadavu/culture-temple.jpg',
    altTa: 'கொங்கு மண்டலப் பாரம்பரிய கோயில் மற்றும் பண்பாட்டுச் சூழல்',
    altEn: 'Traditional South Indian temple and cultural heritage in the Kongu region',
    captionTa: 'பண்பாடு மற்றும் பாரம்பரிய வழிபாட்டுத் தலங்கள்',
    captionEn: 'Culture & Heritage Landmarks'
  },
  {
    src: '/community-group.jpg',
    altTa: 'கிணத்துக்கடவு We The Leaders சமூக சேவை மற்றும் மக்கள் பங்கேற்பு',
    altEn: 'We The Leaders community group and public participation in Kinathukadavu',
    captionTa: 'மக்கள் பங்கேற்பும் சமூக ஒற்றுமையும்',
    captionEn: 'Community Life & Public Participation'
  },
  {
    src: '/community-activities.jpg',
    altTa: 'கிணத்துக்கடவு பசுமைப் பாதுகாப்பு மற்றும் எதிர்கால வளர்ச்சிப் பணிகள்',
    altEn: 'Environmental conservation and sustainable community development activities',
    captionTa: 'பசுமைப் பாதுகாப்பு மற்றும் எதிர்கால வளர்ச்சி',
    captionEn: 'Green Environment & Future Development'
  }
];

export const AboutKinathukadavu: React.FC<AboutKinathukadavuProps> = ({ onNavigate }) => {
  const { language, setLanguage } = useLanguage();
  // Default to Tamil if language is not explicitly set, or allow seamless switching
  const [localLang, setLocalLang] = useState<'ta' | 'en'>(language === 'en' ? 'en' : 'ta');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const isTa = localLang === 'ta';

  const handleLanguageSwitch = (lang: 'ta' | 'en') => {
    setLocalLang(lang);
    setLanguage(lang);
  };

  const faqs = isTa
    ? [
        {
          q: 'கிணத்துக்கடவு எந்த மாவட்டத்தில் உள்ளது?',
          a: 'கிணத்துக்கடவு தமிழ்நாட்டின் கோயம்புத்தூர் மாவட்டத்தின் தெற்குப் பகுதியில், கோயம்புத்தூர் மாநகரத்திற்கும் பொள்ளாச்சி நகரத்திற்கும் இடையே அமைந்துள்ளது.'
        },
        {
          q: 'கிணத்துக்கடவு பேரூராட்சிக்கும் ஊராட்சி ஒன்றியத்திற்கும் என்ன வித்தியாசம்?',
          a: 'கிணத்துக்கடவு பேரூராட்சி நகரப் பகுதியின் 15 வார்டுகளையும் (அதிகாரப்பூர்வ அரசு ஆவணங்களின்படி உறுதிப்படுத்தலுக்கு உட்பட்டது), கிணத்துக்கடவு ஊராட்சி ஒன்றியம் சுற்றியுள்ள 34 கிராம ஊராட்சிகளின் கிராமப்புற வளர்ச்சியையும் (சரிபார்ப்புக்கு உட்பட்டது) நிர்வகிக்கிறது.'
        },
        {
          q: 'கிணத்துக்கடவின் முக்கியப் பொருளாதார ஆதாரம் எது?',
          a: 'தென்னை சாகுபடி உள்ளிட்ட விவசாயம், கால்நடை வளர்ப்பு, சிறு மற்றும் குறு தொழில்கள் மற்றும் உள்ளூர் வணிகம் ஆகியவை முக்கியப் பொருளாதார ஆதாரங்களாக உள்ளன.'
        }
      ]
    : [
        {
          q: 'Where is Kinathukadavu located?',
          a: 'Kinathukadavu is located in the southern part of Coimbatore District, Tamil Nadu, situated between Coimbatore city and Pollachi.'
        },
        {
          q: 'What is the difference between Kinathukadavu Town Panchayat and Panchayat Union?',
          a: 'The Town Panchayat governs the urban core (comprising 15 wards, subject to official verification), while the Panchayat Union administers rural development across the surrounding 34 Village Panchayats (subject to official verification).'
        },
        {
          q: 'What are the main economic activities in Kinathukadavu?',
          a: 'Coconut cultivation, agriculture, livestock rearing, small-scale enterprises, and local retail and service businesses form the core of the local economy.'
        }
      ];

  return (
    <div className="min-h-screen bg-[#F9FAF8] text-slate-800">
      {/* HERO SECTION */}
      <section className="relative bg-[#162619] text-white overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="/images/kinathukadavu/hero-kinathukadavu.jpg"
            alt={
              isTa
                ? 'கிணத்துக்கடவு நகர மற்றும் கிராமப்புற பசுமைத் தோற்றம் – We The Leaders'
                : 'Panoramic view of Kinathukadavu town and surrounding greenery in Coimbatore District'
            }
            className="w-full h-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#162619] via-[#162619]/75 to-[#162619]/40" />
        </div>

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-900/80 border border-emerald-500/40 text-emerald-200 text-xs sm:text-sm font-medium">
              <MapPin className="w-4 h-4 text-[#91BD32]" />
              {isTa ? 'கோயம்புத்தூர் மாவட்டம், தமிழ்நாடு' : 'Coimbatore District, Tamil Nadu'}
            </span>

            {/* Language Switch */}
            <div className="inline-flex items-center rounded-lg bg-white/10 backdrop-blur-sm p-1 border border-white/20">
              <button
                type="button"
                onClick={() => handleLanguageSwitch('ta')}
                className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition-colors ${
                  isTa ? 'bg-[#91BD32] text-[#162619]' : 'text-white hover:bg-white/10'
                }`}
              >
                தமிழ்
              </button>
              <button
                type="button"
                onClick={() => handleLanguageSwitch('en')}
                className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition-colors ${
                  !isTa ? 'bg-[#91BD32] text-[#162619]' : 'text-white hover:bg-white/10'
                }`}
              >
                English
              </button>
            </div>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight mb-4">
            {isTa ? 'நமது கிணத்துக்கடவு' : 'About Kinathukadavu'}
          </h1>
          <p className="text-lg sm:text-xl text-emerald-100/90 max-w-3xl leading-relaxed mb-6">
            {isTa
              ? 'கோயம்புத்தூர் மாவட்டத்தின் மண்ணையும், மக்களையும், வரலாற்றையும், வளர்ச்சியையும் அறிந்துகொள்வோம்.'
              : 'Discover the land, people, history and development of Kinathukadavu.'}
          </p>
          <p className="inline-block text-sm sm:text-base font-bold tracking-wide text-[#91BD32] border-l-4 border-[#91BD32] pl-3">
            {isTa
              ? 'நம் மண், நம் மக்கள், நம் பொறுப்பு!'
              : 'Our Land. Our People. Our Responsibility!'}
          </p>
        </div>
      </section>

      {/* MAIN EDITORIAL CONTENT */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-14">
        {/* 1. INTRODUCTION & 2. GEOGRAPHY */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-6">
            <section className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-stone-200/80">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800">
                  <Globe className="w-6 h-6" />
                </div>
                <h2 className="text-2xl font-bold text-[#162619]">
                  {isTa ? '1. நமது கிணத்துக்கடவு – அறிமுகம்' : '1. Introduction to Kinathukadavu'}
                </h2>
              </div>
              <p className="text-slate-700 leading-relaxed mb-4">
                {isTa
                  ? 'தமிழ்நாட்டின் கோயம்புத்தூர் மாவட்டத்தில் அமைந்துள்ள முக்கியமான நகரமும், அதைச் சுற்றியுள்ள வளமான கிராமப்புறப் பகுதியும் கிணத்துக்கடவு ஆகும். கோயம்புத்தூர் மாநகரத்திற்கும் பொள்ளாச்சி நகரத்திற்கும் இடையே அமைந்துள்ள இப்பகுதி, நகர்ப்புற வசதிகளையும் கிராமப்புற வாழ்வியல் பண்புகளையும் ஒருங்கே கொண்ட தனித்துவமான பகுதியாகத் திகழ்கிறது.'
                  : 'Kinathukadavu is an important town and surrounding rural region located in Coimbatore District, Tamil Nadu. Positioned between the metropolitan city of Coimbatore and the major town of Pollachi, Kinathukadavu uniquely blends urban connectivity with traditional rural life.'}
              </p>
              <p className="text-slate-700 leading-relaxed">
                {isTa
                  ? 'தென்னை விவசாயம், சிறு மற்றும் குறு தொழில்கள், கல்வி நிறுவனங்கள், பாரம்பரிய வழிபாட்டுத் தலங்கள் எனப் பன்முக அடையாளங்களைக் கொண்ட கிணத்துக்கடவு, கோயம்புத்தூர் மாவட்டத்தின் தெற்குப் பகுதி வளர்ச்சியில் முக்கியப் பங்கு வகிக்கிறது. உழைப்பும் விருந்தோம்பலும் மிக்க இப்பகுதி மக்களின் சமூக ஒற்றுமையும், உள்ளூர் அடையாளமும் கிணத்துக்கடவிற்குத் தனிச்சிறப்பைத் தருகின்றன.'
                  : 'Known for coconut cultivation, small-scale enterprises, educational access, and cultural heritage, Kinathukadavu plays a meaningful role in the southern corridor of Coimbatore District. The warmth, hospitality, and community spirit of its residents define the local identity of this growing region.'}
              </p>
            </section>

            <section className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-stone-200/80">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800">
                  <MapPin className="w-6 h-6" />
                </div>
                <h2 className="text-2xl font-bold text-[#162619]">
                  {isTa ? '2. புவியியல் மற்றும் அமைவிடம்' : '2. Geography and Location'}
                </h2>
              </div>
              <p className="text-slate-700 leading-relaxed mb-3">
                {isTa
                  ? 'கிணத்துக்கடவு, கோயம்புத்தூர் மாவட்டத்தின் தெற்குப் பகுதியில் அமைந்துள்ளது. வடக்கில் கோயம்புத்தூர் மாநகரமும், தெற்கில் பொள்ளாச்சி நகரமும் இப்பகுதிக்கு அருகிலுள்ள முக்கிய நகரங்களாகும். முக்கிய நெடுஞ்சாலைகள் வழியாகக் கோயம்புத்தூர், பொள்ளாச்சி மற்றும் அருகிலுள்ள பிற பகுதிகளுடன் கிணத்துக்கடவு நேரடியாக இணைக்கப்பட்டுள்ளது.'
                  : 'Kinathukadavu is situated in the southern part of Coimbatore District, flanked by Coimbatore city to the north and Pollachi to the south. Well-connected by major highway corridors, the town serves as a transit and commercial link between these urban centers and surrounding villages.'}
              </p>
              <p className="text-slate-700 leading-relaxed">
                {isTa
                  ? 'இப்பகுதியின் நிலப்பரப்பு பெரும்பாலும் சமவெளியாகவும், விவசாயத்திற்கு ஏற்ற செம்மண் மற்றும் கரிசல் மண் கலந்ததாகவும் உள்ளது. நகரப் பகுதியைச் சுற்றிப் பசுமையான தென்னந்தோப்புகள், விவசாய நிலங்கள் மற்றும் சிறிய கிராமங்கள் பரவியுள்ளன.'
                  : 'The landscape is predominantly plain terrain with fertile red and black soil suited for agriculture. Surrounding the town center are expansive coconut groves, farmlands, and rural settlements.'}
              </p>
            </section>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-stone-200/80">
              <img
                src="/images/kinathukadavu/geography-countryside.jpg"
                alt={
                  isTa
                    ? 'கிணத்துக்கடவு சுற்றுவட்டார கிராமப்புற நிலப்பரப்பு'
                    : 'Representative rural countryside landscape of southern Coimbatore District'
                }
                loading="lazy"
                className="w-full h-72 sm:h-80 object-cover"
              />
              <div className="p-5">
                <p className="text-sm font-semibold text-[#162619]">
                  {isTa ? 'புவியியல் மற்றும் கிராமப்புறச் சூழல்' : 'Geography & Rural Landscape'}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {isTa
                    ? 'தெற்கு கோயம்புத்தூர் மாவட்டத்தின் வளமான வேளாண் நிலப்பரப்பைப் பிரதிபலிக்கும் காட்சி.'
                    : 'Representative view of the fertile agrarian landscape of southern Coimbatore District.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 3. LOCAL ADMINISTRATION STRUCTURE */}
        <section className="bg-emerald-950 text-white rounded-3xl p-6 sm:p-10 shadow-md">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2.5 rounded-xl bg-emerald-800/80 text-[#91BD32]">
              <Building2 className="w-6 h-6" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold">
              {isTa ? '3. உள்ளாட்சி நிர்வாக அமைப்பு' : '3. Local Administration Structure'}
            </h2>
          </div>
          <p className="text-emerald-100/90 mb-8 max-w-3xl leading-relaxed">
            {isTa
              ? 'கிணத்துக்கடவு பகுதியின் உள்ளாட்சி நிர்வாகம், நகர்ப்புறம் மற்றும் கிராமப்புறம் என இரண்டு தனித்தனி நிர்வாக அமைப்புகளின் கீழ் செயல்படுகிறது.'
              : 'Local governance in Kinathukadavu operates through two distinct administrative bodies for urban and rural areas.'}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/15">
              <h3 className="text-xl font-bold text-[#91BD32] mb-2">
                {isTa ? 'கிணத்துக்கடவு பேரூராட்சி' : 'Kinathukadavu Town Panchayat'}
              </h3>
              <p className="text-sm font-semibold text-emerald-200 mb-3">
                {isTa
                  ? '15 வார்டுகள் (சமீபத்திய அதிகாரப்பூர்வ அரசு ஆவணங்களின்படி உறுதிப்படுத்தலுக்கு உட்பட்டது)'
                  : '15 Wards (subject to verification against the latest official records)'}
              </p>
              <p className="text-emerald-50/90 text-sm leading-relaxed">
                {isTa
                  ? 'கிணத்துக்கடவு நகரப் பகுதியின் குடிமைப் பணிகளை நிர்வகிக்கிறது. குடிநீர் விநியோகம், தெருவிளக்குகள், கழிவுநீர் வடிகால், திடக்கழிவு மேலாண்மை, உள்ளூர் சாலைகள் பராமரிப்பு மற்றும் பொதுச் சுகாதாரம் ஆகியவை இதன் முக்கியப் பொறுப்புகளாகும்.'
                  : 'Governs the urban core of Kinathukadavu. Responsible for drinking water supply, street lighting, drainage, solid waste management, local road maintenance, and public sanitation.'}
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/15">
              <h3 className="text-xl font-bold text-[#91BD32] mb-2">
                {isTa ? 'கிணத்துக்கடவு ஊராட்சி ஒன்றியம்' : 'Kinathukadavu Panchayat Union (Block)'}
              </h3>
              <p className="text-sm font-semibold text-emerald-200 mb-3">
                {isTa
                  ? '34 கிராம ஊராட்சிகள் (அதிகாரப்பூர்வ அரசுப் பதிவுகளின்படி சரிபார்ப்புக்கு உட்பட்டது)'
                  : '34 Village Panchayats (subject to official verification)'}
              </p>
              <p className="text-emerald-50/90 text-sm leading-relaxed">
                {isTa
                  ? 'நகரப் பகுதியைத் தவிர்த்து சுற்றியுள்ள கிராமப்புறப் பகுதிகளின் வளர்ச்சியை நிர்வகிக்கிறது. கிராமப்புறச் சாலைகள், குடிநீர் வசதி, கிராம அளவிலான அடிப்படைக் கட்டமைப்பு மற்றும் ஊரக வளர்ச்சிப் பணிகளை ஒருங்கிணைக்கிறது.'
                  : 'Administers the surrounding rural region. Coordinates rural development, village roads, rural water supply, local infrastructure, and community welfare programmes across the block.'}
              </p>
            </div>
          </div>
        </section>

        {/* 4. HISTORY & 5. POPULATION */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <section className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-stone-200/80">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 rounded-xl bg-amber-50 text-amber-800">
                <History className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-[#162619]">
                {isTa ? '4. கிணத்துக்கடவின் வரலாறு' : '4. History of Kinathukadavu'}
              </h2>
            </div>
            <p className="text-slate-700 leading-relaxed mb-3">
              {isTa
                ? 'கிணத்துக்கடவு பகுதி நீண்ட காலமாகக் கொங்கு மண்டலத்தின் சமூக, வேளாண் மற்றும் பண்பாட்டு வரலாற்றோடு இணைந்து வளர்ந்துள்ள பகுதியாகும். இப்பகுதியில் உள்ள பழமையான வழிபாட்டுத் தலங்களும், பாரம்பரிய ஊர் அமைப்புகளும் இதன் தொன்மைக்குச் சான்றாக விளங்குகின்றன.'
                : 'Kinathukadavu shares a long-standing connection with the social, agrarian, and cultural history of the Kongu region. Ancient places of worship and traditional village settlements across the area reflect its historical roots.'}
            </p>
            <p className="text-slate-700 leading-relaxed">
              {isTa
                ? '"கிணத்துக்கடவு" என்ற பெயர் உருவானதற்கான துல்லியமான வரலாற்றுப் பின்னணி குறித்துப் பல்வேறு வாய்மொழித் தகவல்கள் நிலவினாலும், அதன் ஆவணப்படுத்தப்பட்ட தோற்றம் குறித்து மேலும் முறையான வரலாற்று ஆய்வுகள் தேவைப்படுகின்றன. காலப்போக்கில் போக்குவரத்து மற்றும் வணிகத் தொடர்புகள் அதிகரித்ததால், வேளாண் கிராமமாக இருந்த இப்பகுதி இன்று வளர்ந்து வரும் நகர்ப்புற மையமாக மாற்றம் கண்டுள்ளது.'
                : 'While various local accounts exist regarding the origin and meaning of the name "Kinathukadavu," its documented etymology requires further formal historical research. Over the decades, improved road connectivity and regional trade have transformed it into a developing semi-urban hub.'}
            </p>
          </section>

          <section className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-stone-200/80">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 rounded-xl bg-amber-50 text-amber-800">
                <Users className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-[#162619]">
                {isTa ? '5. மக்கள் தொகை மற்றும் சமூக அமைப்பு' : '5. Population and Social Structure'}
              </h2>
            </div>
            <p className="text-slate-700 leading-relaxed mb-3">
              {isTa
                ? 'இந்திய மக்கள் தொகை கணக்கெடுப்பு (2011) தரவுகளின்படி, கிணத்துக்கடவு பேரூராட்சிப் பகுதியில் 8,653 பேர் வசித்து வந்தனர்; இதில் ஆண்கள் 4,303 பேரும், பெண்கள் 4,350 பேரும் அடங்குவர் (ஆதாரம்: இந்திய மக்கள் தொகை கணக்கெடுப்பு 2011).'
                : 'According to the Census of India (2011), Kinathukadavu Town Panchayat had a recorded population of 8,653, comprising 4,303 males and 4,350 females (Source: Census of India, 2011).'}
            </p>
            <p className="text-slate-700 leading-relaxed">
              {isTa
                ? 'கிராமப்புறப் பகுதிகளில் விவசாயம் சார்ந்த குடும்பங்களும், நகர்ப்புறப் பகுதிகளில் வணிகம், சேவைத் துறை மற்றும் கல்வி சார்ந்த குடும்பங்களும் வசிக்கின்றன. 2011 கணக்கெடுப்பின்படி சராசரி எழுத்தறிவு விகிதம் ஆண்-பெண் கல்வி வளர்ச்சியில் முன்னேற்றம் கொண்டதாகப் பதிவாகியுள்ளது.'
                : 'Rural households primarily depend on agriculture and allied activities, while urban households are engaged in trade, services, and education. The 2011 Census also recorded steady literacy levels in the Town Panchayat, reflecting growing educational awareness.'}
            </p>
          </section>
        </div>

        {/* 6. EDUCATION & 7. AGRICULTURE */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <section className="bg-white rounded-2xl overflow-hidden shadow-sm border border-stone-200/80 flex flex-col">
            <img
              src="/images/kinathukadavu/education-school.jpg"
              alt={
                isTa
                  ? 'கிணத்துக்கடவு பகுதி பள்ளிக்கூடம் மற்றும் கல்விச் சூழல்'
                  : 'Representative school campus and educational environment in rural Tamil Nadu'
              }
              loading="lazy"
              className="w-full h-56 object-cover"
            />
            <div className="p-6 sm:p-8 flex-1">
              <div className="flex items-center gap-3 mb-3">
                <GraduationCap className="w-6 h-6 text-emerald-700" />
                <h2 className="text-xl sm:text-2xl font-bold text-[#162619]">
                  {isTa ? '6. கல்வி மற்றும் அறிவு வளர்ச்சி' : '6. Education and Knowledge Development'}
                </h2>
              </div>
              <p className="text-slate-700 leading-relaxed text-sm sm:text-base">
                {isTa
                  ? 'கிணத்துக்கடவு மற்றும் அதன் சுற்றுவட்டாரப் பகுதிகளில் அரசுப் பள்ளிகள், அரசு உதவி பெறும் பள்ளிகள் மற்றும் தனியார் பள்ளிகள் செயல்பட்டு வருகின்றன. ஆரம்பக் கல்வி முதல் மேல்நிலைக் கல்வி வரை பள்ளிக் கல்வி வசதிகள் கிடைக்கின்றன. உயர்கல்வி மற்றும் தொழில்நுட்பக் கல்விக்காக மாணவர்கள் கோயம்புத்தூர் மற்றும் பொள்ளாச்சி நகரங்களில் உள்ள கல்லூரிகளை நாடுகின்றனர்.'
                  : 'Kinathukadavu and its neighbouring villages are served by government, government-aided, and private schools offering primary through higher secondary education. For higher education and technical training, students access nearby colleges as well as institutions in Coimbatore and Pollachi.'}
              </p>
            </div>
          </section>

          <section className="bg-white rounded-2xl overflow-hidden shadow-sm border border-stone-200/80 flex flex-col">
            <img
              src="/images/kinathukadavu/agriculture-coconut.jpg"
              alt={
                isTa
                  ? 'கிணத்துக்கடவு தென்னந்தோப்புகள் மற்றும் விவசாய நிலப்பரப்பு'
                  : 'Coconut groves and agricultural farmlands representative of Kinathukadavu'
              }
              loading="lazy"
              className="w-full h-56 object-cover"
            />
            <div className="p-6 sm:p-8 flex-1">
              <div className="flex items-center gap-3 mb-3">
                <Sprout className="w-6 h-6 text-emerald-700" />
                <h2 className="text-xl sm:text-2xl font-bold text-[#162619]">
                  {isTa ? '7. விவசாயம் மற்றும் உள்ளூர் பொருளாதாரம்' : '7. Agriculture and Local Economy'}
                </h2>
              </div>
              <p className="text-slate-700 leading-relaxed text-sm sm:text-base">
                {isTa
                  ? 'கிணத்துக்கடவின் உள்ளூர் பொருளாதாரத்தில் தென்னை சாகுபடி முக்கியப் பங்கு வகிக்கிறது. தோட்டக்கலைப் பயிர்கள், கால்நடை வளர்ப்பு, சிறு மற்றும் குறு தொழில்கள், போக்குவரத்து மற்றும் உள்ளூர் வணிக நிறுவனங்கள் பொருளாதாரத்தை இயக்குகின்றன. நீர்நிலை மேலாண்மை மற்றும் விளைபொருட்களுக்கான நியாயமான விலை ஆகியவை முக்கியத் தேவைகளாக உள்ளன.'
                  : 'Agriculture forms the backbone of Kinathukadavu’s rural economy, with coconut cultivation being prominent alongside horticulture and livestock rearing. Small enterprises, transport, and local markets drive town commerce, while sustainable water management remains key for farmers.'}
              </p>
            </div>
          </section>
        </div>

        {/* 8. HEALTHCARE & 9. INFRASTRUCTURE */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <section className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-stone-200/80">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700">
                <HeartPulse className="w-6 h-6" />
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#162619]">
                {isTa ? '8. மருத்துவம் மற்றும் பொது சுகாதாரம்' : '8. Healthcare and Public Health'}
              </h2>
            </div>
            <p className="text-slate-700 leading-relaxed">
              {isTa
                ? 'மக்களின் அடிப்படை மருத்துவத் தேவைகளைப் பூர்த்தி செய்ய அரசு ஆரம்ப சுகாதார நிலையங்கள், துணை சுகாதார நிலையங்கள் மற்றும் தனியார் மருத்துவமனைகள் செயல்பட்டு வருகின்றன. தாய்-சேய் நலன், தடுப்பூசித் திட்டங்கள் மற்றும் பொது சுகாதார விழிப்புணர்வு ஆகியவை அரசு சுகாதார அமைப்புகள் மூலம் மேற்கொள்ளப்படுகின்றன. சிறப்பு மருத்துவ சிகிச்சைகளுக்குக் கோயம்புத்தூர் மற்றும் பொள்ளாச்சி மருத்துவமனைகள் பயன்படுகின்றன.'
                : 'Public healthcare needs are served by Government Primary Health Centres (PHCs), health sub-centres, and private clinics. Maternal and child healthcare, immunization drives, and public health awareness are delivered through the public health network, with specialized care available in Coimbatore and Pollachi.'}
            </p>
          </section>

          <section className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-stone-200/80">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 rounded-xl bg-sky-50 text-sky-700">
                <Route className="w-6 h-6" />
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#162619]">
                {isTa ? '9. அடிப்படை வசதிகள் மற்றும் போக்குவரத்து' : '9. Infrastructure and Transportation'}
              </h2>
            </div>
            <p className="text-slate-700 leading-relaxed">
              {isTa
                ? 'கோயம்புத்தூர் - பொள்ளாச்சி முக்கியச் சாலையில் அமைந்திருப்பதால் சிறந்த சாலை மற்றும் பேருந்து போக்குவரத்து வசதியைப் பெற்றுள்ளது. குடிநீர், மின்சாரம், தெருவிளக்குகள், வடிகால், திடக்கழிவு மேலாண்மை மற்றும் டிஜிட்டல் இணைய இணைப்பு ஆகியவை அன்றாட வாழ்க்கைக்கு ஆதாரமாக உள்ளன.'
                : 'Located along the Coimbatore–Pollachi corridor, Kinathukadavu benefits from regular road and bus connectivity. Essential civic infrastructure—including drinking water, electricity, drainage, waste management, and digital connectivity—supports daily life.'}
            </p>
          </section>
        </div>

        {/* 10. CULTURE & 11. YOUTH & WOMEN */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <section className="bg-white rounded-2xl overflow-hidden shadow-sm border border-stone-200/80 flex flex-col">
            <img
              src="/images/kinathukadavu/culture-temple.jpg"
              alt={
                isTa
                  ? 'கொங்கு மண்டலப் பாரம்பரிய கோயில் மற்றும் பண்பாட்டுச் சூழல்'
                  : 'Traditional South Indian temple and cultural heritage in the Kongu region'
              }
              loading="lazy"
              className="w-full h-56 object-cover"
            />
            <div className="p-6 sm:p-8 flex-1">
              <div className="flex items-center gap-3 mb-3">
                <Sparkles className="w-6 h-6 text-amber-600" />
                <h2 className="text-xl sm:text-2xl font-bold text-[#162619]">
                  {isTa ? '10. பண்பாடு, பாரம்பரியம் மற்றும் மக்கள் வாழ்க்கை' : '10. Culture, Heritage, and Community Life'}
                </h2>
              </div>
              <p className="text-slate-700 leading-relaxed text-sm sm:text-base">
                {isTa
                  ? 'கிணத்துக்கடவு மக்கள் பாரம்பரியப் பண்பாட்டையும் நவீன வாழ்க்கை முறையையும் சமநிலையோடு பின்பற்றுகின்றனர். பழமையான கோயில்களில் நடைபெறும் திருவிழாக்கள், பொங்கல் மற்றும் தமிழ் புத்தாண்டு கொண்டாட்டங்கள் சமூக நல்லிணக்கத்தையும் விருந்தோம்பலையும் வெளிப்படுத்துகின்றன.'
                  : 'The people of Kinathukadavu balance traditional values with modern aspirations. Local temple festivals, Pongal, and Tamil New Year celebrations bring communities together in a spirit of harmony, hospitality, and shared heritage.'}
              </p>
            </div>
          </section>

          <section className="bg-white rounded-2xl overflow-hidden shadow-sm border border-stone-200/80 flex flex-col">
            <img
              src="/community-group.jpg"
              alt={
                isTa
                  ? 'கிணத்துக்கடவு We The Leaders சமூக சேவை மற்றும் மக்கள் பங்கேற்பு'
                  : 'We The Leaders community group and public participation in Kinathukadavu'
              }
              loading="lazy"
              className="w-full h-56 object-cover"
            />
            <div className="p-6 sm:p-8 flex-1">
              <div className="flex items-center gap-3 mb-3">
                <HandHeart className="w-6 h-6 text-emerald-700" />
                <h2 className="text-xl sm:text-2xl font-bold text-[#162619]">
                  {isTa ? '11. இளைஞர்கள், பெண்கள் மற்றும் சமூக முன்னேற்றம்' : '11. Youth, Women, and Social Progress'}
                </h2>
              </div>
              <p className="text-slate-700 leading-relaxed text-sm sm:text-base">
                {isTa
                  ? 'மகளிர் சுயஉதவிக் குழுக்கள் பெண்களின் பொருளாதாரத் தற்சார்பிற்குப் பெரிதும் துணை நிற்கின்றன. இளைஞர்களுக்குத் தொழில்நுட்பத் திறன் மேம்பாடு, வேலைவாய்ப்பு வழிகாட்டல், விளையாட்டு மற்றும் கல்வி உதவி ஆகியவை சமூக முன்னேற்றத்திற்கு உதவுகின்றன.'
                  : "Women's Self-Help Groups (SHGs) contribute significantly to financial independence and micro-entrepreneurship. Vocational training, employment guidance, sports, and educational support for youth strengthen inclusive community development."}
              </p>
            </div>
          </section>
        </div>

        {/* 12. FUTURE DEVELOPMENT & 13. COMMUNITY PARTICIPATION */}
        <section className="bg-stone-100 rounded-3xl p-6 sm:p-10 border border-stone-200">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <TrendingUp className="w-6 h-6 text-emerald-800" />
                  <h2 className="text-2xl font-bold text-[#162619]">
                    {isTa ? '12. கிணத்துக்கடவின் எதிர்கால வளர்ச்சி' : '12. Future Development of Kinathukadavu'}
                  </h2>
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm sm:text-base text-slate-700">
                  {(isTa
                    ? [
                        'தரமான கல்வி மற்றும் திறன் மேம்பாடு',
                        'மேம்படுத்தப்பட்ட மருத்துவ வசதிகள்',
                        'மழைநீர் சேகரிப்பு மற்றும் நீர் மேலாண்மை',
                        'நவீன வேளாண்மை மற்றும் மதிப்புக்கூட்டுத் தொழில்கள்',
                        'பாதுகாப்பான சாலைகள் மற்றும் போக்குவரத்து',
                        'சுற்றுச்சூழல் மற்றும் பசுமைப் பாதுகாப்பு'
                      ]
                    : [
                        'Quality education and skill development',
                        'Upgraded healthcare and emergency care',
                        'Rainwater harvesting & water conservation',
                        'Modern agriculture & agro-industries',
                        'Safer roads and public transport',
                        'Environmental protection & green cover'
                      ]
                  ).map((item, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-stone-300">
                <h2 className="text-2xl font-bold text-[#162619] mb-2">
                  {isTa ? '13. மக்களின் பங்களிப்பு' : '13. Community Participation'}
                </h2>
                <p className="text-slate-700 leading-relaxed mb-4">
                  {isTa
                    ? 'பொதுமக்கள், மாணவர்கள், விவசாயிகள், வணிகர்கள் மற்றும் தன்னார்வலர்கள் ஒன்றிணைந்து செயல்படுவதன் மூலம் வளமான சமுதாயத்தை உருவாக்க முடியும். We The Leaders அமைப்பு, கிணத்துக்கடவின் மண், மக்கள் மற்றும் வளர்ச்சியை ஆவணப்படுத்தி வருகிறது.'
                    : 'Residents, students, farmers, business owners, and volunteers working together can build a cleaner, safer, and more prosperous Kinathukadavu. We The Leaders is committed to documenting our land, people, and progress.'}
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('register')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#162619] text-white font-semibold text-sm hover:bg-emerald-900 transition-colors"
                  >
                    {isTa ? 'உறுப்பினராக இணையுங்கள்' : 'Join as a Member'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('complaints')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#162619] border border-stone-300 font-semibold text-sm hover:bg-stone-50 transition-colors"
                  >
                    {isTa ? 'பொதுமக்கள் குறைதீர்' : 'Public Grievances'}
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <img
                src="/community-activities.jpg"
                alt={
                  isTa
                    ? 'கிணத்துக்கடவு பசுமைப் பாதுகாப்பு மற்றும் எதிர்கால வளர்ச்சிப் பணிகள்'
                    : 'Environmental conservation and sustainable community development activities'
                }
                loading="lazy"
                className="w-full h-72 object-cover rounded-2xl shadow-sm"
              />
            </div>
          </div>
        </section>

        {/* PHOTO GALLERY */}
        <section>
          <div className="flex items-center gap-3 mb-6">
            <Camera className="w-6 h-6 text-emerald-800" />
            <h2 className="text-2xl font-bold text-[#162619]">
              {isTa ? 'புகைப்படத் தொகுப்பு' : 'Photo Gallery'}
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {GALLERY_ITEMS.map((item, idx) => (
              <figure
                key={idx}
                className="bg-white rounded-xl overflow-hidden shadow-sm border border-stone-200/80 group"
              >
                <div className="overflow-hidden h-44">
                  <img
                    src={item.src}
                    alt={isTa ? item.altTa : item.altEn}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <figcaption className="p-3 text-xs sm:text-sm font-medium text-slate-700">
                  {isTa ? item.captionTa : item.captionEn}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* FAQs */}
        <section className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-stone-200/80">
          <h2 className="text-2xl font-bold text-[#162619] mb-6">
            {isTa ? 'அடிக்கடி கேட்கப்படும் கேள்விகள் (FAQ)' : 'Frequently Asked Questions'}
          </h2>
          <div className="space-y-3">
            {faqs.map((faq, idx) => (
              <div key={idx} className="border border-stone-200 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full flex items-center justify-between p-4 text-left font-semibold text-[#162619] hover:bg-stone-50 transition-colors"
                >
                  <span>{faq.q}</span>
                  {openFaq === idx ? (
                    <ChevronUp className="w-5 h-5 text-emerald-700 shrink-0" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
                  )}
                </button>
                {openFaq === idx && (
                  <div className="px-4 pb-4 text-sm text-slate-600 leading-relaxed border-t border-stone-100 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};
