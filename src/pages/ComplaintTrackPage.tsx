import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  COMPLAINT_STATUSES,
  ComplaintTrackingResult,
  getComplaintStatusMeta,
} from '../types/complaint';
import { complaintService, isValidIndianMobile } from '../services/complaintService';
import {
  SearchCheck,
  Phone,
  FileText,
  MapPin,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  ArrowLeft,
  Loader2,
  MessageSquare,
  Users,
  ShieldCheck,
} from 'lucide-react';

interface ComplaintTrackPageProps {
  initialComplaintNumber?: string;
  initialMobileNumber?: string;
  onBackToComplaints: () => void;
}

export const ComplaintTrackPage: React.FC<ComplaintTrackPageProps> = ({
  initialComplaintNumber = '',
  initialMobileNumber = '',
  onBackToComplaints,
}) => {
  const { language } = useLanguage();
  const isTamil = language === 'ta';

  const [complaintNumber, setComplaintNumber] = useState(initialComplaintNumber);
  const [mobileNumber, setMobileNumber] = useState(initialMobileNumber);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ComplaintTrackingResult | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [previewPhoto, setPreviewPhoto] = useState<{ url: string; name: string } | null>(null);

  const performTrack = async (num: string, mob: string) => {
    setError(null);
    if (!num.trim()) {
      setError(
        isTamil
          ? 'தயவுசெய்து புகார் குறிப்பு எண்ணை உள்ளிடவும் (உதா: WTL-2026-000001).'
          : 'Please enter your Complaint Reference Number.'
      );
      return;
    }
    if (!isValidIndianMobile(mob)) {
      setError(
        isTamil
          ? 'புகாரைப் பதிவு செய்த 10 இலக்க கைபேசி எண்ணை உள்ளிடவும்.'
          : 'Please enter the valid 10-digit mobile number used during registration.'
      );
      return;
    }

    setIsSearching(true);
    setHasSearched(true);
    try {
      const res = await complaintService.trackComplaint(num, mob);
      setResult(res);
    } catch {
      setError(
        isTamil
          ? 'புகார் நிலையைச் சரிபார்ப்பதில் பிழை ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்.'
          : 'Unable to check complaint status right now. Please try again.'
      );
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    if (initialComplaintNumber && initialMobileNumber) {
      performTrack(initialComplaintNumber, initialMobileNumber);
    }
  }, [initialComplaintNumber, initialMobileNumber]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performTrack(complaintNumber, mobileNumber);
  };

  const currentMeta = result?.complaint
    ? getComplaintStatusMeta(result.complaint.status)
    : null;

  const latestUpdate = result?.public_updates?.[0] || null;
  const latestHistoryNote =
    result?.status_history?.[result.status_history.length - 1]?.public_note || null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <button
        type="button"
        onClick={onBackToComplaints}
        className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#20223E] hover:text-[#91BD32] mb-6 transition-colors cursor-pointer font-tamil"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{isTamil ? 'புகார் பதிவுப் பக்கத்திற்குத் திரும்பு' : 'Back to Public Grievances'}</span>
      </button>

      {/* Search Card */}
      <div className="bg-white rounded-3xl shadow-lg border border-slate-200 overflow-hidden mb-8">
        <div className="bg-[#20223E] text-white p-6 sm:p-8 border-b-4 border-[#91BD32] text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#91BD32]/20 text-[#91BD32] flex items-center justify-center mx-auto mb-3">
            <SearchCheck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black font-tamil">
            உங்கள் புகாரின் நிலையை அறியுங்கள்
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1.5 font-tamil">
            {isTamil
              ? 'உங்கள் புகார் குறிப்பு எண் மற்றும் பதிவு செய்த கைபேசி எண்ணை உள்ளிட்டு தற்போதைய நிலையைச் சரிபார்க்கவும்.'
              : 'Enter your Complaint Reference Number and registered Mobile Number to securely view progress.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-5">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:[grid-template-columns:repeat(2,minmax(0,1fr))] gap-5 items-start">
            <div className="flex flex-col">
              <label htmlFor="track_number" className="block sm:min-h-[2.5rem] sm:flex sm:items-end text-xs sm:text-sm font-bold text-[#20223E] mb-2 font-tamil leading-snug">
                <span>புகார் குறிப்பு எண் (Complaint Reference Number) <span className="text-red-500">*</span></span>
              </label>
              <div className="relative">
                <FileText className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="track_number"
                  type="text"
                  value={complaintNumber}
                  onChange={(e) => setComplaintNumber(e.target.value.toUpperCase())}
                  placeholder="WTL-2026-000001"
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-slate-300 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#91BD32]"
                />
              </div>
            </div>

            <div className="flex flex-col">
              <label htmlFor="track_mobile" className="block sm:min-h-[2.5rem] sm:flex sm:items-end text-xs sm:text-sm font-bold text-[#20223E] mb-2 font-tamil leading-snug">
                <span>கைபேசி எண் (Registered Mobile Number) <span className="text-red-500">*</span></span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="track_mobile"
                  type="tel"
                  inputMode="numeric"
                  maxLength={13}
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#91BD32]"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-[#91BD32] flex-shrink-0" />
            <span className="font-tamil">
              {isTamil
                ? 'தனியுரிமைப் பாதுகாப்பிற்காக கைபேசி எண் சரிபார்ப்பு அவசியம். தனிப்பட்ட விவரங்கள் இங்கே காட்டப்படாது.'
                : 'Mobile verification protects citizen privacy. Personal contact details are never displayed.'}
            </span>
          </div>

          <button
            type="submit"
            disabled={isSearching}
            className="w-full py-3.5 px-6 rounded-xl bg-[#91BD32] hover:bg-[#80a82b] disabled:opacity-60 text-[#20223E] font-black text-sm sm:text-base shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer font-tamil"
          >
            {isSearching ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>{isTamil ? 'தேடுகிறது...' : 'Checking...'}</span>
              </>
            ) : (
              <>
                <SearchCheck className="w-5 h-5" />
                <span>புகார் நிலையைப் பார்க்கவும்</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Not Found State */}
      {hasSearched && !isSearching && result && !result.found && (
        <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 shadow-md">
          <div className="w-14 h-14 rounded-full bg-amber-50 text-[#E98A32] flex items-center justify-center mx-auto mb-3">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h2 className="text-lg font-black text-[#20223E] font-tamil">
            {isTamil ? 'புகார் விவரம் கண்டறியப்படவில்லை' : 'Complaint Record Not Found'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1.5 max-w-md mx-auto font-tamil">
            {isTamil
              ? 'நீங்கள் உள்ளிட்ட புகார் குறிப்பு எண் மற்றும் கைபேசி எண் பொருந்தவில்லை. சரியான விவரங்களைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.'
              : 'The Complaint Reference Number and Mobile Number combination did not match any record. Please verify and try again.'}
          </p>
        </div>
      )}

      {/* Tracking Result */}
      {result?.found && result.complaint && currentMeta && (
        <div className="space-y-6">
          {/* Complaint Summary Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-lg border border-slate-200 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                  COMPLAINT ID
                </span>
                <span className="text-xl sm:text-2xl font-mono font-black text-[#20223E]">
                  {result.complaint.complaint_number}
                </span>
              </div>

              <span
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-black border self-start sm:self-auto font-tamil ${currentMeta.badgeClass}`}
              >
                <span className={`w-2.5 h-2.5 rounded-full ${currentMeta.dotClass}`} />
                <span>{currentMeta.labelTa} ({currentMeta.labelEn})</span>
              </span>
            </div>

            <div>
              <h2 className="text-lg sm:text-xl font-black text-[#20223E] font-tamil">
                {result.complaint.title}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs sm:text-sm">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[11px] font-bold text-slate-400 uppercase block font-tamil">
                  {isTamil ? 'புகார் வகை' : 'Category'}
                </span>
                <span className="font-bold text-[#20223E] mt-0.5 block font-tamil">
                  {result.complaint.category}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[11px] font-bold text-slate-400 uppercase flex items-center gap-1 font-tamil">
                  <MapPin className="w-3 h-3 text-[#E98A32]" />
                  <span>{isTamil ? 'ஊர் / கிராமம்' : 'Village'}</span>
                </span>
                <span className="font-bold text-[#20223E] mt-0.5 block">
                  {result.complaint.village}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[11px] font-bold text-slate-400 uppercase flex items-center gap-1 font-tamil">
                  <Calendar className="w-3 h-3 text-[#2878B9]" />
                  <span>{isTamil ? 'பதிவு செய்த தேதி' : 'Submitted Date'}</span>
                </span>
                <span className="font-bold text-[#20223E] mt-0.5 block">
                  {new Date(result.complaint.created_at).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </div>

            {result.complaint.assigned_team_name && (
              <div className="flex items-center gap-2 text-xs font-bold text-[#20223E] bg-[#F5F7FA] px-4 py-2.5 rounded-xl border border-slate-200">
                <Users className="w-4 h-4 text-[#2878B9]" />
                <span className="font-tamil">
                  {isTamil ? 'பொறுப்புக் குழு:' : 'Assigned Team:'} {result.complaint.assigned_team_name}
                </span>
              </div>
            )}

            {/* Latest Update Highlight */}
            {(latestUpdate || latestHistoryNote) && (
              <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200">
                <span className="text-[11px] font-black text-emerald-800 uppercase tracking-wider flex items-center gap-1.5 font-tamil">
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>{isTamil ? 'சமீபத்திய தகவல் (Latest Update)' : 'Latest Update'}</span>
                </span>
                {latestUpdate ? (
                  <div className="mt-1.5">
                    <p className="text-sm font-extrabold text-[#20223E] font-tamil">
                      {latestUpdate.update_title}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-700 mt-0.5 font-tamil">
                      {latestUpdate.public_message}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs sm:text-sm text-slate-700 mt-1 font-tamil">
                    {latestHistoryNote}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Visual 8-Stage Status Progress Overview */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-lg border border-slate-200">
            <h3 className="text-base sm:text-lg font-black text-[#20223E] mb-5 font-tamil">
              {isTamil ? 'புகார் நிலைப் படிநிலைகள்' : 'Complaint Status Flow'}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {COMPLAINT_STATUSES.map((st) => {
                const isCurrent = st.value === result.complaint?.status;
                const isVisited = result.status_history.some(
                  (h) => h.new_status === st.value
                );
                return (
                  <div
                    key={st.value}
                    className={`p-3 rounded-xl border text-xs transition-all ${
                      isCurrent
                        ? 'bg-[#20223E] text-white border-[#91BD32] ring-2 ring-[#91BD32]/40'
                        : isVisited
                        ? 'bg-emerald-50/60 border-emerald-200 text-[#20223E]'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-[10px] font-bold">0{st.stepOrder}</span>
                      {isCurrent || isVisited ? (
                        <CheckCircle2
                          className={`w-4 h-4 ${
                            isCurrent ? 'text-[#91BD32]' : 'text-emerald-600'
                          }`}
                        />
                      ) : (
                        <Clock className="w-3.5 h-3.5 opacity-50" />
                      )}
                    </div>
                    <p className="font-bold font-tamil leading-snug">{st.labelTa}</p>
                    <p className={`text-[10px] mt-0.5 ${isCurrent ? 'text-slate-300' : 'opacity-75'}`}>
                      {st.labelEn}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Chronological Status History Timeline */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-lg border border-slate-200">
            <h3 className="text-base sm:text-lg font-black text-[#20223E] mb-5 font-tamil">
              {isTamil ? 'நடவடிக்கை வரலாறு (Status History Timeline)' : 'Status History Timeline'}
            </h3>

            <div className="space-y-4">
              {result.status_history.map((item, idx) => {
                const meta = getComplaintStatusMeta(item.new_status);
                return (
                  <div key={item.id || idx} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className={`w-3.5 h-3.5 rounded-full mt-1.5 ${meta.dotClass}`} />
                      {idx < result.status_history.length - 1 && (
                        <div className="w-0.5 flex-1 bg-slate-200 my-1" />
                      )}
                    </div>
                    <div className="flex-1 pb-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-extrabold text-[#20223E] font-tamil">
                          {meta.labelTa} ({meta.labelEn})
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(item.created_at).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      {item.public_note && (
                        <p className="text-xs sm:text-sm text-slate-600 mt-1 font-tamil bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                          {item.public_note}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Public Updates List */}
          {result.public_updates.length > 0 && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-lg border border-slate-200">
              <h3 className="text-base sm:text-lg font-black text-[#20223E] mb-4 font-tamil">
                {isTamil ? 'அதிகாரப்பூர்வ அறிவிப்புகள் (Public Updates)' : 'Public Updates'}
              </h3>
              <div className="space-y-3">
                {result.public_updates.map((upd) => {
                  const updatePhotos = (result.public_evidence || []).filter(
                    (att) => att.update_id === upd.id && att.signedUrl
                  );
                  return (
                    <div
                      key={upd.id}
                      className="p-4 rounded-2xl bg-[#F5F7FA] border border-slate-200"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-sm font-extrabold text-[#20223E] font-tamil">
                          {upd.update_title}
                        </h4>
                        <span className="text-[11px] text-slate-400">
                          {new Date(upd.created_at).toLocaleDateString('en-IN')}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-700 mt-1 font-tamil">
                        {upd.public_message}
                      </p>
                      {updatePhotos.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mt-3">
                          {updatePhotos.map((photo) => (
                            <button
                              key={photo.id}
                              type="button"
                              onClick={() =>
                                setPreviewPhoto({ url: photo.signedUrl!, name: photo.original_filename })
                              }
                              className="rounded-xl overflow-hidden border border-slate-200 bg-white h-28 cursor-pointer block"
                            >
                              <img
                                src={photo.signedUrl!}
                                alt={photo.original_filename}
                                className="w-full h-full object-cover hover:scale-105 transition-transform"
                              />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Published Action Evidence Photos (general / status-level) */}
          {(() => {
            const generalPhotos = (result.public_evidence || []).filter(
              (att) =>
                att.signedUrl &&
                (!att.update_id || !result.public_updates.some((u) => u.id === att.update_id))
            );
            if (generalPhotos.length === 0) return null;
            return (
              <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-lg border border-slate-200">
                <h3 className="text-base sm:text-lg font-black text-[#20223E] mb-4 font-tamil">
                  {isTamil
                    ? 'செயல் நடவடிக்கை புகைப்படங்கள் (Action Evidence Photos)'
                    : 'Action Evidence Photos'}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {generalPhotos.map((photo) => (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() =>
                        setPreviewPhoto({ url: photo.signedUrl!, name: photo.original_filename })
                      }
                      className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 h-32 sm:h-40 cursor-pointer block group"
                    >
                      <img
                        src={photo.signedUrl!}
                        alt={photo.original_filename}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Lightbox Modal for Viewing Larger Action Evidence Photos */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setPreviewPhoto(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] w-full flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewPhoto(null)}
              className="self-end mb-2 px-3 py-1 rounded-lg bg-white text-[#20223E] text-xs font-bold cursor-pointer"
            >
              {isTamil ? 'மூடு (Close)' : 'Close'}
            </button>
            <img
              src={previewPhoto.url}
              alt={previewPhoto.name}
              className="max-h-[80vh] w-auto rounded-xl object-contain bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
};
