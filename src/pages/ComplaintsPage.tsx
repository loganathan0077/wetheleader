import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  COMPLAINT_CATEGORIES,
  ComplaintFormData,
  ComplaintSubmissionResult,
  ComplaintVillage,
  getComplaintStatusMeta,
} from '../types/complaint';
import {
  complaintService,
  isValidIndianMobile,
  MAX_PHOTOS_PER_COMPLAINT,
  MAX_VIDEOS_PER_COMPLAINT,
} from '../services/complaintService';
import {
  compressImage,
  compressVideo,
  formatFileSize,
  SUPPORTED_IMAGE_TYPES,
  SUPPORTED_VIDEO_TYPES,
} from '../utils/mediaCompression';
import {
  Megaphone,
  FilePlus2,
  SearchCheck,
  Activity,
  Users,
  AlertTriangle,
  ShieldCheck,
  Upload,
  X,
  CheckCircle2,
  Copy,
  Check,
  Home,
  ArrowRight,
  Loader2,
  MapPin,
  Phone,
  User,
  FileText,
  Image as ImageIcon,
  Film,
  Info,
  RefreshCw,
} from 'lucide-react';

interface ComplaintsPageProps {
  onTrackClick: (prefillNumber?: string, prefillMobile?: string) => void;
  onHomeClick: () => void;
  onPrivacyClick: () => void;
}

const INITIAL_FORM: ComplaintFormData = {
  full_name: '',
  mobile_number: '',
  email: '',
  village: '',
  other_village: '',
  ward_number: '',
  street_area: '',
  category: '',
  title: '',
  description: '',
  problem_location: '',
  landmark: '',
  privacy_consent: false,
};

export const ComplaintsPage: React.FC<ComplaintsPageProps> = ({
  onTrackClick,
  onHomeClick,
  onPrivacyClick,
}) => {
  const { language } = useLanguage();
  const isTamil = language === 'ta';

  const [villages, setVillages] = useState<ComplaintVillage[]>([]);
  const [formData, setFormData] = useState<ComplaintFormData>(INITIAL_FORM);
  interface AttachmentItem {
    id: string;
    kind: 'photo' | 'video';
    file: File | null;
    originalName: string;
    status: 'compressing' | 'done' | 'error';
    progress: number;
    previewUrl?: string;
    error?: string;
  }

  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const replaceTargetIdRef = useRef<string | null>(null);
  const files = attachments
    .filter((a): a is AttachmentItem & { file: File } => a.status === 'done' && a.file !== null)
    .map((a) => a.file);
  const [honeypot, setHoneypot] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<ComplaintSubmissionResult | null>(null);
  const [submittedMobile, setSubmittedMobile] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const submittingRef = useRef(false);
  const formSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    complaintService.getActiveVillages().then(setVillages).catch(() => {});
  }, []);

  const scrollToForm = () => {
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleFieldChange = (
    field: keyof ComplaintFormData,
    value: string | boolean
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (submitError) setSubmitError(null);
  };

  const processAndAddFiles = async (selected: File[], replaceId?: string) => {
    let photoCount = attachments.filter((a) => a.kind === 'photo' && a.id !== replaceId).length;
    let videoCount = attachments.filter((a) => a.kind === 'video' && a.id !== replaceId).length;
    let fileErr = '';

    const toProcess: { id: string; kind: 'photo' | 'video'; raw: File }[] = [];

    for (const file of selected) {
      const isImage = SUPPORTED_IMAGE_TYPES.includes(file.type);
      const isVideo = SUPPORTED_VIDEO_TYPES.includes(file.type);

      if (!isImage && !isVideo) {
        fileErr = isTamil
          ? `${file.name}: ஆதரிக்கப்படாத கோப்பு வகை. (JPG, PNG, WebP, MP4, MOV மட்டும்).`
          : `${file.name}: Unsupported file type. Allowed: JPG, PNG, WebP, MP4, MOV.`;
        break;
      }

      if (isImage) {
        if (photoCount >= MAX_PHOTOS_PER_COMPLAINT) {
          fileErr = isTamil
            ? `அதிகபட்சம் ${MAX_PHOTOS_PER_COMPLAINT} புகைப்படங்கள் மட்டுமே இணைக்க முடியும்.`
            : `Maximum ${MAX_PHOTOS_PER_COMPLAINT} photos allowed.`;
          break;
        }
        photoCount += 1;
      } else {
        if (videoCount >= MAX_VIDEOS_PER_COMPLAINT) {
          fileErr = isTamil
            ? 'ஒரு வீடியோ மட்டுமே இணைக்க முடியும்.'
            : 'Only 1 video is allowed per complaint.';
          break;
        }
        videoCount += 1;
      }

      toProcess.push({
        id: replaceId || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        kind: isImage ? 'photo' : 'video',
        raw: file,
      });
    }

    if (fileErr) {
      setErrors((prev) => ({ ...prev, files: fileErr }));
    } else {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.files;
        return next;
      });
    }

    if (!toProcess.length) return;

    // Add placeholders in compressing state
    setAttachments((prev) => {
      const base = replaceId
        ? prev.filter((a) => {
            if (a.id === replaceId && a.previewUrl) URL.revokeObjectURL(a.previewUrl);
            return a.id !== replaceId;
          })
        : prev;
      return [
        ...base,
        ...toProcess.map((item) => ({
          id: item.id,
          kind: item.kind,
          file: null,
          originalName: item.raw.name,
          status: 'compressing' as const,
          progress: 5,
        })),
      ];
    });

    // Process sequentially to avoid memory spikes on mobile
    for (const item of toProcess) {
      try {
        const onProgress = (pct: number) => {
          setAttachments((prev) =>
            prev.map((a) => (a.id === item.id ? { ...a, progress: pct } : a))
          );
        };
        const compressed =
          item.kind === 'photo'
            ? await compressImage(item.raw, onProgress)
            : await compressVideo(item.raw, onProgress);

        const previewUrl = URL.createObjectURL(compressed);
        setAttachments((prev) =>
          prev.map((a) =>
            a.id === item.id
              ? {
                  ...a,
                  file: compressed,
                  status: 'done',
                  progress: 100,
                  previewUrl,
                  error: undefined,
                }
              : a
          )
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Compression failed';
        setAttachments((prev) =>
          prev.map((a) =>
            a.id === item.id
              ? { ...a, status: 'error', progress: 0, error: msg }
              : a
          )
        );
      }
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    e.target.value = '';
    if (!selected.length) return;
    void processAndAddFiles(selected);
  };

  const handleReplaceClick = (id: string) => {
    replaceTargetIdRef.current = id;
    replaceInputRef.current?.click();
  };

  const handleReplaceFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    e.target.value = '';
    const targetId = replaceTargetIdRef.current;
    replaceTargetIdRef.current = null;
    if (!selected.length || !targetId) return;
    void processAndAddFiles([selected[0]], targetId);
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => {
      const target = prev.find((a) => a.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((a) => a.id !== id);
    });
  };

  const validateForm = (): boolean => {
    const nextErrors: Record<string, string> = {};

    if (!formData.full_name.trim() || formData.full_name.trim().length < 2) {
      nextErrors.full_name = isTamil
        ? 'தயவுசெய்து உங்கள் முழுப் பெயரை உள்ளிடவும்.'
        : 'Please enter your full name (min 2 characters).';
    }

    if (!isValidIndianMobile(formData.mobile_number)) {
      nextErrors.mobile_number = isTamil
        ? 'சரியான 10 இலக்க இந்திய கைபேசி எண்ணை உள்ளிடவும் (உதா: 9842100000).'
        : 'Please enter a valid 10-digit Indian mobile number.';
    }

    if (formData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      nextErrors.email = isTamil
        ? 'சரியான மின்னஞ்சல் முகவரியை உள்ளிடவும்.'
        : 'Please enter a valid email address.';
    }

    if (!formData.village) {
      nextErrors.village = isTamil
        ? 'ஊர் / கிராமத்தைத் தேர்ந்தெடுக்கவும்.'
        : 'Please select your Village / Town.';
    } else if (formData.village === '__OTHER__' && !formData.other_village.trim()) {
      nextErrors.other_village = isTamil
        ? 'உங்கள் ஊர் / கிராமத்தின் பெயரை உள்ளிடவும்.'
        : 'Please enter your Village / Town name.';
    }

    if (!formData.street_area.trim() || formData.street_area.trim().length < 2) {
      nextErrors.street_area = isTamil
        ? 'தெரு / பகுதி விவரத்தை உள்ளிடவும்.'
        : 'Please enter your Street / Area.';
    }

    if (!formData.category) {
      nextErrors.category = isTamil
        ? 'புகார் வகையைத் தேர்ந்தெடுக்கவும்.'
        : 'Please select a complaint category.';
    }

    if (!formData.title.trim() || formData.title.trim().length < 4) {
      nextErrors.title = isTamil
        ? 'புகாரின் தலைப்பை உள்ளிடவும் (குறைந்தது 4 எழுத்துக்கள்).'
        : 'Please enter a complaint title (min 4 characters).';
    }

    if (!formData.description.trim() || formData.description.trim().length < 10) {
      nextErrors.description = isTamil
        ? 'புகாரின் முழு விவரத்தை உள்ளிடவும் (குறைந்தது 10 எழுத்துக்கள்).'
        : 'Please provide a detailed description (min 10 characters).';
    }

    if (!formData.privacy_consent) {
      nextErrors.privacy_consent = isTamil
        ? 'தொடர, உறுதிமொழிப் பெட்டியைத் தேர்ந்தெடுக்கவும்.'
        : 'You must accept the consent declaration to submit.';
    }

    setErrors(nextErrors);

    const fieldOrder = [
      'full_name',
      'mobile_number',
      'email',
      'village',
      'other_village',
      'street_area',
      'category',
      'title',
      'description',
      'privacy_consent',
    ];
    const firstErrorKey = fieldOrder.find((key) => Boolean(nextErrors[key]));
    if (firstErrorKey) {
      requestAnimationFrame(() => {
        const el =
          document.getElementById(`complaint-field-${firstErrorKey}`) ||
          document.getElementById(firstErrorKey);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setTimeout(() => {
            el.focus({ preventScroll: true });
          }, 250);
        }
      });
    }

    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || isSubmitting) return;

    // Anti-spam honeypot check
    if (honeypot.trim() !== '') {
      return;
    }

    if (!validateForm()) {
      setSubmitError(
        isTamil
          ? 'சிவப்பு நிறத்தில் காட்டப்பட்டுள்ள கட்டாய விவரங்களைச் சரிபார்க்கவும்.'
          : 'Please fix the highlighted validation errors before submitting.'
      );
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const res = await complaintService.submitComplaint(formData, files);
      if (res.success && res.data) {
        setSubmittedMobile(formData.mobile_number);
        setSubmissionResult(res.data);
        setFormData(INITIAL_FORM);
        attachments.forEach((a) => {
          if (a.previewUrl) URL.revokeObjectURL(a.previewUrl);
        });
        setAttachments([]);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setSubmitError(
          res.error ||
            (isTamil
              ? 'புகாரைச் சமர்ப்பிப்பதில் பிழை ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்.'
              : 'Failed to submit complaint. Please try again.')
        );
      }
    } catch (err: any) {
      setSubmitError(err?.message || 'Unexpected error during submission.');
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleCopyNumber = async () => {
    if (!submissionResult) return;
    try {
      await navigator.clipboard.writeText(submissionResult.complaint_number);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback
    }
  };

  // ===========================================================================
  // SUCCESSFUL SUBMISSION SCREEN
  // ===========================================================================
  if (submissionResult) {
    const statusMeta = getComplaintStatusMeta(submissionResult.status);
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
        <div className="bg-white rounded-3xl shadow-xl border-2 border-[#91BD32] overflow-hidden">
          <div className="bg-[#20223E] text-white p-6 sm:p-8 text-center border-b-4 border-[#91BD32]">
            <div className="w-16 h-16 rounded-full bg-[#91BD32] text-[#20223E] flex items-center justify-center mx-auto mb-4 shadow-lg">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black font-tamil leading-snug">
              {isTamil
                ? 'உங்கள் புகார் வெற்றிகரமாகப் பதிவு செய்யப்பட்டது!'
                : 'Your complaint has been registered successfully!'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-2 max-w-xl mx-auto font-tamil leading-relaxed">
              தங்கள் புகாரை எங்களிடம் பதிவு செய்ததற்கு நன்றி. உங்கள் புகார் எங்களால் ஆய்வு செய்யப்பட்டு, அதன் நிலை தொடர்பான தகவல்கள் வழங்கப்படும்.
            </p>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {/* Reference Number Highlight */}
            <div className="bg-[#F5F7FA] rounded-2xl p-5 border-2 border-dashed border-[#20223E]/30 text-center">
              <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider block font-tamil">
                {isTamil ? 'புகார் குறிப்பு எண் (Complaint Reference Number)' : 'Complaint Reference Number'}
              </span>
              <div className="text-2xl sm:text-4xl font-mono font-black text-[#20223E] tracking-wider mt-1">
                {submissionResult.complaint_number}
              </div>
              <p className="text-xs text-[#E98A32] font-bold mt-2 font-tamil">
                {isTamil
                  ? 'தயவுசெய்து இந்தப் புகார் எண்ணைப் பாதுகாப்பாகச் சேமித்து வைத்துக் கொள்ளவும்.'
                  : 'Please save this complaint reference number to track your complaint status.'}
              </p>
            </div>

            {/* Summary Details */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[11px] font-bold text-slate-400 uppercase block font-tamil">
                  {isTamil ? 'புகார் வகை' : 'Complaint Category'}
                </span>
                <span className="text-sm font-extrabold text-[#20223E] mt-1 block font-tamil">
                  {submissionResult.category}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[11px] font-bold text-slate-400 uppercase block font-tamil">
                  {isTamil ? 'பதிவு செய்த தேதி' : 'Submitted Date'}
                </span>
                <span className="text-sm font-extrabold text-[#20223E] mt-1 block">
                  {new Date(submissionResult.created_at).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[11px] font-bold text-slate-400 uppercase block font-tamil">
                  {isTamil ? 'தற்போதைய நிலை' : 'Current Status'}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-extrabold border mt-1 font-tamil ${statusMeta.badgeClass}`}
                >
                  <span className={`w-2 h-2 rounded-full ${statusMeta.dotClass}`} />
                  <span>{statusMeta.labelTa}</span>
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <button
                type="button"
                onClick={handleCopyNumber}
                className="w-full py-3.5 px-4 rounded-xl bg-[#20223E] hover:bg-[#2d3056] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer font-tamil"
              >
                {copied ? <Check className="w-4 h-4 text-[#91BD32]" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? (isTamil ? 'நகலெடுக்கப்பட்டது!' : 'Copied!') : 'புகார் எண்ணை நகலெடுக்கவும்'}</span>
              </button>

              <button
                type="button"
                onClick={() => onTrackClick(submissionResult.complaint_number, submittedMobile)}
                className="w-full py-3.5 px-4 rounded-xl bg-[#91BD32] hover:bg-[#80a82b] text-[#20223E] font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer font-tamil"
              >
                <SearchCheck className="w-4 h-4" />
                <span>{isTamil ? 'புகார் நிலையைப் பார்க்கவும்' : 'Track Complaint Status'}</span>
              </button>

              <button
                type="button"
                onClick={onHomeClick}
                className="w-full py-3.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#20223E] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer font-tamil"
              >
                <Home className="w-4 h-4" />
                <span>{isTamil ? 'முகப்புப் பக்கத்திற்குச் செல்லவும்' : 'Go to Home'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ===========================================================================
  // MAIN COMPLAINT PORTAL PAGE
  // ===========================================================================
  return (
    <div className="flex flex-col overflow-x-hidden">
      {/* 1. HERO SECTION */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <div className="max-w-5xl mx-auto text-center space-y-5">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#91BD32]/20 text-[#20223E] text-xs font-black tracking-wider uppercase font-tamil">
                <Megaphone className="w-3.5 h-3.5 text-[#91BD32]" />
                <span>{isTamil ? 'மக்கள் குறைதீர்ப்பு மையம்' : 'Public Grievance Portal'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#20223E] text-white text-xs font-bold tracking-wide font-tamil">
                <MapPin className="w-3.5 h-3.5 text-[#E98A32]" />
                <span>{isTamil ? 'நம் மண், நம் மக்கள், நம் பொறுப்பு!' : 'Our Land, Our People, Our Responsibility!'}</span>
              </span>
            </div>

            <h1
              className="font-black text-[#20223E] font-tamil tracking-tight leading-[1.35] pt-1 pb-1"
              style={{ fontSize: 'clamp(24px, 3vw, 40px)' }}
            >
              {isTamil ? 'மக்கள் குறைகளைப் பதிவு செய்யுங்கள்' : 'Register Public Grievances'}
            </h1>

            <p className="text-base sm:text-xl font-extrabold text-[#E98A32] font-tamil">
              {isTamil ? 'உங்கள் குரல் – எங்கள் கவனம்!' : 'Your Voice – Our Priority!'}
            </p>

            <div className="text-xs sm:text-base text-slate-600 max-w-3xl mx-auto space-y-2 leading-relaxed font-tamil">
              <p>
                உங்கள் பகுதி மற்றும் கிராமங்களில் உள்ள பொதுப் பிரச்சினைகள், அடிப்படை வசதிகள் குறைபாடுகள் மற்றும் மக்கள் நலன் சார்ந்த கோரிக்கைகளை எங்களிடம் பதிவு செய்யுங்கள்.
              </p>
              <p>
                {isTamil
                  ? 'உங்கள் புகார்கள் ஆய்வு செய்யப்பட்டு, சம்பந்தப்பட்ட துறைகளின் கவனத்திற்கு கொண்டு செல்லத் தேவையான நடவடிக்கைகள் மேற்கொள்ளப்படும்.'
                  : 'Your complaints will be reviewed and escalated to the relevant authorities or departments for necessary action.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-3">
              <button
                type="button"
                onClick={scrollToForm}
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#91BD32] hover:bg-[#80a82b] text-[#20223E] font-black text-sm sm:text-base shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer font-tamil"
              >
                <span>{isTamil ? 'புகாரைப் பதிவு செய்யுங்கள்' : 'Submit a Complaint'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onTrackClick()}
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#20223E] hover:bg-[#2d3056] text-white font-bold text-sm sm:text-base shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer font-tamil"
              >
                <SearchCheck className="w-4 h-4 text-[#91BD32]" />
                <span>{isTamil ? 'எனது புகார் நிலையை அறியுங்கள்' : 'Track My Complaint'}</span>
              </button>
            </div>
          </div>

          {/* 2. FOUR QUICK INFORMATION CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-10">
            <div className="bg-[#F5F7FA] rounded-2xl p-5 border border-slate-200 flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#91BD32]/20 text-[#20223E] flex items-center justify-center flex-shrink-0">
                <FilePlus2 className="w-5 h-5 text-[#20223E]" />
              </div>
              <div>
                <h2 className="text-sm font-black text-[#20223E] font-tamil">
                  {isTamil ? '1. புகார் பதிவு' : '1. Submit Complaint'}
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  {isTamil ? 'உங்கள் பகுதிப் பிரச்சினைகளை எளிதாகப் பதிவு செய்யுங்கள்.' : 'Register your complaint.'}
                </p>
              </div>
            </div>

            <div className="bg-[#F5F7FA] rounded-2xl p-5 border border-slate-200 flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-blue-100 text-[#2878B9] flex items-center justify-center flex-shrink-0">
                <SearchCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-black text-[#20223E] font-tamil">
                  {isTamil ? '2. புகார் கண்காணிப்பு' : '2. Track Status'}
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  {isTamil ? 'புகார் எண் மூலம் நிலையை உடனுக்குடன் அறியலாம்.' : 'Track your complaint.'}
                </p>
              </div>
            </div>

            <div className="bg-[#F5F7FA] rounded-2xl p-5 border border-slate-200 flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-orange-100 text-[#E98A32] flex items-center justify-center flex-shrink-0">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-black text-[#20223E] font-tamil">
                  {isTamil ? '3. நடவடிக்கை நிலை' : '3. Action Updates'}
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  {isTamil ? 'ஒவ்வொரு கட்ட நடவடிக்கை தகவல்களையும் காணலாம்.' : 'View action updates.'}
                </p>
              </div>
            </div>

            <div className="bg-[#F5F7FA] rounded-2xl p-5 border border-slate-200 flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#20223E]/10 text-[#20223E] flex items-center justify-center flex-shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-black text-[#20223E] font-tamil">
                  {isTamil ? '4. மக்கள் பங்கேற்பு' : '4. Community Participation'}
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  {isTamil ? 'நமது சமூக மேம்பாட்டிற்கு ஒன்றிணைந்து உதவுங்கள்.' : 'Help improve our community.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. DISCLAIMER & REGISTRATION FORM */}
      <section ref={formSectionRef} id="complaint-form" className="py-10 sm:py-14 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto w-full">
        {/* Important Disclaimer Banner */}
        <div className="mb-8 bg-amber-50 border-l-4 border-[#E98A32] rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#E98A32] flex-shrink-0 mt-0.5" />
            <div className="space-y-2 text-xs sm:text-sm text-slate-700 leading-relaxed font-tamil">
              <p className="font-extrabold text-[#20223E]">
                {isTamil ? 'முக்கிய அறிவிப்பு (Disclaimer):' : 'Important Notice (Disclaimer):'}
              </p>
              <p>
                {isTamil
                  ? 'இந்த இணையதளம் We The Leaders அமைப்பின் தன்னார்வ மக்கள் குறை பதிவு மற்றும் ஒருங்கிணைப்பு தளமாகும். இது அரசு அதிகாரப்பூர்வ புகார் இணையதளம் அல்ல. இங்கு பதிவு செய்யப்படும் புகார்கள் ஆய்வு செய்யப்பட்டு, தேவைக்கேற்ப சம்பந்தப்பட்ட அதிகாரிகள் அல்லது துறைகளின் கவனத்திற்கு கொண்டு செல்லப்படும். புகார் பதிவு செய்வதால் அரசு நடவடிக்கை அல்லது தீர்வு உறுதி செய்யப்படாது. அவசரநிலைகளில் சம்பந்தப்பட்ட அதிகாரப்பூர்வ அவசர சேவைகளை நேரடியாகத் தொடர்பு கொள்ளவும்.'
                  : 'This portal is a voluntary public grievance registration and coordination platform run by We The Leaders. It is not an official government complaint portal. Submitted complaints are reviewed and, where appropriate, brought to the attention of relevant officials or departments. Submitting a complaint does not guarantee government action or resolution. For emergencies, please contact official emergency services directly.'}
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={onPrivacyClick}
                  className="inline-flex items-center gap-1 font-bold text-[#2878B9] hover:underline cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{isTamil ? 'தனியுரிமைக் கொள்கை & தரவுப் பாதுகாப்பு (Privacy Policy)' : 'Privacy Policy & Data Retention'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Registration Form Card */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-white rounded-3xl shadow-lg border border-slate-200 overflow-hidden"
        >
          <div className="bg-[#20223E] text-white px-6 py-5 border-b-2 border-[#91BD32]">
            <h2 className="text-lg sm:text-xl font-black font-tamil">
              {isTamil ? 'புகார் பதிவுப் படிவம்' : 'Public Grievance Registration Form'}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5 font-tamil">
              {isTamil
                ? '* குறியிட்ட விவரங்கள் கட்டாயம். ஆதார், பான் போன்ற ஆவணங்கள் தேவையில்லை.'
                : '* Marked fields are required. No Aadhaar, PAN, or Voter ID required.'}
            </p>
          </div>

          <div className="p-5 sm:p-8 space-y-8">
            {/* Honeypot anti-spam field */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="website_url">Website</label>
              <input
                id="website_url"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            {submitError && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-bold flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            {/* SECTION A: PERSONAL INFORMATION */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
                <User className="w-5 h-5 text-[#91BD32]" />
                <h3 className="text-base font-black text-[#20223E] font-tamil">
                  {isTamil ? 'பகுதி A – தனிப்பட்ட விவரங்கள்' : 'Section A – Personal Information'}
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:[grid-template-columns:repeat(2,minmax(0,1fr))] gap-5 items-start">
                {/* 1. Full Name */}
                <div className="flex flex-col">
                  <label htmlFor="cmp_full_name" className="block sm:min-h-[2.5rem] sm:flex sm:items-end text-xs sm:text-sm font-bold text-[#20223E] mb-2 font-tamil leading-snug">
                    <span>{isTamil ? 'பெயர் (Full Name)' : 'Full Name'} <span className="text-red-500">*</span></span>
                  </label>
                  <input
                    id="cmp_full_name"
                    type="text"
                    required
                    aria-invalid={!!errors.full_name}
                    value={formData.full_name}
                    onChange={(e) => handleFieldChange('full_name', e.target.value)}
                    placeholder={isTamil ? 'உங்கள் முழுப் பெயர்' : 'Enter your full name'}
                    className={`w-full h-11 px-3.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-[#91BD32] ${
                      errors.full_name ? 'border-red-400 bg-red-50/40' : 'border-slate-300'
                    }`}
                  />
                  {errors.full_name && <p className="text-xs text-red-600 mt-1">{errors.full_name}</p>}
                </div>

                {/* 2. Mobile Number */}
                <div className="flex flex-col">
                  <label htmlFor="cmp_mobile" className="block sm:min-h-[2.5rem] sm:flex sm:items-end text-xs sm:text-sm font-bold text-[#20223E] mb-2 font-tamil leading-snug">
                    <span>{isTamil ? 'கைபேசி எண் (Mobile Number)' : 'Mobile Number'} <span className="text-red-500">*</span></span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="cmp_mobile"
                      type="tel"
                      inputMode="numeric"
                      required
                      maxLength={13}
                      aria-invalid={!!errors.mobile_number}
                      value={formData.mobile_number}
                      onChange={(e) => handleFieldChange('mobile_number', e.target.value)}
                      placeholder="10-digit mobile number"
                      className={`w-full h-11 pl-10 pr-3.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-[#91BD32] ${
                        errors.mobile_number ? 'border-red-400 bg-red-50/40' : 'border-slate-300'
                      }`}
                    />
                  </div>
                  {errors.mobile_number && <p className="text-xs text-red-600 mt-1">{errors.mobile_number}</p>}
                </div>

                {/* 3. Email Address */}
                <div className="flex flex-col">
                  <label htmlFor="cmp_email" className="block sm:min-h-[2.5rem] sm:flex sm:items-end text-xs sm:text-sm font-bold text-[#20223E] mb-2 font-tamil leading-snug">
                    <span>மின்னஞ்சல் (Email Address) <span className="text-slate-400 font-normal">({isTamil ? 'விருப்பம்' : 'Optional'})</span></span>
                  </label>
                  <input
                    id="cmp_email"
                    type="email"
                    aria-invalid={!!errors.email}
                    value={formData.email}
                    onChange={(e) => handleFieldChange('email', e.target.value)}
                    placeholder="example@email.com"
                    className={`w-full h-11 px-3.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-[#91BD32] ${
                      errors.email ? 'border-red-400 bg-red-50/40' : 'border-slate-300'
                    }`}
                  />
                  {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
                </div>

                {/* 4. Village / Town */}
                <div className="flex flex-col">
                  <label htmlFor="cmp_village" className="block sm:min-h-[2.5rem] sm:flex sm:items-end text-xs sm:text-sm font-bold text-[#20223E] mb-2 font-tamil leading-snug">
                    <span>{isTamil ? 'ஊர் / கிராமம் (Village / Town)' : 'Village / Town'} <span className="text-red-500">*</span></span>
                  </label>
                  <select
                    id="cmp_village"
                    required
                    aria-invalid={!!errors.village}
                    value={formData.village}
                    onChange={(e) => handleFieldChange('village', e.target.value)}
                    className={`w-full h-11 px-3.5 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#91BD32] ${
                      errors.village ? 'border-red-400 bg-red-50/40' : 'border-slate-300'
                    }`}
                  >
                    <option value="">{isTamil ? '-- ஊர் / கிராமத்தைத் தேர்ந்தெடுக்கவும் --' : '-- Select Village / Town --'}</option>
                    {villages.map((v) => (
                      <option key={v.id} value={v.name_en}>
                        {v.name_ta} ({v.name_en})
                      </option>
                    ))}
                    <option value="__OTHER__">{isTamil ? 'பிற ஊர் / கிராமம் (Other)' : 'Other Village / Town'}</option>
                  </select>
                  {errors.village && <p className="text-xs text-red-600 mt-1">{errors.village}</p>}
                </div>

                {/* Other Village Input if selected */}
                {formData.village === '__OTHER__' && (
                  <div className="sm:col-span-2 flex flex-col">
                    <label htmlFor="cmp_other_village" className="block text-xs sm:text-sm font-bold text-[#20223E] mb-2 font-tamil leading-snug">
                      {isTamil ? 'ஊர் / கிராமத்தின் பெயர்' : 'Village / Town Name'} <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="cmp_other_village"
                      type="text"
                      required
                      aria-invalid={!!errors.other_village}
                      value={formData.other_village}
                      onChange={(e) => handleFieldChange('other_village', e.target.value)}
                      placeholder={isTamil ? 'உங்கள் ஊர் பெயரை உள்ளிடவும்' : 'Enter your village or town name'}
                      className={`w-full h-11 px-3.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-[#91BD32] ${
                        errors.other_village ? 'border-red-400 bg-red-50/40' : 'border-slate-300'
                      }`}
                    />
                    {errors.other_village && <p className="text-xs text-red-600 mt-1">{errors.other_village}</p>}
                  </div>
                )}

                {/* 5. Ward Number */}
                <div className="flex flex-col">
                  <label htmlFor="cmp_ward" className="block sm:min-h-[2.5rem] sm:flex sm:items-end text-xs sm:text-sm font-bold text-[#20223E] mb-2 font-tamil leading-snug">
                    <span>வார்டு எண் (Ward Number) <span className="text-slate-400 font-normal">({isTamil ? 'விருப்பம்' : 'Optional'})</span></span>
                  </label>
                  <input
                    id="cmp_ward"
                    type="text"
                    value={formData.ward_number}
                    onChange={(e) => handleFieldChange('ward_number', e.target.value)}
                    placeholder={isTamil ? 'உதா: வார்டு 4' : 'e.g. Ward 4'}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#91BD32]"
                  />
                </div>

                {/* 6. Street / Area */}
                <div className="flex flex-col">
                  <label htmlFor="cmp_street" className="block sm:min-h-[2.5rem] sm:flex sm:items-end text-xs sm:text-sm font-bold text-[#20223E] mb-2 font-tamil leading-snug">
                    <span>{isTamil ? 'தெரு / பகுதி (Street / Area)' : 'Street / Area'} <span className="text-red-500">*</span></span>
                  </label>
                  <input
                    id="cmp_street"
                    type="text"
                    required
                    aria-invalid={!!errors.street_area}
                    value={formData.street_area}
                    onChange={(e) => handleFieldChange('street_area', e.target.value)}
                    placeholder={isTamil ? 'தெரு பெயர் / பகுதி' : 'Enter street or area name'}
                    className={`w-full h-11 px-3.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-[#91BD32] ${
                      errors.street_area ? 'border-red-400 bg-red-50/40' : 'border-slate-300'
                    }`}
                  />
                  {errors.street_area && <p className="text-xs text-red-600 mt-1">{errors.street_area}</p>}
                </div>
              </div>
            </div>

            {/* SECTION B: COMPLAINT INFORMATION */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
                <FileText className="w-5 h-5 text-[#E98A32]" />
                <h3 className="text-base font-black text-[#20223E] font-tamil">
                  {isTamil ? 'பகுதி B – புகார் விவரங்கள்' : 'Section B – Complaint Information'}
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {/* 1. Category */}
                <div>
                  <label htmlFor="cmp_category" className="block text-xs sm:text-sm font-bold text-[#20223E] mb-1.5 font-tamil">
                    {isTamil ? 'புகார் வகை (Complaint Category)' : 'Complaint Category'} <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="cmp_category"
                    required
                    aria-invalid={!!errors.category}
                    value={formData.category}
                    onChange={(e) => handleFieldChange('category', e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#91BD32] font-tamil ${
                      errors.category ? 'border-red-400 bg-red-50/40' : 'border-slate-300'
                    }`}
                  >
                    <option value="">{isTamil ? '-- புகார் வகையைத் தேர்ந்தெடுக்கவும் --' : '-- Select Complaint Category --'}</option>
                    {COMPLAINT_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.labelTa} {isTamil ? '' : `(${cat.labelEn})`}
                      </option>
                    ))}
                  </select>
                  {errors.category && <p className="text-xs text-red-600 mt-1">{errors.category}</p>}
                </div>

                {/* 2. Title */}
                <div>
                  <label htmlFor="cmp_title" className="block text-xs sm:text-sm font-bold text-[#20223E] mb-1.5 font-tamil">
                    {isTamil ? 'புகாரின் தலைப்பு (Complaint Title)' : 'Complaint Title'} <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="cmp_title"
                    type="text"
                    required
                    maxLength={200}
                    aria-invalid={!!errors.title}
                    value={formData.title}
                    onChange={(e) => handleFieldChange('title', e.target.value)}
                    placeholder={isTamil ? 'உங்கள் புகாரைச் சுருக்கமாகத் தலைப்பிடவும்' : 'Brief summary of your complaint'}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-[#91BD32] ${
                      errors.title ? 'border-red-400 bg-red-50/40' : 'border-slate-300'
                    }`}
                  />
                  {errors.title && <p className="text-xs text-red-600 mt-1">{errors.title}</p>}
                </div>

                {/* 3. Description */}
                <div>
                  <label htmlFor="cmp_description" className="block text-xs sm:text-sm font-bold text-[#20223E] mb-1.5 font-tamil">
                    {isTamil ? 'முழு விவரம் (Complaint Description)' : 'Complaint Description'} <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="cmp_description"
                    required
                    rows={5}
                    maxLength={5000}
                    aria-invalid={!!errors.description}
                    value={formData.description}
                    onChange={(e) => handleFieldChange('description', e.target.value)}
                    placeholder={
                      isTamil
                        ? 'பிரச்சினை எங்கு, எப்போது முதல் உள்ளது, எத்தனை குடும்பங்கள் பாதிக்கப்படுகின்றன போன்ற முழு விவரங்களையும் எழுதவும்...'
                        : 'Describe the issue in detail...'
                    }
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-[#91BD32] ${
                      errors.description ? 'border-red-400 bg-red-50/40' : 'border-slate-300'
                    }`}
                  />
                  {errors.description && <p className="text-xs text-red-600 mt-1">{errors.description}</p>}
                </div>

                <div className="grid grid-cols-1 sm:[grid-template-columns:repeat(2,minmax(0,1fr))] gap-5 items-start">
                  {/* 4. Exact Problem Location */}
                  <div className="flex flex-col">
                    <label htmlFor="cmp_location" className="block sm:min-h-[2.5rem] sm:flex sm:items-end text-xs sm:text-sm font-bold text-[#20223E] mb-2 font-tamil leading-snug">
                      <span>பிரச்சினை உள்ள இடம் (Exact Problem Location) <span className="text-slate-400 font-normal">({isTamil ? 'விருப்பம்' : 'Optional'})</span></span>
                    </label>
                    <input
                      id="cmp_location"
                      type="text"
                      value={formData.problem_location}
                      onChange={(e) => handleFieldChange('problem_location', e.target.value)}
                      placeholder={isTamil ? 'உதா: மேல்நிலை நீர்த்தேக்கத் தொட்டி அருகில்' : 'Specific spot or street corner'}
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#91BD32]"
                    />
                  </div>

                  {/* 5. Landmark */}
                  <div className="flex flex-col">
                    <label htmlFor="cmp_landmark" className="block sm:min-h-[2.5rem] sm:flex sm:items-end text-xs sm:text-sm font-bold text-[#20223E] mb-2 font-tamil leading-snug">
                      <span>அருகிலுள்ள அடையாளம் (Landmark) <span className="text-slate-400 font-normal">({isTamil ? 'விருப்பம்' : 'Optional'})</span></span>
                    </label>
                    <input
                      id="cmp_landmark"
                      type="text"
                      value={formData.landmark}
                      onChange={(e) => handleFieldChange('landmark', e.target.value)}
                      placeholder={isTamil ? 'உதா: அரசுப் பள்ளி எதிரில்' : 'e.g. Near Government School'}
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#91BD32]"
                    />
                  </div>
                </div>

                {/* 6. Photo / Video Upload */}
                <div>
                  <label className="block text-xs sm:text-sm font-bold text-[#20223E] mb-1.5 font-tamil">
                    புகைப்படம் / வீடியோ இணைக்கவும் (Photo / Video Upload) <span className="text-slate-400 font-normal">({isTamil ? 'விருப்பம்' : 'Optional'})</span>
                  </label>
                  <label className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-slate-300 hover:border-[#91BD32] rounded-2xl bg-slate-50/70 hover:bg-[#91BD32]/5 transition-all cursor-pointer">
                    <Upload className="w-6 h-6 text-[#2878B9] mb-1.5" />
                    <span className="text-xs sm:text-sm font-bold text-[#20223E] font-tamil text-center">
                      {isTamil
                        ? 'புகைப்படம் அல்லது வீடியோவைத் தேர்ந்தெடுக்க இங்கே கிளிக் செய்யவும்'
                        : 'Click to upload photos or videos'}
                    </span>
                    <span className="text-[11px] text-slate-500 mt-1 text-center">
                      JPG, JPEG, PNG, WebP (Max {MAX_PHOTOS_PER_COMPLAINT}, 1 MB) &bull; MP4, MOV (Max {MAX_VIDEOS_PER_COMPLAINT}, 3 MB)
                    </span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/jpg,image/png,image/webp,video/mp4,video/quicktime"
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                  </label>
                  <input
                    ref={replaceInputRef}
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp,video/mp4,video/quicktime"
                    onChange={handleReplaceFileChange}
                    className="hidden"
                  />
                  {errors.files && <p className="text-xs text-red-600 mt-1.5 font-medium">{errors.files}</p>}

                  {attachments.length > 0 && (
                    <div className="mt-3 space-y-2.5">
                      {attachments.map((item) => {
                        const sameKindIndex =
                          attachments
                            .filter((a) => a.kind === item.kind)
                            .findIndex((a) => a.id === item.id) + 1;
                        const labelPrefix = item.kind === 'photo' ? `Photo ${sameKindIndex}` : `Video ${sameKindIndex}`;

                        return (
                          <div
                            key={item.id}
                            className={`p-3 rounded-xl border text-xs ${
                              item.status === 'error'
                                ? 'bg-red-50 border-red-200'
                                : 'bg-slate-50 border-slate-200'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                {item.status === 'done' && item.previewUrl ? (
                                  item.kind === 'photo' ? (
                                    <img
                                      src={item.previewUrl}
                                      alt={item.originalName}
                                      className="w-10 h-10 rounded-lg object-cover border border-slate-200 flex-shrink-0"
                                    />
                                  ) : (
                                    <video
                                      src={item.previewUrl}
                                      className="w-12 h-10 rounded-lg object-cover border border-slate-200 flex-shrink-0 bg-black"
                                      controls
                                      playsInline
                                    />
                                  )
                                ) : item.kind === 'video' ? (
                                  <Film className="w-4 h-4 text-[#E98A32] flex-shrink-0" />
                                ) : (
                                  <ImageIcon className="w-4 h-4 text-[#2878B9] flex-shrink-0" />
                                )}

                                <div className="min-w-0">
                                  {item.status === 'compressing' && (
                                    <div className="flex items-center gap-1.5 font-semibold text-[#20223E]">
                                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2878B9] flex-shrink-0" />
                                      <span className="truncate">
                                        {labelPrefix} – {isTamil ? 'சுருக்கப்படுகிறது...' : 'Compressing...'} ({item.progress}%)
                                      </span>
                                    </div>
                                  )}
                                  {item.status === 'done' && item.file && (
                                    <div className="font-semibold text-[#20223E] truncate">
                                      {labelPrefix} – {formatFileSize(item.file.size)} –{' '}
                                      <span className="text-emerald-700 font-bold">Compressed ✓</span>
                                    </div>
                                  )}
                                  {item.status === 'error' && (
                                    <div className="font-semibold text-red-700">
                                      {labelPrefix} – {item.error || 'Compression failed'}
                                    </div>
                                  )}
                                  <p className="text-[11px] text-slate-400 truncate">{item.originalName}</p>
                                </div>
                              </div>

                              <div className="flex items-center gap-1 flex-shrink-0">
                                {item.status !== 'compressing' && (
                                  <button
                                    type="button"
                                    onClick={() => handleReplaceClick(item.id)}
                                    className="p-1.5 text-slate-500 hover:text-[#2878B9] cursor-pointer"
                                    title={isTamil ? 'மாற்று' : 'Replace'}
                                    aria-label="Replace attachment"
                                  >
                                    <RefreshCw className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => removeAttachment(item.id)}
                                  className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                                  title={isTamil ? 'நீக்கு' : 'Remove'}
                                  aria-label="Remove attachment"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            {item.status === 'compressing' && (
                              <div className="mt-2 w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#2878B9] transition-all duration-200"
                                  style={{ width: `${item.progress}%` }}
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="mt-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] sm:text-xs text-slate-600 space-y-1 font-tamil">
                    <p>
                      <strong className="text-[#20223E]">{isTamil ? 'புகைப்படங்கள்:' : 'Photos:'}</strong>{' '}
                      {isTamil ? 'அதிகபட்சம் 5 படங்கள் (ஒவ்வொன்றும் 1 MB வரை).' : 'Maximum 5 photos (up to 1 MB each).'}
                    </p>
                    <p>
                      <strong className="text-[#20223E]">{isTamil ? 'வீடியோ:' : 'Video:'}</strong>{' '}
                      {isTamil ? 'ஒரு வீடியோ மட்டும் (3 MB வரை).' : 'Only 1 video (up to 3 MB).'}
                    </p>
                    <p>
                      <strong className="text-[#20223E]">{isTamil ? 'குறிப்பு:' : 'Note:'}</strong>{' '}
                      {isTamil
                        ? 'பதிவேற்றுவதற்கு முன்பு புகைப்படங்கள் மற்றும் வீடியோக்கள் தானாகவே சுருக்கப்படும்.'
                        : 'Photos and videos are automatically compressed before upload.'}
                    </p>
                  </div>
                </div>

                {/* 7. Consent Checkbox */}
                <div className="pt-2">
                  <label
                    className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition-colors ${
                      errors.privacy_consent
                        ? 'bg-red-50/50 border-red-300'
                        : 'bg-[#F5F7FA] border-slate-200 hover:border-[#91BD32]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      id="complaint-field-privacy_consent"
                      aria-invalid={!!errors.privacy_consent}
                      checked={formData.privacy_consent}
                      onChange={(e) => handleFieldChange('privacy_consent', e.target.checked)}
                      className="mt-1 w-4 h-4 rounded text-[#91BD32] focus:ring-[#91BD32] cursor-pointer flex-shrink-0"
                    />
                    <span className="text-xs sm:text-sm text-[#20223E] font-semibold leading-relaxed font-tamil">
                      {isTamil
                        ? 'நான் வழங்கிய தகவல்கள் எனக்குத் தெரிந்தவரை உண்மையானவை என்றும், புகார் தொடர்பாக என்னைத் தொடர்பு கொள்ள அனுமதிக்கிறேன் என்றும் உறுதிப்படுத்துகிறேன்.'
                        : 'I confirm that the information provided is true to the best of my knowledge and I consent to being contacted regarding this complaint.'}{' '}
                      <span className="text-red-500">*</span>
                    </span>
                  </label>
                  {errors.privacy_consent && (
                    <p className="text-xs text-red-600 mt-1">{errors.privacy_consent}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Privacy reassurance */}
            <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-50 px-4 py-3 rounded-xl border border-slate-200">
              <Info className="w-4 h-4 text-[#2878B9] flex-shrink-0" />
              <span className="font-tamil">
                {isTamil
                  ? 'உங்கள் தனிப்பட்ட விவரங்கள் பாதுகாக்கப்படும். பொதுமக்கள் புகார் கண்காணிப்புப் பக்கத்தில் உங்கள் பெயர் அல்லது கைபேசி எண் வெளியிடப்படாது.'
                  : 'Your personal contact information is kept strictly confidential and is never exposed on the public tracking page.'}
              </span>
            </div>

            {/* Submit Button */}
            <div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 px-6 rounded-xl bg-[#91BD32] hover:bg-[#80a82b] disabled:opacity-60 disabled:cursor-not-allowed text-[#20223E] font-black text-base sm:text-lg shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2.5 cursor-pointer font-tamil"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>{isTamil ? 'சமர்ப்பிக்கப்படுகிறது...' : 'Submitting...'}</span>
                  </>
                ) : (
                  <>
                    <span>{isTamil ? 'புகாரைச் சமர்ப்பிக்கவும்' : 'Submit Complaint'}</span>
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
};
