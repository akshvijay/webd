import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Calendar,
  ChevronDown,
  FileText,
  FlaskConical,
  Heart,
  Paperclip,
  Pill,
  Plus,
  Search,
  Stethoscope,
  User,
} from 'lucide-react';
import type {
  Allergy,
  Appointment,
  MedicalReport,
  MedicalVaultData,
  Prescription,
  RecordSection,
} from '../../types/medical';
import {
  formatArchiveHeaderDate,
  formatDate,
  formatFileSize,
  formatTime,
  formatTimelineDateParts,
} from '../../utils/formatters';
import { Badge } from '../ui/Badge';
import { EmptyState } from '../ui/EmptyState';
import { Modal } from '../ui/Modal';

export type AddRecordKind = 'report' | 'prescription' | 'visit' | 'allergy';

interface HealthStoryViewProps {
  data: MedicalVaultData;
  onOpenSearch: () => void;
  onQuickAdd: (kind: AddRecordKind) => void;
  onNavigate: (section: RecordSection) => void;
}

type TimelineFilter = 'all' | 'report' | 'prescription' | 'visit' | 'allergy';

type TimelineEvent =
  | {
      id: string;
      kind: 'report';
      date: string;
      title: string;
      description: string;
      metaPrimary: string;
      metaSecondary: string;
      raw: MedicalReport;
    }
  | {
      id: string;
      kind: 'prescription';
      date: string;
      title: string;
      description: string;
      metaPrimary: string;
      metaSecondary: string;
      raw: Prescription;
    }
  | {
      id: string;
      kind: 'visit';
      date: string;
      title: string;
      description: string;
      metaPrimary: string;
      metaSecondary: string;
      raw: Appointment;
    }
  | {
      id: string;
      kind: 'allergy';
      date: string;
      title: string;
      description: string;
      metaPrimary: string;
      metaSecondary: string;
      raw: Allergy;
    };

export function HealthStoryView({
  data,
  onOpenSearch,
  onQuickAdd,
  onNavigate,
}: HealthStoryViewProps) {
  const [filter, setFilter] = useState<TimelineFilter>('all');
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<TimelineEvent | null>(null);
  const addMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (addMenuRef.current && !addMenuRef.current.contains(e.target as Node)) {
        setAddMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const events = useMemo<TimelineEvent[]>(() => {
    const list: TimelineEvent[] = [];

    for (const rep of data.reports) {
      list.push({
        id: `rep-${rep.id}`,
        kind: 'report',
        date: rep.date,
        title: rep.title,
        description: rep.summary || `${rep.category} from ${rep.facility || 'clinic'}`,
        metaPrimary: rep.provider || rep.facility,
        metaSecondary: rep.provider ? rep.facility : rep.category,
        raw: rep,
      });
    }

    for (const rx of data.prescriptions) {
      list.push({
        id: `rx-${rx.id}`,
        kind: 'prescription',
        date: rx.startDate,
        title: `${rx.medicationName} (${rx.dosage})`,
        description: rx.frequency || rx.instructions,
        metaPrimary: rx.prescribedBy || 'Prescribing clinician',
        metaSecondary: rx.specialty || rx.pharmacy,
        raw: rx,
      });
    }

    for (const apt of data.appointments) {
      list.push({
        id: `apt-${apt.id}`,
        kind: 'visit',
        date: apt.date,
        title: apt.title,
        description: apt.notes || apt.reason || `${apt.visitType} consultation`,
        metaPrimary: apt.doctorName,
        metaSecondary: apt.specialty || apt.facility,
        raw: apt,
      });
    }

    for (const alg of data.allergies) {
      list.push({
        id: `alg-${alg.id}`,
        kind: 'allergy',
        date: alg.diagnosedDate,
        title: `${alg.allergen} sensitivity`,
        description: `Reaction: ${alg.reaction}`,
        metaPrimary: alg.verifiedBy || 'Allergy Passport',
        metaSecondary: `${alg.severity} severity`,
        raw: alg,
      });
    }

    return list
      .filter((ev) => (filter === 'all' ? true : ev.kind === filter))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [data, filter]);

  const kindMeta: Record<
    TimelineEvent['kind'],
    {
      label: string;
      icon: typeof FileText;
      iconBg: string;
      iconText: string;
      badgeTone: 'sage' | 'amber' | 'teal' | 'rose';
      section: RecordSection;
    }
  > = {
    report: {
      label: 'Medical report',
      icon: FileText,
      iconBg: 'bg-[#EDF3EA]',
      iconText: 'text-[#28593B]',
      badgeTone: 'sage',
      section: 'folders',
    },
    prescription: {
      label: 'Prescription',
      icon: Pill,
      iconBg: 'bg-[#FDF1E3]',
      iconText: 'text-[#B56D29]',
      badgeTone: 'amber',
      section: 'cabinet',
    },
    visit: {
      label: 'Doctor visit',
      icon: Stethoscope,
      iconBg: 'bg-[#EAF1EE]',
      iconText: 'text-[#245A4F]',
      badgeTone: 'teal',
      section: 'visits',
    },
    allergy: {
      label: 'Allergy',
      icon: Heart,
      iconBg: 'bg-[#FCEAEA]',
      iconText: 'text-[#A2332F]',
      badgeTone: 'rose',
      section: 'allergy-passport',
    },
  };

  return (
    <div className="space-y-6">
      {/* Editorial Top Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.14em] text-[#667067]">
            {formatArchiveHeaderDate()} · MY PRIVATE ARCHIVE
          </p>
          <h1 className="font-serif-editorial mt-1.5 text-3xl font-semibold tracking-tight text-[#1C241E] sm:text-[36px]">
            Your health story.
          </h1>
          <p className="mt-1 text-sm text-[#5D665E]">
            Every appointment, report and prescription has a place.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex items-center gap-2 rounded-xl border border-[#DFDCD1] bg-white px-4 py-2.5 text-sm font-medium text-[#1C241E] shadow-2xs transition hover:bg-[#F5F3EC]"
          >
            <Search className="h-4 w-4 text-[#5C665D]" />
            <span>Search</span>
          </button>

          <div ref={addMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setAddMenuOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1E462F] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#173725]"
            >
              <Plus className="h-4 w-4" />
              <span>Add entry</span>
            </button>

            {addMenuOpen && (
              <div className="absolute right-0 top-full z-20 mt-2 w-56 overflow-hidden rounded-2xl border border-[#E5E1D6] bg-white p-1.5 shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    setAddMenuOpen(false);
                    onQuickAdd('report');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#2A332B] transition hover:bg-[#F4F2EC]"
                >
                  <FileText className="h-4 w-4 text-[#28593B]" />
                  Medical report
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddMenuOpen(false);
                    onQuickAdd('prescription');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#2A332B] transition hover:bg-[#F4F2EC]"
                >
                  <Pill className="h-4 w-4 text-[#B56D29]" />
                  Prescription
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddMenuOpen(false);
                    onQuickAdd('visit');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#2A332B] transition hover:bg-[#F4F2EC]"
                >
                  <Stethoscope className="h-4 w-4 text-[#245A4F]" />
                  Doctor visit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddMenuOpen(false);
                    onQuickAdd('allergy');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#2A332B] transition hover:bg-[#F4F2EC]"
                >
                  <Heart className="h-4 w-4 text-[#A2332F]" />
                  Allergy
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#DAE3D5] bg-[#E7EEE4] px-7 py-7 sm:px-9 sm:py-8">
        <img
          src="/images/hero-journal.jpg"
          alt=""
          className="pointer-events-none absolute inset-y-0 right-0 h-full w-full object-cover object-right opacity-90 sm:w-[68%]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#E7EEE4] via-[#E7EEE4]/92 to-transparent sm:via-[#E7EEE4]/75" />

        <div className="relative z-10 max-w-lg">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-[#4C5C4E]">
            YOUR MEDICAL JOURNEY
          </p>
          <h2 className="font-serif-editorial mt-2 text-2xl font-semibold leading-[1.15] text-[#1C241E] sm:text-[32px]">
            A little history.
            <br />
            A healthier tomorrow.
          </h2>
          <p className="mt-2.5 text-sm text-[#4F5B50]">
            Your medical history, in chronological order.
          </p>
        </div>
      </section>

      {/* Timeline Header */}
      <div className="flex flex-col justify-between gap-3 pt-1 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-serif-editorial text-2xl font-semibold text-[#1C241E]">
            The timeline
          </h2>
          <p className="text-xs text-[#667067]">Explore your health milestones</p>
        </div>

        <div className="relative w-fit">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as TimelineFilter)}
            aria-label="Filter timeline events"
            className="appearance-none rounded-xl border border-[#DFDCD1] bg-white py-2 pr-9 pl-4 text-sm font-medium text-[#1C241E] shadow-2xs focus:border-[#1E462F] focus:outline-none"
          >
            <option value="all">All events</option>
            <option value="report">Medical reports</option>
            <option value="prescription">Prescriptions</option>
            <option value="visit">Doctor visits</option>
            <option value="allergy">Allergies</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C665D]" />
        </div>
      </div>

      {/* Chronological Timeline List */}
      {events.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Your timeline is empty"
          description="Add your first medical report, prescription, or doctor consultation to begin building your personal health story."
          actionLabel="Add first entry"
          onAction={() => onQuickAdd('report')}
        />
      ) : (
        <div className="relative space-y-4">
          {events.map((ev, index) => {
            const meta = kindMeta[ev.kind];
            const Icon = meta.icon;
            const dateParts = formatTimelineDateParts(ev.date);
            const isLast = index === events.length - 1;
            const attachment =
              ev.kind === 'report' ? ev.raw.attachment : undefined;

            return (
              <div key={ev.id} className="relative flex items-stretch gap-3 sm:gap-5">
                {/* Date column + vertical rail */}
                <div className="flex w-16 shrink-0 items-start justify-end gap-3 pt-5 sm:w-22 sm:gap-4">
                  <div className="text-right tabular-nums">
                    <span className="block text-xs font-bold tracking-wide text-[#2A332B]">
                      {dateParts.dayMonth}
                    </span>
                    <span className="block text-[11px] font-medium text-[#7A837B]">
                      {dateParts.year}
                    </span>
                  </div>

                  <div className="relative flex flex-col items-center self-stretch">
                    <span className="z-10 mt-1 h-3 w-3 rounded-full border-2 border-[#1E462F] bg-[#FAF8F4]" />
                    {!isLast && (
                      <span className="mt-1 w-px flex-1 bg-[#DEDAD0]" aria-hidden="true" />
                    )}
                  </div>
                </div>

                {/* Milestone Card */}
                <article className="flex flex-1 flex-col justify-between gap-4 rounded-2xl border border-[#E6E3DA] bg-white px-5 py-4 shadow-2xs transition hover:border-[#D3CEC1] sm:flex-row sm:items-center">
                  <div className="flex min-w-0 items-start gap-4">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${meta.iconBg} ${meta.iconText}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>

                    <div className="min-w-0 space-y-1">
                      <Badge tone={meta.badgeTone}>{meta.label}</Badge>
                      <h3 className="font-serif-editorial text-[18px] font-semibold leading-snug text-[#1C241E]">
                        {ev.title}
                      </h3>
                      <p className="line-clamp-2 text-sm text-[#555E55]">
                        {ev.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-xs text-[#6B746C]">
                        {ev.metaPrimary && (
                          <span className="inline-flex items-center gap-1.5">
                            {ev.kind === 'report' && !ev.raw.provider ? (
                              <FlaskConical className="h-3.5 w-3.5 text-[#7B847B]" />
                            ) : (
                              <User className="h-3.5 w-3.5 text-[#7B847B]" />
                            )}
                            {ev.metaPrimary}
                          </span>
                        )}
                        {ev.metaSecondary && (
                          <span className="inline-flex items-center gap-1.5">
                            <span>·</span>
                            <Building2 className="h-3.5 w-3.5 text-[#7B847B]" />
                            {ev.metaSecondary}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Actions */}
                  <div className="flex shrink-0 flex-row items-center justify-between gap-2 sm:flex-col sm:items-end">
                    <button
                      type="button"
                      onClick={() => setSelectedEvent(ev)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFDCD1] bg-[#FDFCF9] px-3.5 py-2 text-xs font-semibold text-[#1C241E] transition hover:bg-[#F3F1EA]"
                    >
                      View details →
                    </button>

                    {attachment && (
                      <a
                        href={attachment.dataUrl}
                        download={attachment.name}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B746C] hover:text-[#1E462F]"
                      >
                        <Paperclip className="h-3.5 w-3.5 text-[#B4443F]" />
                        <span className="max-w-[165px] truncate">{attachment.name}</span>
                        <span className="text-[#8E968E]">
                          ({formatFileSize(attachment.size)})
                        </span>
                      </a>
                    )}
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      )}

      {/* Milestone Details Modal */}
      <Modal
        open={selectedEvent !== null}
        onClose={() => setSelectedEvent(null)}
        title={selectedEvent?.title ?? ''}
        subtitle={
          selectedEvent
            ? `${kindMeta[selectedEvent.kind].label} · ${formatDate(selectedEvent.date)}`
            : ''
        }
        size="lg"
      >
        {selectedEvent && (
          <div className="space-y-5">
            {selectedEvent.kind === 'report' && (
              <>
                <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F4F2EB] p-4 text-xs">
                  <div>
                    <span className="text-[#667067]">Facility</span>
                    <p className="mt-0.5 font-semibold text-[#1C241E]">
                      {selectedEvent.raw.facility || '—'}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#667067]">Ordering Provider</span>
                    <p className="mt-0.5 font-semibold text-[#1C241E]">
                      {selectedEvent.raw.provider || '—'}
                    </p>
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-[#39423A]">
                  {selectedEvent.raw.summary || 'No clinical summary entered.'}
                </p>
                {selectedEvent.raw.keyFindings.length > 0 && (
                  <div className="overflow-hidden rounded-xl border border-[#E6E3DA] bg-white">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[#F6F4EE] text-xs font-semibold text-[#5C665D]">
                        <tr>
                          <th className="px-4 py-2.5">Metric</th>
                          <th className="px-4 py-2.5">Result</th>
                          <th className="px-4 py-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFECE3]">
                        {selectedEvent.raw.keyFindings.map((m, i) => (
                          <tr key={i}>
                            <td className="px-4 py-2.5 font-medium text-[#1C241E]">
                              {m.label}
                            </td>
                            <td className="px-4 py-2.5 font-semibold tabular-nums">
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
                )}
              </>
            )}

            {selectedEvent.kind === 'prescription' && (
              <div className="space-y-3 text-sm text-[#39423A]">
                <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F4F2EB] p-4 text-xs">
                  <div>
                    <span className="text-[#667067]">Dosage &amp; Form</span>
                    <p className="mt-0.5 font-semibold text-[#1C241E]">
                      {selectedEvent.raw.dosage} · {selectedEvent.raw.form}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#667067]">Prescribed By</span>
                    <p className="mt-0.5 font-semibold text-[#1C241E]">
                      {selectedEvent.raw.prescribedBy || '—'}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#667067]">Pharmacy</span>
                    <p className="mt-0.5 font-semibold text-[#1C241E]">
                      {selectedEvent.raw.pharmacy || '—'}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#667067]">Refills Remaining</span>
                    <p className="mt-0.5 font-semibold text-[#1C241E]">
                      {selectedEvent.raw.refillsRemaining}
                    </p>
                  </div>
                </div>
                <p>
                  <span className="font-semibold">Schedule: </span>
                  {selectedEvent.raw.frequency}
                </p>
                {selectedEvent.raw.instructions && (
                  <p className="rounded-xl border border-[#E6E3DA] bg-white p-3.5 text-xs leading-relaxed text-[#555E55]">
                    {selectedEvent.raw.instructions}
                  </p>
                )}
              </div>
            )}

            {selectedEvent.kind === 'visit' && (
              <div className="space-y-3 text-sm text-[#39423A]">
                <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F4F2EB] p-4 text-xs">
                  <div>
                    <span className="text-[#667067]">Doctor</span>
                    <p className="mt-0.5 font-semibold text-[#1C241E]">
                      {selectedEvent.raw.doctorName} ({selectedEvent.raw.specialty})
                    </p>
                  </div>
                  <div>
                    <span className="text-[#667067]">Date &amp; Time</span>
                    <p className="mt-0.5 font-semibold text-[#1C241E] tabular-nums">
                      {formatDate(selectedEvent.raw.date)} · {formatTime(selectedEvent.raw.time)}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <span className="text-[#667067]">Facility</span>
                    <p className="mt-0.5 font-semibold text-[#1C241E]">
                      {selectedEvent.raw.facility} ({selectedEvent.raw.visitType})
                    </p>
                  </div>
                </div>
                {selectedEvent.raw.reason && (
                  <p>
                    <span className="font-semibold">Reason: </span>
                    {selectedEvent.raw.reason}
                  </p>
                )}
                {selectedEvent.raw.notes && (
                  <p className="rounded-xl border border-[#E6E3DA] bg-white p-3.5 text-xs leading-relaxed text-[#555E55]">
                    {selectedEvent.raw.notes}
                  </p>
                )}
              </div>
            )}

            {selectedEvent.kind === 'allergy' && (
              <div className="space-y-3 text-sm text-[#39423A]">
                <p>
                  <span className="font-semibold">Observed reaction: </span>
                  {selectedEvent.raw.reaction}
                </p>
                {selectedEvent.raw.emergencyAction && (
                  <div className="rounded-xl border border-[#F4CDCB] bg-[#FCEAEA] p-3.5 text-xs text-[#8D2824]">
                    <span className="font-bold uppercase tracking-wider">
                      Emergency action:{' '}
                    </span>
                    {selectedEvent.raw.emergencyAction}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2.5 border-t border-[#ECE9DF] pt-4">
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="rounded-xl border border-[#DFDCD1] bg-white px-4 py-2 text-sm font-medium text-[#39423A] hover:bg-[#F4F2EC]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const targetSection = kindMeta[selectedEvent.kind].section;
                  setSelectedEvent(null);
                  onNavigate(targetSection);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E462F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#173725]"
              >
                <Calendar className="h-4 w-4" />
                Open in {kindMeta[selectedEvent.kind].label}s
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
