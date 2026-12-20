import { useMemo, useState, type FormEvent } from 'react';
import {
  Building2,
  CheckCircle2,
  Edit3,
  PauseCircle,
  Pill,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import type {
  MedicationForm,
  Prescription,
  PrescriptionStatus,
} from '../../types/medical';
import {
  formatArchiveHeaderDate,
  formatDate,
  generateId,
} from '../../utils/formatters';
import { Badge, type BadgeTone } from '../ui/Badge';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { EmptyState } from '../ui/EmptyState';
import { Modal } from '../ui/Modal';

interface PrescriptionsViewProps {
  prescriptions: Prescription[];
  onSavePrescription: (item: Prescription) => void;
  onDeletePrescription: (id: string) => void;
  createModalRequested: boolean;
  onDismissCreateRequest: () => void;
}

const MEDICATION_FORMS: MedicationForm[] = [
  'Tablet',
  'Capsule',
  'Sachet',
  'Inhaler',
  'Syrup',
  'Injection',
  'Topical',
  'Drops',
];

const STATUS_BADGE: Record<PrescriptionStatus, { label: string; tone: BadgeTone }> = {
  active: { label: 'Active', tone: 'sage' },
  paused: { label: 'Paused', tone: 'amber' },
  completed: { label: 'Completed', tone: 'stone' },
};

function createBlankPrescription(): Omit<Prescription, 'id' | 'updatedAt'> {
  return {
    medicationName: '',
    dosage: '',
    form: 'Tablet',
    frequency: '',
    prescribedBy: '',
    specialty: '',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: '',
    refillsRemaining: 2,
    pharmacy: '',
    status: 'active',
    instructions: '',
  };
}

export function PrescriptionsView({
  prescriptions,
  onSavePrescription,
  onDeletePrescription,
  createModalRequested,
  onDismissCreateRequest,
}: PrescriptionsViewProps) {
  const [filterStatus, setFilterStatus] = useState<'all' | PrescriptionStatus>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [localModalOpen, setLocalModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(createBlankPrescription());
  const [deleteTarget, setDeleteTarget] = useState<Prescription | null>(null);

  const modalOpen = localModalOpen || createModalRequested;

  const closeModal = () => {
    setLocalModalOpen(false);
    setEditingId(null);
    setForm(createBlankPrescription());
    if (createModalRequested) onDismissCreateRequest();
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm(createBlankPrescription());
    setLocalModalOpen(true);
  };

  const counts = useMemo(
    () => ({
      all: prescriptions.length,
      active: prescriptions.filter((p) => p.status === 'active').length,
      paused: prescriptions.filter((p) => p.status === 'paused').length,
      completed: prescriptions.filter((p) => p.status === 'completed').length,
    }),
    [prescriptions]
  );

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return [...prescriptions]
      .filter((rx) => (filterStatus === 'all' ? true : rx.status === filterStatus))
      .filter((rx) =>
        q
          ? rx.medicationName.toLowerCase().includes(q) ||
            rx.prescribedBy.toLowerCase().includes(q) ||
            rx.pharmacy.toLowerCase().includes(q) ||
            rx.instructions.toLowerCase().includes(q)
          : true
      )
      .sort((a, b) => b.startDate.localeCompare(a.startDate));
  }, [prescriptions, filterStatus, searchTerm]);

  const openEdit = (rx: Prescription) => {
    setEditingId(rx.id);
    setForm({
      medicationName: rx.medicationName,
      dosage: rx.dosage,
      form: rx.form,
      frequency: rx.frequency,
      prescribedBy: rx.prescribedBy,
      specialty: rx.specialty,
      startDate: rx.startDate,
      endDate: rx.endDate ?? '',
      refillsRemaining: rx.refillsRemaining,
      pharmacy: rx.pharmacy,
      status: rx.status,
      instructions: rx.instructions,
    });
    setLocalModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSavePrescription({
      ...form,
      id: editingId ?? generateId('rx'),
      endDate: form.endDate?.trim() ? form.endDate : undefined,
      updatedAt: new Date().toISOString(),
    });
    closeModal();
  };

  const handleStatusChange = (rx: Prescription, status: PrescriptionStatus) => {
    onSavePrescription({
      ...rx,
      status,
      endDate:
        status === 'completed' && !rx.endDate
          ? new Date().toISOString().slice(0, 10)
          : rx.endDate,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDecrementRefill = (rx: Prescription) => {
    if (rx.refillsRemaining <= 0) return;
    onSavePrescription({
      ...rx,
      refillsRemaining: rx.refillsRemaining - 1,
      updatedAt: new Date().toISOString(),
    });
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
            Medication cabinet.
          </h1>
          <p className="mt-1 text-sm text-[#5D665E]">
            Active prescriptions, dosage schedules, pharmacies, and refill history.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex shrink-0 items-center gap-2 self-start rounded-xl bg-[#1E462F] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#173725] sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Add prescription
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'active', 'paused', 'completed'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilterStatus(status)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold capitalize transition ${
                filterStatus === status
                  ? 'bg-[#1E462F] text-white shadow-2xs'
                  : 'border border-[#E2DFD5] bg-white text-[#555E55] hover:bg-[#F4F2EC]'
              }`}
            >
              {status} ({counts[status]})
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A837B]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter prescriptions..."
            className="w-full rounded-xl border border-[#DFDCD1] bg-white py-2 pr-3 pl-9 text-sm text-[#1C241E] placeholder:text-[#8E968E] focus:border-[#1E462F] focus:outline-none focus:ring-2 focus:ring-[#1E462F]/15"
          />
        </div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Pill}
          title="No prescriptions match your filter"
          description="Keep track of active medications, dosages, prescribing doctors, and remaining pharmacy refills in one place."
          actionLabel="Add prescription"
          onAction={openCreateModal}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((rx) => {
            const statusInfo = STATUS_BADGE[rx.status];
            return (
              <article
                key={rx.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E6E3DA] bg-white p-5 shadow-2xs transition hover:border-[#D3CEC1]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF1E3] text-[#B56D29]">
                        <Pill className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-serif-editorial text-lg font-semibold text-[#1C241E]">
                            {rx.medicationName} ({rx.dosage})
                          </h3>
                          <span className="rounded-lg bg-[#F3F1EA] px-2 py-0.5 text-xs font-medium text-[#555E55]">
                            {rx.form}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-[#39423A]">{rx.frequency}</p>
                      </div>
                    </div>
                    <Badge tone={statusInfo.tone}>{statusInfo.label}</Badge>
                  </div>

                  {rx.instructions && (
                    <p className="mt-3 rounded-xl bg-[#F7F5EF] px-3.5 py-2.5 text-xs leading-relaxed text-[#555E55]">
                      {rx.instructions}
                    </p>
                  )}

                  <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                    <div>
                      <dt className="text-[#7A837B]">Prescribed By</dt>
                      <dd className="font-medium text-[#1C241E]">
                        {rx.prescribedBy || '—'}
                        {rx.specialty ? ` (${rx.specialty})` : ''}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#7A837B]">Start / End Date</dt>
                      <dd className="font-medium text-[#1C241E] tabular-nums">
                        {formatDate(rx.startDate)}
                        {rx.endDate ? ` → ${formatDate(rx.endDate)}` : ''}
                      </dd>
                    </div>
                    <div className="col-span-2 flex items-center gap-1.5 pt-1 text-[#667067]">
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-[#7A837B]" />
                      <span className="truncate">{rx.pharmacy || 'No pharmacy specified'}</span>
                    </div>
                  </dl>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EFECE3] pt-3.5">
                  <div className="flex items-center gap-2">
                    <Badge
                      tone={
                        rx.refillsRemaining <= 1 && rx.status === 'active'
                          ? 'amber'
                          : 'stone'
                      }
                    >
                      {rx.refillsRemaining} refill{rx.refillsRemaining === 1 ? '' : 's'} left
                    </Badge>
                    {rx.status === 'active' && rx.refillsRemaining > 0 && (
                      <button
                        type="button"
                        onClick={() => handleDecrementRefill(rx)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#1E462F] transition hover:bg-[#EDF3EA]"
                        title="Record a refill picked up"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Log refill
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    {rx.status === 'active' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(rx, 'paused')}
                          className="rounded-lg p-1.5 text-[#7A837B] transition hover:bg-[#FDF1DE] hover:text-[#8F5314]"
                          title="Pause prescription"
                        >
                          <PauseCircle className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(rx, 'completed')}
                          className="rounded-lg p-1.5 text-[#7A837B] transition hover:bg-[#EDF3EA] hover:text-[#1E462F]"
                          title="Mark completed"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(rx, 'active')}
                        className="rounded-lg px-2 py-1 text-xs font-medium text-[#1E462F] transition hover:bg-[#EDF3EA]"
                      >
                        Reactivate
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEdit(rx)}
                      className="rounded-lg p-1.5 text-[#7A837B] transition hover:bg-[#F3F1EA] hover:text-[#1C241E]"
                      title="Edit prescription"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(rx)}
                      className="rounded-lg p-1.5 text-[#7A837B] transition hover:bg-[#FCEAEA] hover:text-[#A2332F]"
                      title="Delete prescription"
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

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editingId ? 'Edit prescription' : 'Add prescription'}
        subtitle="Store dosage instructions, prescriber details, and refill tracking."
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Medication Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Vitamin D3"
                value={form.medicationName}
                onChange={(e) => setForm({ ...form, medicationName: e.target.value })}
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                  Dosage *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 60,000 IU"
                  value={form.dosage}
                  onChange={(e) => setForm({ ...form, dosage: e.target.value })}
                  className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                  Form
                </label>
                <select
                  value={form.form}
                  onChange={(e) =>
                    setForm({ ...form, form: e.target.value as MedicationForm })
                  }
                  className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
                >
                  {MEDICATION_FORMS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Frequency / Schedule *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Take 1 sachet once a week for 8 weeks"
                value={form.frequency}
                onChange={(e) => setForm({ ...form, frequency: e.target.value })}
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Prescribed By
              </label>
              <input
                type="text"
                placeholder="e.g. Dr. Priya Sharma"
                value={form.prescribedBy}
                onChange={(e) => setForm({ ...form, prescribedBy: e.target.value })}
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Specialty
              </label>
              <input
                type="text"
                placeholder="e.g. General Medicine"
                value={form.specialty}
                onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Start Date *
              </label>
              <input
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                End Date (optional)
              </label>
              <input
                type="date"
                value={form.endDate ?? ''}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Pharmacy
              </label>
              <input
                type="text"
                placeholder="e.g. Apollo Pharmacy"
                value={form.pharmacy}
                onChange={(e) => setForm({ ...form, pharmacy: e.target.value })}
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                  Refills Left
                </label>
                <input
                  type="number"
                  min={0}
                  max={99}
                  value={form.refillsRemaining}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      refillsRemaining: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                  Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as PrescriptionStatus })
                  }
                  className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
                >
                  <option value="active">Active</option>
                  <option value="paused">Paused</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Special Instructions / Notes
              </label>
              <textarea
                rows={3}
                placeholder="Food interactions, side effects to watch for, or physician guidance..."
                value={form.instructions}
                onChange={(e) => setForm({ ...form, instructions: e.target.value })}
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              />
            </div>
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
              {editingId ? 'Save changes' : 'Add prescription'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Prescription"
        description={`Remove "${deleteTarget?.medicationName}" from your medication cabinet?`}
        onConfirm={() => {
          if (deleteTarget) onDeletePrescription(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
