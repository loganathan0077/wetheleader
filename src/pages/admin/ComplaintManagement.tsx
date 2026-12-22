import React, { useState, useEffect, useMemo } from 'react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import {
  Complaint,
  ComplaintAttachment,
  ComplaintAuditLog,
  ComplaintAssignment,
  ComplaintStatus,
  ComplaintStatusHistory,
  ComplaintTeam,
  ComplaintUpdate,
  ComplaintVillage,
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  getComplaintStatusMeta,
} from '../../types/complaint';
import { complaintService } from '../../services/complaintService';
import {
  Search,
  Filter,
  Eye,
  X,
  CheckCircle2,
  Clock,
  Users,
  MessageSquare,
  Lock,
  Upload,
  MapPin,
  Phone,
  Mail,
  FileText,
  ExternalLink,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Plus,
  Building2,
  Shield,
  ArrowUpDown,
  Loader2,
  XCircle,
} from 'lucide-react';

export const ComplaintManagement: React.FC = () => {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [teams, setTeams] = useState<ComplaintTeam[]>([]);
  const [coordinators, setCoordinators] = useState<{ id: string; full_name: string; role: string }[]>([]);
  const [villages, setVillages] = useState<ComplaintVillage[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Sorting & Pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [filterVillage, setFilterVillage] = useState('');
  const [filterWard, setFilterWard] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterTeam, setFilterTeam] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Detail Modal State
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [attachments, setAttachments] = useState<ComplaintAttachment[]>([]);
  const [history, setHistory] = useState<ComplaintStatusHistory[]>([]);
  const [updates, setUpdates] = useState<ComplaintUpdate[]>([]);
  const [assignments, setAssignments] = useState<ComplaintAssignment[]>([]);
  const [auditLogs, setAuditLogs] = useState<ComplaintAuditLog[]>([]);

  // Admin Action Form States inside Modal
  const [newStatus, setNewStatus] = useState<ComplaintStatus>('received');
  const [publicNote, setPublicNote] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [evidenceFiles, setEvidenceFiles] = useState<{ file: File; previewUrl: string }[]>([]);
  const [evidenceError, setEvidenceError] = useState<string | null>(null);
  const [evidenceUploadProgress, setEvidenceUploadProgress] = useState<string | null>(null);
  const [togglingEvidenceId, setTogglingEvidenceId] = useState<string | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [assignTeamId, setAssignTeamId] = useState('');
  const [assignUserId, setAssignUserId] = useState('');
  const [assignNote, setAssignNote] = useState('');
  const [updateTitle, setUpdateTitle] = useState('');
  const [updateMessage, setUpdateMessage] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [actionToast, setActionToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Village Manager Modal
  const [showVillageModal, setShowVillageModal] = useState(false);
  const [newVillageEn, setNewVillageEn] = useState('');
  const [newVillageTa, setNewVillageTa] = useState('');

  const [loadError, setLoadError] = useState<string | null>(null);

  const loadAll = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [cmpList, teamList, coordList, villageList] = await Promise.all([
        complaintService.getAllComplaintsAdmin(),
        complaintService.getAdminTeams(),
        complaintService.getAdminCoordinators(),
        complaintService.getAllVillagesAdmin(),
      ]);
      setComplaints(cmpList);
      setTeams(teamList);
      setCoordinators(coordList);
      setVillages(villageList);
    } catch (err: any) {
      setLoadError(err?.message || 'Failed to load complaints from database.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();

    if (!isSupabaseConfigured || !supabase) return;
    const channel = supabase
      .channel('wtl_complaints_admin_realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'wtl_complaints' },
        () => {
          void loadAll();
        }
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, []);

  const stats = useMemo(() => complaintService.computeStats(complaints), [complaints]);

  const uniqueVillagesInComplaints = useMemo(
    () => Array.from(new Set(complaints.map((c) => c.village).filter(Boolean))).sort(),
    [complaints]
  );

  const uniqueWards = useMemo(
    () => Array.from(new Set(complaints.map((c) => c.ward_number).filter(Boolean) as string[])).sort(),
    [complaints]
  );

  const filteredComplaints = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = complaints.filter((c) => {
      if (q) {
        const matchesSearch =
          c.complaint_number.toLowerCase().includes(q) ||
          c.full_name.toLowerCase().includes(q) ||
          c.mobile_number.toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q);
        if (!matchesSearch) return false;
      }
      if (filterVillage && c.village !== filterVillage) return false;
      if (filterWard && c.ward_number !== filterWard) return false;
      if (filterCategory && c.category !== filterCategory) return false;
      if (filterStatus && c.status !== filterStatus) return false;
      if (filterTeam && c.assigned_team_id !== filterTeam) return false;
      if (filterDate) {
        const cmpDate = new Date(c.created_at).toISOString().slice(0, 10);
        if (cmpDate !== filterDate) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      const ta = new Date(a.created_at).getTime();
      const tb = new Date(b.created_at).getTime();
      return sortOrder === 'newest' ? tb - ta : ta - tb;
    });

    return list;
  }, [
    complaints,
    searchQuery,
    filterVillage,
    filterWard,
    filterCategory,
    filterStatus,
    filterTeam,
    filterDate,
    sortOrder,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredComplaints.length / pageSize));
  const paginatedComplaints = filteredComplaints.slice((page - 1) * pageSize, page * pageSize);

  const openComplaintDetail = async (cmp: Complaint) => {
    setSelectedComplaint(cmp);
    setNewStatus(cmp.status);
    setAssignTeamId(cmp.assigned_team_id || '');
    setAssignUserId(cmp.assigned_user_id || '');
    setPublicNote('');
    setInternalNote('');
    setAssignNote('');
    setUpdateTitle('');
    setUpdateMessage('');
    setActionToast(null);
    setDetailLoading(true);
    try {
      const details = await complaintService.getComplaintDetailsAdmin(cmp.id);
      setAttachments(details.attachments);
      setHistory(details.history);
      setUpdates(details.updates);
      setAssignments(details.assignments);
      setAuditLogs(details.auditLogs);
    } finally {
      setDetailLoading(false);
    }
  };

  const showToast = (type: 'ok' | 'err', text: string) => {
    setActionToast({ type, text });
    setTimeout(() => setActionToast(null), 4000);
  };

  const handleStatusUpdate = async () => {
    if (!selectedComplaint) return;
    setActionBusy(true);
    try {
      const res = await complaintService.updateComplaintStatusAdmin(
        selectedComplaint.id,
        newStatus,
        publicNote,
        internalNote
      );
      if (res.success) {
        if (evidenceFiles.length > 0) {
          const isPub = Boolean(publicNote.trim());
          for (let i = 0; i < evidenceFiles.length; i++) {
            const item = evidenceFiles[i];
            setEvidenceUploadProgress(`Uploading photo ${i + 1} of ${evidenceFiles.length} to R2...`);
            const upRes = await complaintService.uploadActionEvidencePhoto(
              selectedComplaint.id,
              selectedComplaint.complaint_number,
              null,
              item.file,
              isPub
            );
            if (!upRes.success) {
              setEvidenceError(upRes.error || 'Failed to upload action evidence photo.');
              showToast('err', upRes.error || 'Failed to upload action evidence photo.');
            }
          }
          setEvidenceUploadProgress(null);
          evidenceFiles.forEach((e) => URL.revokeObjectURL(e.previewUrl));
          setEvidenceFiles([]);
        }
        showToast('ok', 'Status & notes updated successfully.');
        setPublicNote('');
        setInternalNote('');
        await loadAll();
        const updatedCmp = { ...selectedComplaint, status: newStatus };
        setSelectedComplaint(updatedCmp);
        const details = await complaintService.getComplaintDetailsAdmin(selectedComplaint.id);
        setAttachments(details.attachments);
        setHistory(details.history);
        setAuditLogs(details.auditLogs);
      } else {
        showToast('err', res.error || 'Failed to update status.');
      }
    } finally {
      setActionBusy(false);
    }
  };

  const handleCloseComplaintQuick = async (cmp: Complaint) => {
    if (!window.confirm(`Close complaint ${cmp.complaint_number}?`)) return;
    const res = await complaintService.updateComplaintStatusAdmin(
      cmp.id,
      'closed',
      'புகார் முடிக்கப்பட்டது / Complaint closed by administrator.',
      'Closed from admin table quick action.'
    );
    if (res.success) {
      await loadAll();
      if (selectedComplaint?.id === cmp.id) {
        setSelectedComplaint({ ...cmp, status: 'closed' });
      }
    }
  };

  const handleAssignTeam = async () => {
    if (!selectedComplaint || !assignTeamId) return;
    setActionBusy(true);
    try {
      const teamObj = teams.find((t) => t.id === assignTeamId);
      const res = await complaintService.assignTeamAdmin(
        selectedComplaint.id,
        assignTeamId,
        teamObj?.team_name || '',
        assignUserId || null,
        assignNote
      );
      if (res.success) {
        showToast('ok', `Assigned to ${teamObj?.team_name || 'team'}.`);
        setAssignNote('');
        await loadAll();
        setSelectedComplaint({
          ...selectedComplaint,
          assigned_team_id: assignTeamId,
          assigned_team_name: teamObj?.team_name || null,
          assigned_user_id: assignUserId || null,
        });
        const details = await complaintService.getComplaintDetailsAdmin(selectedComplaint.id);
        setAssignments(details.assignments);
        setAuditLogs(details.auditLogs);
      } else {
        showToast('err', res.error || 'Team assignment failed.');
      }
    } finally {
      setActionBusy(false);
    }
  };

  const handleAddPublicUpdate = async () => {
    if (!selectedComplaint) return;
    setActionBusy(true);
    try {
      const res = await complaintService.addPublicUpdateAdmin(
        selectedComplaint.id,
        updateTitle,
        updateMessage
      );
      if (res.success) {
        showToast('ok', 'Public citizen update published.');
        setUpdateTitle('');
        setUpdateMessage('');
        const details = await complaintService.getComplaintDetailsAdmin(selectedComplaint.id);
        setUpdates(details.updates);
        setAuditLogs(details.auditLogs);
      } else {
        showToast('err', res.error || 'Failed to add public update.');
      }
    } finally {
      setActionBusy(false);
    }
  };

  const handleEvidenceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedComplaint) return;
    setActionBusy(true);
    try {
      const res = await complaintService.uploadActionEvidenceAdmin(
        selectedComplaint.id,
        selectedComplaint.complaint_number,
        file
      );
      if (res.success) {
        showToast('ok', 'Action evidence uploaded.');
        const details = await complaintService.getComplaintDetailsAdmin(selectedComplaint.id);
        setAttachments(details.attachments);
      } else {
        showToast('err', res.error || 'Upload failed.');
      }
    } finally {
      setActionBusy(false);
      e.target.value = '';
    }
  };

  const handleAddVillage = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await complaintService.addVillage(newVillageEn, newVillageTa);
    if (res.success) {
      setNewVillageEn('');
      setNewVillageTa('');
      const updated = await complaintService.getAllVillagesAdmin();
      setVillages(updated);
    }
  };

  const resetFilters = () => {
    setSearchQuery('');
    setFilterVillage('');
    setFilterWard('');
    setFilterCategory('');
    setFilterStatus('');
    setFilterTeam('');
    setFilterDate('');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#20223E] font-tamil">
            Public Grievances / மக்கள் குறைகள் மேலாண்மை
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Review citizen complaints, assign teams, publish updates, and track resolution history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowVillageModal(true)}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-[#20223E] flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <MapPin className="w-4 h-4 text-[#E98A32]" />
            <span>Manage Villages ({villages.length})</span>
          </button>

          <button
            type="button"
            onClick={loadAll}
            className="px-3.5 py-2 rounded-xl bg-[#20223E] hover:bg-[#2d3056] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 text-[#91BD32] ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {[
          { label: 'Total', value: stats.total, color: 'border-slate-300 text-[#20223E]' },
          { label: 'New (Received)', value: stats.received, color: 'border-blue-300 text-blue-700' },
          { label: 'Under Review', value: stats.under_review, color: 'border-indigo-300 text-indigo-700' },
          { label: 'Forwarded', value: stats.forwarded, color: 'border-purple-300 text-purple-700' },
          { label: 'In Progress', value: stats.action_in_progress, color: 'border-orange-300 text-[#E98A32]' },
          { label: 'Resolved', value: stats.resolved, color: 'border-emerald-300 text-emerald-700' },
          { label: 'Closed', value: stats.closed, color: 'border-slate-400 text-slate-700' },
        ].map((card) => (
          <div
            key={card.label}
            className={`bg-white rounded-2xl p-4 border-l-4 shadow-xs border border-slate-200 ${card.color}`}
          >
            <span className="text-[11px] font-bold text-slate-500 uppercase block">
              {card.label}
            </span>
            <span className="text-2xl font-black mt-1 block">{card.value}</span>
          </div>
        ))}
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-[#20223E] uppercase tracking-wider flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-[#91BD32]" />
            <span>Search & Filters</span>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSortOrder((s) => (s === 'newest' ? 'oldest' : 'newest'))}
              className="text-xs font-bold text-[#2878B9] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>Sort: {sortOrder === 'newest' ? 'Newest First' : 'Oldest First'}</span>
            </button>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-bold text-slate-500 hover:text-red-600 cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search ID, Name, Mobile, Title..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#91BD32]"
            />
          </div>

          <select
            value={filterVillage}
            onChange={(e) => {
              setFilterVillage(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
          >
            <option value="">All Villages</option>
            {uniqueVillagesInComplaints.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>

          <select
            value={filterWard}
            onChange={(e) => {
              setFilterWard(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
          >
            <option value="">All Wards</option>
            {uniqueWards.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>

          <select
            value={filterCategory}
            onChange={(e) => {
              setFilterCategory(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white font-tamil"
          >
            <option value="">All Categories</option>
            {COMPLAINT_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.labelTa}
              </option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => {
              setFilterStatus(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
          >
            <option value="">All Statuses</option>
            {COMPLAINT_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.labelEn} ({s.labelTa})
              </option>
            ))}
          </select>

          <select
            value={filterTeam}
            onChange={(e) => {
              setFilterTeam(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
          >
            <option value="">All Teams</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.team_name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={filterDate}
            onChange={(e) => {
              setFilterDate(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
          />
        </div>
      </div>

      {/* Complaints Table */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#20223E] text-white text-[11px] uppercase tracking-wider">
                <th className="p-3">Complaint ID</th>
                <th className="p-3">Name</th>
                <th className="p-3">Mobile</th>
                <th className="p-3">Village</th>
                <th className="p-3">Ward</th>
                <th className="p-3">Category</th>
                <th className="p-3">Title</th>
                <th className="p-3">Date</th>
                <th className="p-3">Assigned Team</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={11} className="p-8 text-center text-slate-500">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-[#91BD32]" />
                    Loading complaints...
                  </td>
                </tr>
              ) : paginatedComplaints.length === 0 ? (
                <tr>
                  <td colSpan={11} className="p-8 text-center text-slate-500">
                    No complaints match your current filters.
                  </td>
                </tr>
              ) : (
                paginatedComplaints.map((cmp) => {
                  const meta = getComplaintStatusMeta(cmp.status);
                  return (
                    <tr key={cmp.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-3 font-mono font-bold text-[#20223E] whitespace-nowrap">
                        {cmp.complaint_number}
                      </td>
                      <td className="p-3 font-semibold text-[#20223E] whitespace-nowrap">
                        {cmp.full_name}
                      </td>
                      <td className="p-3 font-mono whitespace-nowrap">{cmp.mobile_number}</td>
                      <td className="p-3 whitespace-nowrap">{cmp.village}</td>
                      <td className="p-3 whitespace-nowrap">{cmp.ward_number || '-'}</td>
                      <td className="p-3 font-tamil max-w-[160px] truncate" title={cmp.category}>
                        {cmp.category}
                      </td>
                      <td className="p-3 font-semibold max-w-[180px] truncate font-tamil" title={cmp.title}>
                        {cmp.title}
                      </td>
                      <td className="p-3 whitespace-nowrap text-slate-500">
                        {new Date(cmp.created_at).toLocaleDateString('en-IN')}
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        {cmp.assigned_team_name ? (
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[#20223E] font-semibold">
                            {cmp.assigned_team_name}
                          </span>
                        ) : (
                          <span className="text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border ${meta.badgeClass}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
                          <span>{meta.labelEn}</span>
                        </span>
                      </td>
                      <td className="p-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openComplaintDetail(cmp)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#20223E] hover:bg-[#2d3056] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                            title="View & Manage Complaint"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#91BD32]" />
                            <span>View</span>
                          </button>
                          {cmp.status !== 'closed' && (
                            <button
                              type="button"
                              onClick={() => handleCloseComplaintQuick(cmp)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 cursor-pointer"
                              title="Close Complaint"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <span>
            Showing {filteredComplaints.length === 0 ? 0 : (page - 1) * pageSize + 1}–
            {Math.min(page * pageSize, filteredComplaints.length)} of {filteredComplaints.length}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="p-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-bold">
              Page {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="p-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* =========================================================================
          COMPLAINT DETAILS & MANAGEMENT MODAL
         ========================================================================= */}
      {selectedComplaint && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            {/* Modal Header */}
            <div className="bg-[#20223E] text-white px-6 py-4 flex items-center justify-between border-b-2 border-[#91BD32]">
              <div>
                <span className="text-[11px] font-mono text-[#91BD32] font-bold">
                  {selectedComplaint.complaint_number}
                </span>
                <h2 className="text-lg font-black font-tamil">{selectedComplaint.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedComplaint(null)}
                className="p-2 rounded-xl hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
              {actionToast && (
                <div
                  className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                    actionToast.type === 'ok'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-red-50 text-red-700 border border-red-200'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{actionToast.text}</span>
                </div>
              )}

              {/* Citizen & Location Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-[#F5F7FA] border border-slate-200 space-y-2 text-xs">
                  <h3 className="font-black text-[#20223E] uppercase tracking-wider flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-[#E98A32]" />
                    <span>Personal Contact Info (Admin Only)</span>
                  </h3>
                  <p><strong>Name:</strong> {selectedComplaint.full_name}</p>
                  <p className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-[#2878B9]" />
                    <span className="font-mono font-bold">{selectedComplaint.mobile_number}</span>
                  </p>
                  {selectedComplaint.email && (
                    <p className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span>{selectedComplaint.email}</span>
                    </p>
                  )}
                  <p>
                    <strong>Address:</strong> {selectedComplaint.street_area},{' '}
                    {selectedComplaint.ward_number ? `${selectedComplaint.ward_number}, ` : ''}
                    {selectedComplaint.village}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#F5F7FA] border border-slate-200 space-y-2 text-xs">
                  <h3 className="font-black text-[#20223E] uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-[#91BD32]" />
                    <span>Complaint Details</span>
                  </h3>
                  <p className="font-tamil"><strong>Category:</strong> {selectedComplaint.category}</p>
                  {selectedComplaint.problem_location && (
                    <p className="font-tamil"><strong>Location:</strong> {selectedComplaint.problem_location}</p>
                  )}
                  {selectedComplaint.landmark && (
                    <p className="font-tamil"><strong>Landmark:</strong> {selectedComplaint.landmark}</p>
                  )}
                  <p>
                    <strong>Submitted:</strong>{' '}
                    {new Date(selectedComplaint.created_at).toLocaleString('en-IN')}
                  </p>
                  <p>
                    <strong>Assigned Team:</strong>{' '}
                    {selectedComplaint.assigned_team_name || 'Unassigned'}
                  </p>
                </div>
              </div>

              {/* Full Description */}
              <div className="p-4 rounded-2xl bg-white border border-slate-200">
                <span className="text-[11px] font-black text-slate-400 uppercase block mb-1">
                  Full Description
                </span>
                <p className="text-sm text-[#20223E] whitespace-pre-wrap font-tamil leading-relaxed">
                  {selectedComplaint.description}
                </p>
              </div>

              {/* Attachments & Action Evidence */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-black text-[#20223E] uppercase tracking-wider">
                    Private Attachments & Action Evidence ({attachments.length})
                  </h3>
                  <label className="px-3 py-1.5 rounded-xl bg-[#20223E] hover:bg-[#2d3056] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#91BD32]" />
                    <span>Upload Action Evidence</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                      onChange={handleEvidenceUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {detailLoading ? (
                  <p className="text-xs text-slate-500">Loading attachments...</p>
                ) : attachments.length === 0 ? (
                  <p className="text-xs text-slate-400">No files attached.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {attachments.map((att) => {
                      const isImage = att.file_type?.startsWith('image/');
                      return (
                        <div
                          key={att.id}
                          className="p-2.5 rounded-xl bg-white border border-slate-200 text-xs space-y-2"
                        >
                          {isImage && att.signedUrl && (
                            <button
                              type="button"
                              onClick={() => setPreviewImageUrl(att.signedUrl!)}
                              className="w-full h-32 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 cursor-pointer block"
                              title="Click to preview full image"
                            >
                              <img
                                src={att.signedUrl}
                                alt={att.original_filename}
                                className="w-full h-full object-cover hover:scale-105 transition-transform"
                              />
                            </button>
                          )}
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-bold text-[#20223E] truncate">
                                {att.original_filename}
                              </p>
                              <p className="text-[10px] text-slate-400">
                                {att.is_action_evidence ? 'Action Evidence' : 'Citizen Upload'} &bull;{' '}
                                {(att.file_size / (1024 * 1024)).toFixed(2)} MB
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 flex-shrink-0">
                              {att.is_action_evidence && (
                                <button
                                  type="button"
                                  disabled={togglingEvidenceId === att.id}
                                  onClick={async () => {
                                    if (!selectedComplaint) return;
                                    const nextPub = !att.is_published;
                                    setTogglingEvidenceId(att.id);
                                    try {
                                      const res = await complaintService.toggleEvidencePublished(att.id, nextPub);
                                      if (res.success) {
                                        showToast('ok', nextPub ? 'Evidence published to tracking page.' : 'Evidence set to private.');
                                        const details = await complaintService.getComplaintDetailsAdmin(selectedComplaint.id);
                                        setAttachments(details.attachments);
                                      } else {
                                        showToast('err', res.error || 'Failed to update visibility.');
                                      }
                                    } finally {
                                      setTogglingEvidenceId(null);
                                    }
                                  }}
                                  className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer disabled:opacity-50 ${
                                    att.is_published
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                                  }`}
                                >
                                  {togglingEvidenceId === att.id
                                    ? 'Updating...'
                                    : att.is_published
                                      ? 'Published'
                                      : 'Private'}
                                </button>
                              )}
                              {att.signedUrl && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    isImage
                                      ? setPreviewImageUrl(att.signedUrl!)
                                      : window.open(att.signedUrl!, '_blank', 'noopener,noreferrer')
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#2878B9] font-bold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <span>View</span>
                                  <ExternalLink className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Action Panels: Status Update, Team Assignment, Public Update */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* 1. Update Status + Internal/Public Notes */}
                <div className="p-4 rounded-2xl border border-slate-200 space-y-3">
                  <h3 className="text-xs font-black text-[#20223E] uppercase flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-[#91BD32]" />
                    <span>Update Status & Notes</span>
                  </h3>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as ComplaintStatus)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                  >
                    {COMPLAINT_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.labelEn} ({s.labelTa})
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={2}
                    value={publicNote}
                    onChange={(e) => setPublicNote(e.target.value)}
                    placeholder="Public note (visible on tracking page, TA/EN)..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-tamil"
                  />
                  <div className="relative">
                    <Lock className="w-3.5 h-3.5 text-amber-600 absolute left-2.5 top-2.5" />
                    <textarea
                      rows={2}
                      value={internalNote}
                      onChange={(e) => setInternalNote(e.target.value)}
                      placeholder="Internal admin note (PRIVATE - never shown publicly)..."
                      className="w-full pl-8 pr-3 py-2 rounded-xl border border-amber-300 bg-amber-50/40 text-xs"
                    />
                  </div>

                  {/* ACTION EVIDENCE PHOTOS (Max 2 per status update) */}
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-[#20223E] uppercase tracking-wide">
                        Action Evidence Photos / செயல் நடவடிக்கை புகைப்படங்கள்
                      </span>
                      <span className="text-[10px] font-semibold text-slate-500">
                        Maximum 2 photos ({evidenceFiles.length}/2)
                      </span>
                    </div>
                    {evidenceFiles.length < 2 && (
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-[#20223E] cursor-pointer">
                        <span>+ Add Photo (JPG/PNG/WEBP, max 5MB)</span>
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                          multiple
                          className="hidden"
                          onChange={(e) => {
                            setEvidenceError(null);
                            const picked = Array.from(e.target.files || []);
                            e.target.value = '';
                            if (evidenceFiles.length + picked.length > 2) {
                              setEvidenceError('Maximum 2 photos allowed per status update.');
                              return;
                            }
                            const valid: { file: File; previewUrl: string }[] = [];
                            for (const f of picked) {
                              if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(f.type)) {
                                setEvidenceError('Only JPG, JPEG, PNG, and WEBP images are supported.');
                                return;
                              }
                              if (f.size > 5 * 1024 * 1024) {
                                setEvidenceError('Each photo must be 5 MB or less.');
                                return;
                              }
                              valid.push({ file: f, previewUrl: URL.createObjectURL(f) });
                            }
                            setEvidenceFiles((prev) => [...prev, ...valid]);
                          }}
                        />
                      </label>
                    )}
                    {evidenceUploadProgress && (
                      <p className="text-[11px] text-[#2878B9] font-semibold">{evidenceUploadProgress}</p>
                    )}
                    {evidenceError && (
                      <p className="text-[11px] text-red-600 font-semibold">{evidenceError}</p>
                    )}
                    {evidenceFiles.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {evidenceFiles.map((item, idx) => (
                          <div key={idx} className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                            <img src={item.previewUrl} alt={item.file.name} className="w-full h-28 object-cover" />
                            <button
                              type="button"
                              onClick={() => {
                                URL.revokeObjectURL(item.previewUrl);
                                setEvidenceFiles((prev) => prev.filter((_, i) => i !== idx));
                              }}
                              className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-red-600 text-white text-[10px] font-bold cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={handleStatusUpdate}
                    className="w-full py-2.5 rounded-xl bg-[#91BD32] hover:bg-[#80a82b] text-[#20223E] font-black text-xs cursor-pointer"
                  >
                    {actionBusy ? 'Saving & Uploading...' : 'Save Status Update'}
                  </button>
                </div>

                {/* 2. Assign Team */}
                <div className="p-4 rounded-2xl border border-slate-200 space-y-3">
                  <h3 className="text-xs font-black text-[#20223E] uppercase flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-[#2878B9]" />
                    <span>Assign Team & Member</span>
                  </h3>
                  <select
                    value={assignTeamId}
                    onChange={(e) => setAssignTeamId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                  >
                    <option value="">-- Select Internal Team --</option>
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.team_name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={assignUserId}
                    onChange={(e) => setAssignUserId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                  >
                    <option value="">-- Optional Individual Assignee --</option>
                    {coordinators.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.full_name} ({u.role})
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={2}
                    value={assignNote}
                    onChange={(e) => setAssignNote(e.target.value)}
                    placeholder="Assignment note (internal)..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                  <button
                    type="button"
                    disabled={actionBusy || !assignTeamId}
                    onClick={handleAssignTeam}
                    className="w-full py-2.5 rounded-xl bg-[#2878B9] hover:bg-[#22669e] disabled:opacity-50 text-white font-bold text-xs cursor-pointer"
                  >
                    Assign Team
                  </button>
                </div>

                {/* 3. Publish Public Update */}
                <div className="p-4 rounded-2xl border border-slate-200 space-y-3">
                  <h3 className="text-xs font-black text-[#20223E] uppercase flex items-center gap-1.5">
                    <MessageSquare className="w-4 h-4 text-[#E98A32]" />
                    <span>Publish Citizen Update</span>
                  </h3>
                  <input
                    type="text"
                    value={updateTitle}
                    onChange={(e) => setUpdateTitle(e.target.value)}
                    placeholder="Update title (Tamil or English)..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-tamil"
                  />
                  <textarea
                    rows={4}
                    value={updateMessage}
                    onChange={(e) => setUpdateMessage(e.target.value)}
                    placeholder="Public message visible on tracking page..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-tamil"
                  />
                  <button
                    type="button"
                    disabled={actionBusy || !updateTitle.trim() || !updateMessage.trim()}
                    onClick={handleAddPublicUpdate}
                    className="w-full py-2.5 rounded-xl bg-[#20223E] hover:bg-[#2d3056] disabled:opacity-50 text-white font-bold text-xs cursor-pointer"
                  >
                    Publish Public Update
                  </button>
                </div>
              </div>

              {/* History, Public Updates, Assignments, Audit */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-2xl border border-slate-200 space-y-2">
                  <h3 className="font-black text-[#20223E] uppercase">Status & Internal Notes History</h3>
                  {history.length === 0 ? (
                    <p className="text-slate-400">No history yet.</p>
                  ) : (
                    history.map((h) => (
                      <div key={h.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                        <div className="flex justify-between font-bold text-[#20223E]">
                          <span>{getComplaintStatusMeta(h.new_status).labelEn}</span>
                          <span className="text-[10px] text-slate-400">
                            {new Date(h.created_at).toLocaleString('en-IN')}
                          </span>
                        </div>
                        {h.public_note && (
                          <p className="text-slate-600 font-tamil">Public: {h.public_note}</p>
                        )}
                        {h.internal_note && (
                          <p className="text-amber-800 bg-amber-50 px-2 py-1 rounded border border-amber-200">
                            Internal: {h.internal_note}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>

                <div className="p-4 rounded-2xl border border-slate-200 space-y-2">
                  <h3 className="font-black text-[#20223E] uppercase">
                    Published Updates & Audit Trail
                  </h3>
                  {updates.map((u) => (
                    <div key={u.id} className="p-2.5 rounded-xl bg-emerald-50/50 border border-emerald-200">
                      <p className="font-bold text-[#20223E] font-tamil">{u.update_title}</p>
                      <p className="text-slate-600 font-tamil">{u.public_message}</p>
                    </div>
                  ))}
                  {assignments.map((a) => (
                    <div key={a.id} className="p-2 rounded-xl bg-blue-50/50 border border-blue-200 text-[11px]">
                      Assigned to <strong>{a.team_name}</strong> on{' '}
                      {new Date(a.assigned_at).toLocaleString('en-IN')}
                    </div>
                  ))}
                  {auditLogs.map((log) => (
                    <div key={log.id} className="text-[11px] text-slate-500 border-t border-slate-100 pt-1">
                      [{new Date(log.created_at).toLocaleTimeString('en-IN')}] {log.action} by{' '}
                      {log.actor_email || 'admin'}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MANAGE VILLAGES MODAL
         ========================================================================= */}
      {showVillageModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-black text-[#20223E] flex items-center gap-2">
                <Building2 className="w-5 h-5 text-[#91BD32]" />
                <span>Manage Villages / Towns</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowVillageModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddVillage} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={newVillageEn}
                onChange={(e) => setNewVillageEn(e.target.value)}
                placeholder="Village Name (English)"
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
              <input
                type="text"
                required
                value={newVillageTa}
                onChange={(e) => setNewVillageTa(e.target.value)}
                placeholder="ஊர் பெயர் (தமிழ்)"
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-tamil"
              />
              <button
                type="submit"
                className="sm:col-span-2 py-2 rounded-xl bg-[#91BD32] hover:bg-[#80a82b] text-[#20223E] font-black text-xs flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Village</span>
              </button>
            </form>

            <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
              {villages.map((v) => (
                <div key={v.id} className="px-3 py-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#20223E] font-tamil">
                    {v.name_ta} ({v.name_en})
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await complaintService.toggleVillageActive(v.id, !v.is_active);
                      const updated = await complaintService.getAllVillagesAdmin();
                      setVillages(updated);
                    }}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer ${
                      v.is_active
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-500 border border-slate-200'
                    }`}
                  >
                    {v.is_active ? 'Active' : 'Hidden'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {/* Full Image Preview Lightbox */}
      {previewImageUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setPreviewImageUrl(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] w-full flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewImageUrl(null)}
              className="self-end mb-2 px-3 py-1 rounded-lg bg-white text-[#20223E] text-xs font-bold cursor-pointer"
            >
              Close
            </button>
            <img
              src={previewImageUrl}
              alt="Action Evidence Preview"
              className="max-h-[80vh] w-auto rounded-xl object-contain bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
};
