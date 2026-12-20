import { useMemo, useState, type FormEvent } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Edit3,
  MapPin,
  Plus,
  Search,
  Trash2,
  Video,
  XCircle,
} from 'lucide-react';
import type {
  Appointment,
  AppointmentStatus,
  VisitType,
} from '../../types/medical';
import {
  formatArchiveHeaderDate,
  formatDate,
  formatTime,
  generateId,
} from '../../utils/formatters';
import { Badge, type BadgeTone } from '../ui/Badge';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { EmptyState } from '../ui/EmptyState';
import { Modal } from '../ui/Modal';

interface AppointmentsViewProps {
  appointments: Appointment[];
  onSaveAppointment: (item: Appointment) => void;
  onDeleteAppointment: (id: string) => void;
  createModalRequested: boolean;
  onDismissCreateRequest: () => void;
}

const STATUS_BADGE: Record<AppointmentStatus, { label: string; tone: BadgeTone }> = {
  upcoming: { label: 'Upcoming', tone: 'forest' },
  completed: { label: 'Completed', tone: 'sage' },
  cancelled: { label: 'Cancelled', tone: 'stone' },
};

function createBlankAppointment(): Omit<Appointment, 'id' | 'updatedAt'> {
  return {
    title: '',
    doctorName: '',
    specialty: '',
    facility: '',
    visitType: 'In-Person',
    date: new Date().toISOString().slice(0, 10),
    time: '09:30',
    status: 'upcoming',
    reason: '',
    notes: '',
    followUpAction: '',
  };
}

export function AppointmentsView({
  appointments,
  onSaveAppointment,
  onDeleteAppointment,
  createModalRequested,
  onDismissCreateRequest,
}: AppointmentsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | AppointmentStatus>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [localModalOpen, setLocalModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(createBlankAppointment());
  const [deleteTarget, setDeleteTarget] = useState<Appointment | null>(null);

  const modalOpen = localModalOpen || createModalRequested;

  const closeModal = () => {
    setLocalModalOpen(false);
    setEditingId(null);
    setForm(createBlankAppointment());
    if (createModalRequested) onDismissCreateRequest();
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm(createBlankAppointment());
    setLocalModalOpen(true);
  };

  const counts = useMemo(
    () => ({
      all: appointments.length,
      upcoming: appointments.filter((a) => a.status === 'upcoming').length,
      completed: appointments.filter((a) => a.status === 'completed').length,
      cancelled: appointments.filter((a) => a.status === 'cancelled').length,
    }),
    [appointments]
  );

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return [...appointments]
      .filter((a) => (statusFilter === 'all' ? true : a.status === statusFilter))
      .filter((a) =>
        q
          ? a.title.toLowerCase().includes(q) ||
            a.doctorName.toLowerCase().includes(q) ||
            a.specialty.toLowerCase().includes(q) ||
            a.facility.toLowerCase().includes(q) ||
            a.reason.toLowerCase().includes(q)
          : true
      )
      .sort((a, b) => {
        if (a.status === 'upcoming' && b.status !== 'upcoming') return -1;
        if (a.status !== 'upcoming' && b.status === 'upcoming') return 1;
        if (a.status === 'upcoming' && b.status === 'upcoming') {
          return `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);
        }
        return `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`);
      });
  }, [appointments, statusFilter, searchTerm]);

  const openEdit = (apt: Appointment) => {
    setEditingId(apt.id);
    setForm({
      title: apt.title,
      doctorName: apt.doctorName,
      specialty: apt.specialty,
      facility: apt.facility,
      visitType: apt.visitType,
      date: apt.date,
      time: apt.time,
      status: apt.status,
      reason: apt.reason,
      notes: apt.notes,
      followUpAction: apt.followUpAction ?? '',
    });
    setLocalModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSaveAppointment({
      ...form,
      id: editingId ?? generateId('apt'),
      followUpAction: form.followUpAction?.trim() || undefined,
      updatedAt: new Date().toISOString(),
    });
    closeModal();
  };

  const handleStatusChange = (apt: Appointment, status: AppointmentStatus) => {
    onSaveAppointment({
      ...apt,
      status,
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
            Doctor visits.
          </h1>
          <p className="mt-1 text-sm text-[#5D665E]">
            Upcoming consultations, past visit summaries, and clinical follow-ups.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex shrink-0 items-center gap-2 self-start rounded-xl bg-[#1E462F] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#173725] sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Add visit
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'upcoming', 'completed', 'cancelled'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold capitalize transition ${
                statusFilter === status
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
            placeholder="Search doctors, clinics, visits..."
            className="w-full rounded-xl border border-[#DFDCD1] bg-white py-2 pr-3 pl-9 text-sm text-[#1C241E] placeholder:text-[#8E968E] focus:border-[#1E462F] focus:outline-none focus:ring-2 focus:ring-[#1E462F]/15"
          />
        </div>
      </div>

      {/* Appointment List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No doctor visits in this view"
          description="Keep a complete timeline of upcoming clinic visits, telehealth calls, doctor notes, and follow-up tasks."
          actionLabel="Schedule visit"
          onAction={openCreateModal}
        />
      ) : (
        <div className="space-y-3.5">
          {filtered.map((apt) => {
            const statusInfo = STATUS_BADGE[apt.status];
            return (
              <article
                key={apt.id}
                className={`rounded-2xl border border-[#E6E3DA] bg-white p-5 shadow-2xs transition hover:border-[#D3CEC1] ${
                  apt.status === 'cancelled' ? 'opacity-65' : ''
                }`}
              >
                <div className="flex flex-col justify-between gap-4 md:flex-row">
                  <div className="flex flex-col gap-4 sm:flex-row">
                    <div
                      className={`flex h-fit w-full shrink-0 flex-row items-center justify-between rounded-xl px-4 py-3 sm:w-32 sm:flex-col sm:items-center sm:justify-center sm:text-center ${
                        apt.status === 'upcoming'
                          ? 'bg-[#E7EFE4] text-[#1E462F] ring-1 ring-[#CFE0C9]'
                          : 'bg-[#F6F4EE] text-[#4C554C] ring-1 ring-[#E6E3DA]'
                      }`}
                    >
                      <span className="text-xs font-bold uppercase tracking-wide tabular-nums">
                        {formatDate(apt.date)}
                      </span>
                      <span className="text-sm font-semibold tabular-nums sm:mt-1">
                        {formatTime(apt.time)}
                      </span>
                    </div>

                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-serif-editorial text-lg font-semibold text-[#1C241E]">
                          {apt.title}
                        </h3>
                        <Badge tone={statusInfo.tone}>{statusInfo.label}</Badge>
                        <Badge tone={apt.visitType === 'Telehealth' ? 'teal' : 'stone'}>
                          {apt.visitType === 'Telehealth' ? (
                            <Video className="h-3 w-3" />
                          ) : (
                            <MapPin className="h-3 w-3" />
                          )}
                          {apt.visitType}
                        </Badge>
                      </div>

                      <p className="text-sm font-medium text-[#39423A]">
                        {apt.doctorName}
                        {apt.specialty ? ` · ${apt.specialty}` : ''}
                      </p>
                      {apt.facility && (
                        <p className="text-xs text-[#667067]">{apt.facility}</p>
                      )}

                      {apt.reason && (
                        <p className="text-sm text-[#555E55]">
                          <span className="font-semibold text-[#39423A]">Reason: </span>
                          {apt.reason}
                        </p>
                      )}

                      {apt.notes && (
                        <div className="rounded-xl bg-[#F7F5EF] px-3.5 py-2.5 text-xs leading-relaxed text-[#555E55]">
                          <span className="font-semibold text-[#39423A]">Visit Notes: </span>
                          {apt.notes}
                        </div>
                      )}

                      {apt.followUpAction && (
                        <p className="text-xs font-medium text-[#1E462F]">
                          Follow-up: {apt.followUpAction}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-start justify-end gap-1 md:flex-col md:items-end">
                    <div className="flex items-center gap-1">
                      {apt.status === 'upcoming' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(apt, 'completed')}
                            className="rounded-lg p-1.5 text-[#7A837B] transition hover:bg-[#EDF3EA] hover:text-[#1E462F]"
                            title="Mark completed"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(apt, 'cancelled')}
                            className="rounded-lg p-1.5 text-[#7A837B] transition hover:bg-[#FDF1DE] hover:text-[#8F5314]"
                            title="Cancel appointment"
                          >
                            <XCircle className="h-4 w-4" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => openEdit(apt)}
                        className="rounded-lg p-1.5 text-[#7A837B] transition hover:bg-[#F3F1EA] hover:text-[#1C241E]"
                        title="Edit visit"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(apt)}
                        className="rounded-lg p-1.5 text-[#7A837B] transition hover:bg-[#FCEAEA] hover:text-[#A2332F]"
                        title="Delete visit"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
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
        title={editingId ? 'Edit doctor visit' : 'Log or schedule doctor visit'}
        subtitle="Track upcoming appointments or record past consultations and notes."
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Visit Title *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. General health consultation"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Doctor / Clinician *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Dr. Arjun Mehta"
                value={form.doctorName}
                onChange={(e) => setForm({ ...form, doctorName: e.target.value })}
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
                Date *
              </label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Time *
              </label>
              <input
                type="time"
                required
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Visit Type
              </label>
              <select
                value={form.visitType}
                onChange={(e) =>
                  setForm({ ...form, visitType: e.target.value as VisitType })
                }
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              >
                <option value="In-Person">In-Person</option>
                <option value="Telehealth">Telehealth</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as AppointmentStatus })
                }
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              >
                <option value="upcoming">Upcoming</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Clinic / Hospital / Video Link
              </label>
              <input
                type="text"
                placeholder="e.g. Apollo Clinic — Indiranagar"
                value={form.facility}
                onChange={(e) => setForm({ ...form, facility: e.target.value })}
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Reason for Visit
              </label>
              <input
                type="text"
                placeholder="e.g. Routine health check-up"
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Consultation Notes
              </label>
              <textarea
                rows={3}
                placeholder="Vitals recorded, doctor's recommendations, or items to bring..."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Follow-Up Action (optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Complete CBC and Vitamin D lab panel"
                value={form.followUpAction ?? ''}
                onChange={(e) => setForm({ ...form, followUpAction: e.target.value })}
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
              {editingId ? 'Save changes' : 'Save visit'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Doctor Visit"
        description={`Remove "${deleteTarget?.title}" from your visit history?`}
        onConfirm={() => {
          if (deleteTarget) onDeleteAppointment(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
