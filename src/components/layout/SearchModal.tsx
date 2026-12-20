import { useMemo, useState } from 'react';
import { Calendar, Clock, FileText, Heart, Pill, Search, X } from 'lucide-react';
import type { MedicalVaultData, RecordSection } from '../../types/medical';
import { formatDate } from '../../utils/formatters';
import { Modal } from '../ui/Modal';

interface SearchModalProps {
  open: boolean;
  data: MedicalVaultData;
  onClose: () => void;
  onNavigate: (section: RecordSection) => void;
}

interface SearchHit {
  id: string;
  section: RecordSection;
  title: string;
  subtitle: string;
  kindLabel: string;
}

export function SearchModal({ open, data, onClose, onNavigate }: SearchModalProps) {
  const [query, setQuery] = useState('');

  const hits = useMemo<SearchHit[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const results: SearchHit[] = [];

    for (const rep of data.reports) {
      if (
        rep.title.toLowerCase().includes(q) ||
        rep.facility.toLowerCase().includes(q) ||
        rep.provider.toLowerCase().includes(q) ||
        rep.summary.toLowerCase().includes(q) ||
        rep.keyFindings.some((k) => k.label.toLowerCase().includes(q))
      ) {
        results.push({
          id: rep.id,
          section: 'folders',
          title: rep.title,
          subtitle: `${formatDate(rep.date)} · ${rep.facility || rep.category}`,
          kindLabel: 'Medical report',
        });
      }
    }

    for (const rx of data.prescriptions) {
      if (
        rx.medicationName.toLowerCase().includes(q) ||
        rx.prescribedBy.toLowerCase().includes(q) ||
        rx.instructions.toLowerCase().includes(q) ||
        rx.frequency.toLowerCase().includes(q)
      ) {
        results.push({
          id: rx.id,
          section: 'cabinet',
          title: `${rx.medicationName} (${rx.dosage})`,
          subtitle: `${rx.prescribedBy || 'Prescription'} · ${rx.frequency}`,
          kindLabel: 'Prescription',
        });
      }
    }

    for (const apt of data.appointments) {
      if (
        apt.title.toLowerCase().includes(q) ||
        apt.doctorName.toLowerCase().includes(q) ||
        apt.specialty.toLowerCase().includes(q) ||
        apt.notes.toLowerCase().includes(q)
      ) {
        results.push({
          id: apt.id,
          section: 'visits',
          title: apt.title,
          subtitle: `${formatDate(apt.date)} · ${apt.doctorName}`,
          kindLabel: 'Doctor visit',
        });
      }
    }

    for (const alg of data.allergies) {
      if (
        alg.allergen.toLowerCase().includes(q) ||
        alg.reaction.toLowerCase().includes(q)
      ) {
        results.push({
          id: alg.id,
          section: 'allergy-passport',
          title: alg.allergen,
          subtitle: `${alg.severity} · ${alg.reaction}`,
          kindLabel: 'Allergy',
        });
      }
    }

    return results.slice(0, 12);
  }, [query, data]);

  const icons: Record<RecordSection, typeof FileText> = {
    story: Clock,
    folders: FileText,
    cabinet: Pill,
    'allergy-passport': Heart,
    visits: Calendar,
    personal: FileText,
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Search your health archive"
      subtitle="Find medical reports, medications, doctor visits, or allergies."
      size="md"
    >
      <div className="space-y-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B746C]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a medication, test name, doctor, or allergen..."
            className="w-full rounded-xl border border-[#DFDCD1] bg-white py-2.5 pr-9 pl-10 text-sm text-[#1C241E] placeholder:text-[#8E968E] focus:border-[#1E462F] focus:outline-none focus:ring-2 focus:ring-[#1E462F]/15"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7A837B] hover:text-[#1C241E]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {query.trim().length === 0 ? (
          <p className="py-6 text-center text-sm text-[#6B746C]">
            Start typing to search across all entries in your private archive.
          </p>
        ) : hits.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#6B746C]">
            No records matched &ldquo;{query}&rdquo;.
          </p>
        ) : (
          <ul className="divide-y divide-[#EFECE3] overflow-hidden rounded-xl border border-[#E6E3DA] bg-white">
            {hits.map((hit) => {
              const Icon = icons[hit.section];
              return (
                <li key={`${hit.section}-${hit.id}`}>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate(hit.section);
                      onClose();
                    }}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-[#F7F5EF]"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EDF2EA] text-[#1E462F]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-[#1C241E]">
                          {hit.title}
                        </span>
                        <span className="rounded-full bg-[#F3F1EA] px-2 py-0.5 text-[11px] font-medium text-[#5A645B]">
                          {hit.kindLabel}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[#667067]">
                        {hit.subtitle}
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Modal>
  );
}
