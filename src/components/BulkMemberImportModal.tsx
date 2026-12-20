import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { Upload, X, Download, CheckCircle2, AlertTriangle, FileSpreadsheet } from 'lucide-react';
import { Member } from '../types';
import { memberService } from '../services/memberService';
import { useLanguage } from '../context/LanguageContext';

interface BulkMemberImportModalProps {
  existingMembers: Member[];
  onClose: () => void;
  onImportComplete: () => Promise<void>;
}

const TARGET_FIELDS = [
  { key: 'full_name', label: 'Full Name *', required: true, aliases: ['full name', 'name', 'member name', 'full_name'] },
  { key: 'mobile_number', label: 'Mobile Number *', required: true, aliases: ['mobile number', 'mobile', 'phone', 'contact number', 'mobile_number'] },
  { key: 'age', label: 'Age', required: false, aliases: ['age'] },
  { key: 'date_of_birth', label: 'DOB', required: false, aliases: ['dob', 'date of birth', 'date_of_birth'] },
  { key: 'gender', label: 'Gender', required: false, aliases: ['gender', 'sex'] },
  { key: 'village_name', label: 'Village Name', required: false, aliases: ['village', 'village name', 'village_name'] },
  { key: 'street_name', label: 'Street Name', required: false, aliases: ['street', 'street name', 'street_name'] },
  { key: 'ward_number', label: 'Ward Number', required: false, aliases: ['ward', 'ward number', 'ward_number'] },
  { key: 'address', label: 'Address', required: false, aliases: ['address'] },
  { key: 'occupation', label: 'Occupation', required: false, aliases: ['occupation', 'job'] },
  { key: 'blood_group', label: 'Blood Group', required: false, aliases: ['blood group', 'blood_group', 'blood'] },
  { key: 'email', label: 'Email', required: false, aliases: ['email', 'e-mail'] },
  { key: 'volunteer_willingness', label: 'Volunteer Interest', required: false, aliases: ['volunteer interest', 'volunteer', 'volunteer_willingness'] },
] as const;

export const BulkMemberImportModal: React.FC<BulkMemberImportModalProps> = ({
  existingMembers,
  onClose,
  onImportComplete,
}) => {
  const { language } = useLanguage();
  const isTa = language === 'ta';

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fileName, setFileName] = useState('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, any>[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<{
    imported: number;
    skipped: number;
    failed: { row: Record<string, any>; reason: string }[];
  } | null>(null);

  const existingMobiles = new Set(
    existingMembers.map((m) => (m.mobile_number || '').replace(/\D/g, '').slice(-10)).filter(Boolean)
  );

  const handleDownloadTemplate = () => {
    const templateRow = {
      'Full Name': 'SAMPLE - Kumaravel R (Remove or keep as sample)',
      'Mobile Number': '9876543210',
      'Age': '28',
      'DOB': '',
      'Gender': 'Male',
      'Village Name': 'Kinathukadavu',
      'Street Name': 'Main Road',
      'Ward Number': '1',
      'Address': 'Kinathukadavu, Coimbatore',
      'Occupation': 'Farmer',
      'Blood Group': 'O+',
      'Email': '',
      'Volunteer Interest': 'Yes',
    };
    const ws = XLSX.utils.json_to_sheet([templateRow]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Members Template');
    XLSX.writeFile(wb, 'we_the_leaders_members_template.xlsx');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);

    const buffer = await file.arrayBuffer();
    const wb = XLSX.read(buffer, { type: 'array' });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, any>>(ws, { defval: '' });

    // Filter out the sample template row if left untouched
    const filtered = rows.filter(
      (r) => !String(r['Full Name'] || '').startsWith('SAMPLE -')
    );

    const cols = filtered.length > 0 ? Object.keys(filtered[0]) : [];
    const autoMap: Record<string, string> = {};
    for (const field of TARGET_FIELDS) {
      const match = cols.find((c) => (field.aliases as readonly string[]).includes(c.trim().toLowerCase()));
      if (match) autoMap[field.key] = match;
    }

    setHeaders(cols);
    setRawRows(filtered);
    setMapping(autoMap);
    setStep(2);
  };

  const normalizeMobile = (val: any) => String(val || '').replace(/\D/g, '').slice(-10);

  const classified = rawRows.map((row) => {
    const name = String(row[mapping.full_name] || '').trim();
    const mobile = normalizeMobile(row[mapping.mobile_number]);
    const isValid = Boolean(name) && /^[6-9]\d{9}$/.test(mobile);
    const isDuplicate = isValid && existingMobiles.has(mobile);
    return { row, name, mobile, isValid, isDuplicate };
  });

  const validNew = classified.filter((c) => c.isValid && !c.isDuplicate);
  const duplicates = classified.filter((c) => c.isDuplicate);
  const invalid = classified.filter((c) => !c.isValid);

  const handleStartImport = async () => {
    const toImport = skipDuplicates ? validNew : classified.filter((c) => c.isValid);
    setImporting(true);
    setProgress(0);

    let imported = 0;
    const failed: { row: Record<string, any>; reason: string }[] = [];

    for (let i = 0; i < toImport.length; i++) {
      const item = toImport[i];
      const r = item.row;
      try {
        await memberService.registerMember(
          {
            full_name: item.name,
            mobile_number: item.mobile,
            age: mapping.age && r[mapping.age] ? String(r[mapping.age]).trim() : '',
            date_of_birth: mapping.date_of_birth && r[mapping.date_of_birth] ? String(r[mapping.date_of_birth]).trim() : '',
            gender: mapping.gender ? String(r[mapping.gender] || '').trim() : '',
            village_name: mapping.village_name ? String(r[mapping.village_name] || '').trim() : '',
            street_name: mapping.street_name ? String(r[mapping.street_name] || '').trim() : '',
            ward_number: mapping.ward_number ? String(r[mapping.ward_number] || '').trim() : '',
            address: mapping.address ? String(r[mapping.address] || '').trim() : '',
            district: 'Coimbatore',
            occupation: mapping.occupation ? String(r[mapping.occupation] || '').trim() : '',
            blood_group: mapping.blood_group ? String(r[mapping.blood_group] || '').trim() : '',
            volunteer_willingness: mapping.volunteer_willingness ? String(r[mapping.volunteer_willingness] || '').trim() : '',
            blood_donation_willingness: '',
            skills: [],
            other_skills: '',
            voter_id_number: '',
            aadhaar_number: '',
            profile_photo_url: '',
            consent_given: true,
          },
          isTa ? 'ta' : 'en'
        );
        imported++;
      } catch (err: any) {
        failed.push({ row: r, reason: err?.message || 'Insert failed' });
      }
      setProgress(Math.round(((i + 1) / Math.max(toImport.length, 1)) * 100));
    }

    setResults({
      imported,
      skipped: skipDuplicates ? duplicates.length : 0,
      failed: [
        ...invalid.map((inv) => ({ row: inv.row, reason: 'Invalid or missing Full Name / Mobile Number' })),
        ...failed,
      ],
    });
    setImporting(false);
    setStep(3);
    await onImportComplete();
  };

  const handleDownloadFailed = () => {
    if (!results || results.failed.length === 0) return;
    const rows = results.failed.map((f) => ({ ...f.row, Error_Reason: f.reason }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Failed Records');
    XLSX.writeFile(wb, 'failed_member_imports.xlsx');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#20223E]/70 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-[#20223E] text-white rounded-t-2xl">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-[#91BD32]" />
            <h2 className="text-base font-black font-tamil">
              {isTa ? 'Excel மூலம் உறுப்பினர்களை இறக்குமதி செய்க' : 'Import Members from Excel'}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-white/10 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {step === 1 && (
            <div className="space-y-4">
              <div className="p-6 border-2 border-dashed border-slate-300 rounded-2xl text-center space-y-3 bg-[#F5F7FA]">
                <Upload className="w-8 h-8 text-[#2878B9] mx-auto" />
                <p className="text-sm font-bold text-[#20223E]">
                  {isTa ? '.xlsx, .xls அல்லது .csv கோப்பைத் தேர்ந்தெடுக்கவும்' : 'Select an .xlsx, .xls, or .csv file'}
                </p>
                <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#91BD32] hover:bg-[#80a82b] text-[#20223E] font-black text-xs cursor-pointer">
                  <span>{isTa ? 'கோப்பைத் தேர்ந்தெடுக்கவும்' : 'Choose Excel File'}</span>
                  <input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleFileChange} />
                </label>
              </div>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex items-center gap-2 text-xs font-bold text-[#2878B9] hover:underline cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{isTa ? 'மாதிரி Excel கோப்பைப் பதிவிறக்கவும்' : 'Download Sample Excel Template'}</span>
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#20223E]">File: {fileName}</span>
                <div className="flex gap-3 font-bold">
                  <span className="text-slate-600">Total: {rawRows.length}</span>
                  <span className="text-green-600">Valid New: {validNew.length}</span>
                  <span className="text-amber-600">Duplicates: {duplicates.length}</span>
                  <span className="text-red-600">Invalid: {invalid.length}</span>
                </div>
              </div>

              {/* Column Mapping */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl bg-[#F5F7FA] border border-slate-200 max-h-48 overflow-y-auto">
                {TARGET_FIELDS.map((f) => (
                  <div key={f.key} className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#20223E] truncate">{f.label}</span>
                    <select
                      value={mapping[f.key] || ''}
                      onChange={(e) => setMapping((prev) => ({ ...prev, [f.key]: e.target.value }))}
                      className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs max-w-[160px]"
                    >
                      <option value="">-- Skip --</option>
                      {headers.map((h) => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              {/* Preview first 10 */}
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 text-[#20223E] font-bold">
                    <tr>
                      <th className="p-2">Name</th>
                      <th className="p-2">Mobile</th>
                      <th className="p-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {classified.slice(0, 10).map((c, idx) => (
                      <tr key={idx} className="border-t border-slate-100">
                        <td className="p-2">{c.name || '-'}</td>
                        <td className="p-2">{c.mobile || '-'}</td>
                        <td className="p-2 font-bold">
                          {!c.isValid ? (
                            <span className="text-red-600">Invalid</span>
                          ) : c.isDuplicate ? (
                            <span className="text-amber-600">Duplicate</span>
                          ) : (
                            <span className="text-green-600">Ready</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <label className="flex items-center gap-2 text-xs font-bold text-[#20223E]">
                <input
                  type="checkbox"
                  checked={skipDuplicates}
                  onChange={(e) => setSkipDuplicates(e.target.checked)}
                />
                <span>Skip duplicate mobile numbers (recommended)</span>
              </label>

              {importing && (
                <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
                  <div className="bg-[#91BD32] h-2.5 transition-all" style={{ width: `${progress}%` }} />
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={importing}
                  onClick={() => setStep(1)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={importing || validNew.length === 0}
                  onClick={handleStartImport}
                  className="px-5 py-2.5 rounded-xl bg-[#91BD32] hover:bg-[#80a82b] text-[#20223E] font-black text-xs cursor-pointer disabled:opacity-50"
                >
                  {importing ? `Importing (${progress}%)...` : 'உறுப்பினர்களை இறக்குமதி செய்க'}
                </button>
              </div>
            </div>
          )}

          {step === 3 && results && (
            <div className="space-y-4 text-center">
              <CheckCircle2 className="w-12 h-12 text-[#91BD32] mx-auto" />
              <h3 className="text-lg font-black text-[#20223E]">Import Complete</h3>
              <div className="grid grid-cols-3 gap-3 text-xs font-bold">
                <div className="p-3 rounded-xl bg-green-50 text-green-700">Imported: {results.imported}</div>
                <div className="p-3 rounded-xl bg-amber-50 text-amber-700">Skipped: {results.skipped}</div>
                <div className="p-3 rounded-xl bg-red-50 text-red-700">Failed: {results.failed.length}</div>
              </div>
              {results.failed.length > 0 && (
                <button
                  type="button"
                  onClick={handleDownloadFailed}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-100 text-amber-800 text-xs font-bold cursor-pointer"
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>Download Failed Records</span>
                </button>
              )}
              <div>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-xl bg-[#20223E] text-white font-bold text-xs cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
