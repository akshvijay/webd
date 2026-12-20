import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Download,
  Edit3,
  Eye,
  FileHeart,
  FileText,
  Paperclip,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  LabMetric,
  MedicalReport,
  ReportAttachment,
  ReportCategory,
  ReportStatus,
} from '../../types/medical';
import {
  formatArchiveHeaderDate,
  formatDate,
  formatFileSize,
  generateId,
} from '../../utils/formatters';
import { Badge, type BadgeTone } from '../ui/Badge';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { EmptyState } from '../ui/EmptyState';
import { Modal } from '../ui/Modal';

interface MedicalReportsViewProps {
  reports: MedicalReport[];
  onSaveReport: (item: MedicalReport) => void;
  onDeleteReport: (id: string) => void;
  createModalRequested: boolean;
  onDismissCreateRequest: () => void;
}

const CATEGORIES: ReportCategory[] = [
  'Lab Result',
  'Imaging',
  'Clinical Note',
  'Discharge Summary',
  'Vaccination',
  'Pathology',
];

const STATUS_BADGE: Record<ReportStatus, { label: string; tone: BadgeTone }> = {
  normal: { label: 'Normal', tone: 'sage' },
  attention: { label: 'Needs Review', tone: 'amber' },
  reviewed: { label: 'Reviewed', tone: 'teal' },
};

const MAX_ATTACHMENT_BYTES = 1.5 * 1024 * 1024;

function createBlankReport(): Omit<MedicalReport, 'id' | 'updatedAt'> {
  return {
    title: '',
    category: 'Lab Result',
    date: new Date().toISOString().slice(0, 10),
    provider: '',
    facility: '',
    status: 'normal',
    summary: '',
    keyFindings: [],
    attachment: undefined,
  };
}

export function MedicalReportsView({
  reports,
  onSaveReport,
  onDeleteReport,
  createModalRequested,
  onDismissCreateRequest,
}: MedicalReportsViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | ReportCategory>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [localModalOpen, setLocalModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(createBlankReport());
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [viewingReport, setViewingReport] = useState<MedicalReport | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MedicalReport | null>(null);

  const modalOpen = localModalOpen || createModalRequested;

  const closeModal = () => {
    setLocalModalOpen(false);
    setEditingId(null);
    setForm(createBlankReport());
    setUploadError(null);
    if (createModalRequested) onDismissCreateRequest();
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm(createBlankReport());
    setUploadError(null);
    setLocalModalOpen(true);
  };

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return [...reports]
      .filter((r) => (categoryFilter === 'all' ? true : r.category === categoryFilter))
      .filter((r) =>
        q
          ? r.title.toLowerCase().includes(q) ||
            r.provider.toLowerCase().includes(q) ||
            r.facility.toLowerCase().includes(q) ||
            r.summary.toLowerCase().includes(q) ||
            r.keyFindings.some((f) => f.label.toLowerCase().includes(q))
          : true
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [reports, categoryFilter, searchTerm]);

  const openEdit = (rep: MedicalReport) => {
    setEditingId(rep.id);
    setForm({
      title: rep.title,
      category: rep.category,
      date: rep.date,
      provider: rep.provider,
      facility: rep.facility,
      status: rep.status,
      summary: rep.summary,
      keyFindings: rep.keyFindings.map((k) => ({ ...k })),
      attachment: rep.attachment,
    });
    setUploadError(null);
    setLocalModalOpen(true);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > MAX_ATTACHMENT_BYTES) {
      setUploadError(
        `File is ${formatFileSize(file.size)}. Please choose a file under 1.5 MB so it fits safely in browser storage.`
      );
      return;
    }

    setUploadError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const attachment: ReportAttachment = {
        name: file.name,
        type: file.type || 'application/octet-stream',
        size: file.size,
        dataUrl: String(reader.result ?? ''),
      };
      setForm((prev) => ({ ...prev, attachment }));
    };
    reader.readAsDataURL(file);
  };

  const handleAddMetric = () => {
    setForm((prev) => ({
      ...prev,
      keyFindings: [
        ...prev.keyFindings,
        { label: '', value: '', unit: '', flag: 'normal' },
      ],
    }));
  };

  const handleMetricChange = (index: number, patch: Partial<LabMetric>) => {
    setForm((prev) => ({
      ...prev,
      keyFindings: prev.keyFindings.map((item, idx) =>
        idx === index ? { ...item, ...patch } : item
      ),
    }));
  };

  const handleRemoveMetric = (index: number) => {
    setForm((prev) => ({
      ...prev,
      keyFindings: prev.keyFindings.filter((_, idx) => idx !== index),
    }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedFindings = form.keyFindings
      .filter((k) => k.label.trim() && k.value.trim())
      .map((k) => ({
        label: k.label.trim(),
        value: k.value.trim(),
        unit: k.unit?.trim() || undefined,
        flag: k.flag ?? 'normal',
      }));

    onSaveReport({
      ...form,
      id: editingId ?? generateId('rep'),
      keyFindings: cleanedFindings,
      updatedAt: new Date().toISOString(),
    });
    closeModal();
  };

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.14em] text-[#667067]">
            {formatArchiveHeaderDate()} · MY PRIVATE ARCHIVE
          </p>
          <h1 className="font-serif-editorial mt-1.5 text-3xl font-semibold tracking-tight text-[#1C241E] sm:text-[36px]">
            Medical folders.
          </h1>
          <p className="mt-1 text-sm text-[#5D665E]">
            Lab panels, imaging scans, vaccination certificates, and clinical summaries.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex shrink-0 items-center gap-2 self-start rounded-xl bg-[#1E462F] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#173725] sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Add report
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col justify-between gap-3 xl:flex-row xl:items-center">
        <div className="flex flex-wrap gap-1.5">
          {(['all', ...CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                categoryFilter === cat
                  ? 'bg-[#1E462F] text-white shadow-2xs'
                  : 'border border-[#E2DFD5] bg-white text-[#555E55] hover:bg-[#F4F2EC]'
              }`}
            >
              {cat === 'all' ? 'All Folders' : cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-68">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A837B]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search labs, biomarkers, clinics..."
            className="w-full rounded-xl border border-[#DFDCD1] bg-white py-2 pr-3 pl-9 text-sm text-[#1C241E] placeholder:text-[#8E968E] focus:border-[#1E462F] focus:outline-none focus:ring-2 focus:ring-[#1E462F]/15"
          />
        </div>
      </div>

      {/* Reports Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={FileHeart}
          title="No medical reports found"
          description="Save lab panels, imaging results, vaccination records, and clinical summaries along with attached PDFs or scans."
          actionLabel="Add medical report"
          onAction={openCreateModal}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((rep) => {
            const statusInfo = STATUS_BADGE[rep.status];
            return (
              <article
                key={rep.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E6E3DA] bg-white p-5 shadow-2xs transition hover:border-[#D3CEC1]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="stone">{rep.category}</Badge>
                        <span className="text-xs font-medium text-[#6B746C] tabular-nums">
                          {formatDate(rep.date)}
                        </span>
                      </div>
                      <h3 className="font-serif-editorial mt-2 text-lg font-semibold text-[#1C241E]">
                        {rep.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#667067]">
                        {rep.facility || 'Unknown facility'}
                        {rep.provider ? ` · Ordered by ${rep.provider}` : ''}
                      </p>
                    </div>
                    <Badge tone={statusInfo.tone}>{statusInfo.label}</Badge>
                  </div>

                  {rep.summary && (
                    <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[#555E55]">
                      {rep.summary}
                    </p>
                  )}

                  {rep.keyFindings.length > 0 && (
                    <div className="mt-3.5 flex flex-wrap gap-1.5">
                      {rep.keyFindings.map((metric, idx) => (
                        <span
                          key={idx}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium tabular-nums ${
                            metric.flag === 'high' || metric.flag === 'low'
                              ? 'bg-[#FDF1DE] text-[#8F5314] ring-1 ring-[#F5DCB3]'
                              : 'bg-[#F6F4EE] text-[#39423A] ring-1 ring-[#E6E3DA]'
                          }`}
                        >
                          <span className="text-[#6B746C]">{metric.label}:</span>
                          <span className="font-semibold">
                            {metric.value}
                            {metric.unit ? ` ${metric.unit}` : ''}
                          </span>
                          {metric.flag && metric.flag !== 'normal' && (
                            <span className="rounded bg-[#F5DCB3] px-1 text-[10px] font-bold uppercase">
                              {metric.flag}
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                  )}

                  {rep.attachment && (
                    <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#F4F2EB] px-2.5 py-1 text-xs font-medium text-[#39423A]">
                      <Paperclip className="h-3.5 w-3.5 text-[#B4443F]" />
                      <span className="max-w-[220px] truncate">{rep.attachment.name}</span>
                      <span className="text-[#7A837B]">
                        ({formatFileSize(rep.attachment.size)})
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#EFECE3] pt-3">
                  <button
                    type="button"
                    onClick={() => setViewingReport(rep)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#1E462F] transition hover:bg-[#EDF3EA]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View full report
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(rep)}
                      className="rounded-lg p-1.5 text-[#7A837B] transition hover:bg-[#F3F1EA] hover:text-[#1C241E]"
                      title="Edit report"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(rep)}
                      className="rounded-lg p-1.5 text-[#7A837B] transition hover:bg-[#FCEAEA] hover:text-[#A2332F]"
                      title="Delete report"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Viewer Modal */}
      <Modal
        open={viewingReport !== null}
        onClose={() => setViewingReport(null)}
        title={viewingReport?.title ?? ''}
        subtitle={
          viewingReport
            ? `${viewingReport.category} · ${formatDate(viewingReport.date)} · ${viewingReport.facility}`
            : ''
        }
        size="xl"
      >
        {viewingReport && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F4F2EB] px-4 py-3 text-xs">
              <div>
                <span className="text-[#667067]">Ordering Provider: </span>
                <span className="font-semibold text-[#1C241E]">
                  {viewingReport.provider || '—'}
                </span>
              </div>
              <Badge tone={STATUS_BADGE[viewingReport.status].tone}>
                {STATUS_BADGE[viewingReport.status].label}
              </Badge>
            </div>

            <div>
              <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-[#6B746C]">
                Clinical Summary
              </h4>
              <p className="text-sm leading-relaxed text-[#39423A]">
                {viewingReport.summary || 'No clinical summary entered.'}
              </p>
            </div>

            {viewingReport.keyFindings.length > 0 && (
              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#6B746C]">
                  Key Findings &amp; Biomarkers
                </h4>
                <div className="overflow-hidden rounded-xl border border-[#E6E3DA] bg-white">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F6F4EE] text-xs font-semibold text-[#5C665D]">
                      <tr>
                        <th className="px-4 py-2.5">Metric / Test</th>
                        <th className="px-4 py-2.5">Result</th>
                        <th className="px-4 py-2.5">Flag</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFECE3]">
                      {viewingReport.keyFindings.map((m, idx) => (
                        <tr key={idx}>
                          <td className="px-4 py-2.5 font-medium text-[#1C241E]">
                            {m.label}
                          </td>
                          <td className="px-4 py-2.5 font-semibold text-[#1C241E] tabular-nums">
                            {m.value} {m.unit ?? ''}
                          </td>
                          <td className="px-4 py-2.5">
                            <Badge
                              tone={
                                m.flag === 'high' || m.flag === 'low' ? 'amber' : 'sage'
                              }
                            >
                              {m.flag ?? 'normal'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {viewingReport.attachment && (
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#6B746C]">
                    Attached Document ({viewingReport.attachment.name})
                  </h4>
                  <a
                    href={viewingReport.attachment.dataUrl}
                    download={viewingReport.attachment.name}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#DFDCD1] bg-white px-3 py-1.5 text-xs font-semibold text-[#1C241E] hover:bg-[#F4F2EC]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </a>
                </div>
                {viewingReport.attachment.type.startsWith('image/') ? (
                  <img
                    src={viewingReport.attachment.dataUrl}
                    alt={viewingReport.attachment.name}
                    className="max-h-96 w-full rounded-xl border border-[#E6E3DA] bg-[#F7F5EF] object-contain"
                  />
                ) : viewingReport.attachment.type === 'application/pdf' ? (
                  <iframe
                    src={viewingReport.attachment.dataUrl}
                    title={viewingReport.attachment.name}
                    className="h-96 w-full rounded-xl border border-[#E6E3DA]"
                  />
                ) : (
                  <div className="flex items-center gap-3 rounded-xl border border-[#E6E3DA] bg-[#F7F5EF] p-4 text-sm text-[#555E55]">
                    <FileText className="h-5 w-5 text-[#7A837B]" />
                    <span>
                      Preview unavailable for this file type. Use Download to open locally.
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editingId ? 'Edit medical report' : 'Add medical report'}
        subtitle="Record lab panels, imaging summaries, vaccinations, and attach source files."
        size="xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Report Title *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Complete Blood Count (CBC)"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none focus:ring-2 focus:ring-[#1E462F]/15"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as ReportCategory })
                }
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                  Report Date *
                </label>
                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                  Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as ReportStatus })
                  }
                  className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
                >
                  <option value="normal">Normal</option>
                  <option value="attention">Needs Review</option>
                  <option value="reviewed">Reviewed</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Ordering Physician / Provider
              </label>
              <input
                type="text"
                placeholder="e.g. Dr. Priya Sharma"
                value={form.provider}
                onChange={(e) => setForm({ ...form, provider: e.target.value })}
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Lab / Imaging Facility
              </label>
              <input
                type="text"
                placeholder="e.g. Apollo Diagnostics"
                value={form.facility}
                onChange={(e) => setForm({ ...form, facility: e.target.value })}
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Summary &amp; Findings
              </label>
              <textarea
                rows={3}
                placeholder="Key clinical takeaways, radiologist impressions, or doctor's interpretation..."
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-[#E6E3DA] bg-[#F6F4EE] p-4">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#39423A]">
                  Structured Lab Values / Key Metrics
                </h4>
                <p className="text-[11px] text-[#667067]">
                  Optional biomarkers for quick reference (e.g. Hemoglobin, Vitamin D).
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddMetric}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1E462F] ring-1 ring-[#DFDCD1] hover:bg-[#EDF3EA]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Metric
              </button>
            </div>

            {form.keyFindings.length === 0 ? (
              <p className="text-xs text-[#7A837B]">No metrics added yet.</p>
            ) : (
              <div className="space-y-2">
                {form.keyFindings.map((metric, idx) => (
                  <div key={idx} className="grid grid-cols-12 items-center gap-2">
                    <input
                      type="text"
                      placeholder="Metric"
                      value={metric.label}
                      onChange={(e) =>
                        handleMetricChange(idx, { label: e.target.value })
                      }
                      className="col-span-4 rounded-lg border border-[#DFDCD1] bg-white px-2.5 py-1.5 text-xs focus:border-[#1E462F] focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Value"
                      value={metric.value}
                      onChange={(e) =>
                        handleMetricChange(idx, { value: e.target.value })
                      }
                      className="col-span-3 rounded-lg border border-[#DFDCD1] bg-white px-2.5 py-1.5 text-xs focus:border-[#1E462F] focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Unit"
                      value={metric.unit ?? ''}
                      onChange={(e) =>
                        handleMetricChange(idx, { unit: e.target.value })
                      }
                      className="col-span-2 rounded-lg border border-[#DFDCD1] bg-white px-2.5 py-1.5 text-xs focus:border-[#1E462F] focus:outline-none"
                    />
                    <select
                      value={metric.flag ?? 'normal'}
                      onChange={(e) =>
                        handleMetricChange(idx, {
                          flag: e.target.value as LabMetric['flag'],
                        })
                      }
                      className="col-span-2 rounded-lg border border-[#DFDCD1] bg-white px-2 py-1.5 text-xs focus:border-[#1E462F] focus:outline-none"
                    >
                      <option value="normal">Normal</option>
                      <option value="high">High</option>
                      <option value="low">Low</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleRemoveMetric(idx)}
                      className="col-span-1 flex justify-center rounded-lg p-1 text-[#7A837B] hover:bg-[#FCEAEA] hover:text-[#A2332F]"
                      aria-label="Remove metric"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#E6E3DA] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#39423A]">
                  Attachment (PDF or Image, max 1.5 MB)
                </h4>
                <p className="text-[11px] text-[#667067]">
                  Stored locally in your browser so you can preview or download anytime.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#DFDCD1] bg-[#FDFCF9] px-3 py-2 text-xs font-semibold text-[#1C241E] transition hover:bg-[#F3F1EA]">
                <Upload className="h-3.5 w-3.5" />
                {form.attachment ? 'Replace File' : 'Upload File'}
                <input
                  type="file"
                  accept="image/*,.pdf,.txt"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>

            {uploadError && (
              <p className="mt-2 text-xs font-medium text-[#A2332F]">{uploadError}</p>
            )}

            {form.attachment && (
              <div className="mt-3 flex items-center justify-between rounded-xl bg-[#F4F2EB] px-3 py-2 text-xs text-[#1C241E]">
                <span className="flex items-center gap-2 truncate">
                  <Paperclip className="h-3.5 w-3.5 shrink-0 text-[#B4443F]" />
                  <span className="truncate font-medium">{form.attachment.name}</span>
                  <span className="text-[#667067]">
                    ({formatFileSize(form.attachment.size)})
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, attachment: undefined })}
                  className="rounded p-1 text-[#667067] hover:bg-[#E6E3DA]"
                  title="Remove attachment"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2.5 border-t border-[#ECE9DF] pt-4">
            <button
              type="button"
              onClick={closeModal}
              className="rounded-xl border border-[#DFDCD1] bg-white px-4 py-2 text-sm font-medium text-[#39423A] hover:bg-[#F4F2EC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1E462F] px-5 py-2 text-sm font-semibold text-white hover:bg-[#173725]"
            >
              {editingId ? 'Save changes' : 'Save report'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Medical Report"
        description={`Remove "${deleteTarget?.title}" and any attached document from your archive?`}
        onConfirm={() => {
          if (deleteTarget) onDeleteReport(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
