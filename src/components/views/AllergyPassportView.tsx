import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Droplet,
  Edit3,
  MoreHorizontal,
  Phone,
  Plus,
  Printer,
  ShieldPlus,
  Siren,
  Trash2,
} from 'lucide-react';
import type {
  Allergy,
  AllergyCategory,
  AllergySeverity,
  PatientProfile,
} from '../../types/medical';
import { formatArchiveHeaderDate, generateId } from '../../utils/formatters';
import { Badge, type BadgeTone } from '../ui/Badge';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { EmptyState } from '../ui/EmptyState';
import { Modal } from '../ui/Modal';

interface AllergyPassportViewProps {
  allergies: Allergy[];
  profile: PatientProfile;
  onSaveAllergy: (item: Allergy) => void;
  onDeleteAllergy: (id: string) => void;
  onEditPersonalDetails: () => void;
  onOpenEmergencyCard: () => void;
  createModalRequested: boolean;
  onDismissCreateRequest: () => void;
}

const CATEGORIES: AllergyCategory[] = [
  'Medication',
  'Food',
  'Environmental',
  'Insect',
  'Other',
];

const SEVERITIES: AllergySeverity[] = ['Mild', 'Moderate', 'Severe', 'Anaphylactic'];

const SEVERITY_BADGE: Record<
  AllergySeverity,
  { label: string; tone: BadgeTone; rank: number }
> = {
  Anaphylactic: { label: 'Anaphylactic', tone: 'rose', rank: 4 },
  Severe: { label: 'High severity', tone: 'rose', rank: 3 },
  Moderate: { label: 'Moderate severity', tone: 'amber', rank: 2 },
  Mild: { label: 'Mild severity', tone: 'sage', rank: 1 },
};

function createBlankAllergy(): Omit<Allergy, 'id' | 'updatedAt'> {
  return {
    allergen: '',
    category: 'Food',
    severity: 'Moderate',
    reaction: '',
    diagnosedDate: new Date().toISOString().slice(0, 10),
    verifiedBy: '',
    emergencyAction: '',
    active: true,
  };
}

function AllergyIllustIcon({ allergy }: { allergy: Allergy }) {
  const lower = allergy.allergen.toLowerCase();
  if (lower.includes('peanut') || lower.includes('nut') || allergy.category === 'Food') {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F9EFE3] text-[#9A632C]">
        <svg viewBox="0 0 36 36" className="h-7 w-7" fill="none">
          <path
            d="M22.5 7.5c2.8 0 5 2.2 5 5 0 1.8-.9 3.4-2.2 4.3-.7.5-.7 1.9 0 2.4 1.4.9 2.2 2.5 2.2 4.3 0 2.8-2.2 5-5 5-2 0-3.7-1.1-4.5-2.8-.4-.9-1.6-.9-2 0-.8 1.7-2.5 2.8-4.5 2.8-2.8 0-5-2.2-5-5 0-1.8.9-3.4 2.2-4.3.7-.5.7-1.9 0-2.4C7.4 15.9 6.5 14.3 6.5 12.5c0-2.8 2.2-5 5-5 2 0 3.7 1.1 4.5 2.8.4.9 1.6.9 2 0 .8-1.7 2.5-2.8 4.5-2.8z"
            fill="#DFB684"
            stroke="#9C6A36"
            strokeWidth="1.6"
          />
          <path
            d="M12.5 11.5c1.5 2 1.5 11 0 13M21.5 11.5c-1.5 2-1.5 11 0 13"
            stroke="#9C6A36"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.65"
          />
        </svg>
      </div>
    );
  }

  if (
    lower.includes('pollen') ||
    lower.includes('ragweed') ||
    allergy.category === 'Environmental'
  ) {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EEF3EA] text-[#355E34]">
        <svg viewBox="0 0 36 36" className="h-7 w-7" fill="none">
          <path
            d="M18 28V16M18 22c-4 0-7-2.5-7-6 3.5 0 6.5 2.2 7 6zm0-2c4 0 7-2.5 7-6-3.5 0-6.5 2.2-7 6z"
            stroke="#466D3E"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="11" r="2.2" fill="#E3B54A" />
          <circle cx="14.5" cy="10.5" r="2" fill="#FAF7EE" stroke="#9EA68D" strokeWidth="1" />
          <circle cx="21.5" cy="10.5" r="2" fill="#FAF7EE" stroke="#9EA68D" strokeWidth="1" />
          <circle cx="18" cy="7.5" r="2" fill="#FAF7EE" stroke="#9EA68D" strokeWidth="1" />
        </svg>
      </div>
    );
  }

  return (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F8EAE9] text-[#A2332F]">
      <ShieldPlus className="h-5 w-5" />
    </div>
  );
}

export function AllergyPassportView({
  allergies,
  profile,
  onSaveAllergy,
  onDeleteAllergy,
  onEditPersonalDetails,
  onOpenEmergencyCard,
  createModalRequested,
  onDismissCreateRequest,
}: AllergyPassportViewProps) {
  const [localModalOpen, setLocalModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(createBlankAllergy());
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Allergy | null>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  const modalOpen = localModalOpen || createModalRequested;

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const sortedAllergies = [...allergies].sort((a, b) => {
    if (a.active !== b.active) return a.active ? -1 : 1;
    return SEVERITY_BADGE[b.severity].rank - SEVERITY_BADGE[a.severity].rank;
  });

  const closeModal = () => {
    setLocalModalOpen(false);
    setEditingId(null);
    setForm(createBlankAllergy());
    if (createModalRequested) onDismissCreateRequest();
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm(createBlankAllergy());
    setLocalModalOpen(true);
  };

  const openEdit = (item: Allergy) => {
    setEditingId(item.id);
    setForm({
      allergen: item.allergen,
      category: item.category,
      severity: item.severity,
      reaction: item.reaction,
      diagnosedDate: item.diagnosedDate,
      verifiedBy: item.verifiedBy,
      emergencyAction: item.emergencyAction,
      active: item.active,
    });
    setOpenMenuId(null);
    setLocalModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSaveAllergy({
      ...form,
      id: editingId ?? generateId('alg'),
      updatedAt: new Date().toISOString(),
    });
    closeModal();
  };

  return (
    <div className="space-y-6">
      {/* Banner Header */}
      <section className="relative overflow-hidden rounded-2xl border border-[#DAE3D5] bg-[#E7EEE4] px-7 py-6 sm:px-9 sm:py-7">
        <img
          src="/images/allergy-banner.jpg"
          alt=""
          className="pointer-events-none absolute inset-y-0 right-0 h-full w-full object-cover object-right opacity-90 sm:w-[60%]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#E7EEE4] via-[#E7EEE4]/92 to-transparent sm:via-[#E7EEE4]/80" />

        <div className="relative z-10 max-w-xl">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-[#4C5C4E]">
            {formatArchiveHeaderDate()} · MY PRIVATE ARCHIVE
          </p>
          <h1 className="font-serif-editorial mt-1.5 text-3xl font-semibold tracking-tight text-[#1C241E] sm:text-[36px]">
            Your allergy passport.
          </h1>
          <p className="mt-1.5 text-sm text-[#4F5B50]">
            A quick reference to share with your healthcare provider.
          </p>
        </div>
      </section>

      {/* Known Allergies Card */}
      <section
        ref={menuContainerRef}
        className="rounded-2xl border border-[#E6E3DA] bg-white p-6 shadow-2xs"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF3EA] text-[#1E462F]">
              <ShieldPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-serif-editorial text-xl font-semibold text-[#1C241E]">
                Known allergies
              </h2>
              <p className="text-xs text-[#667067]">
                All substances you&apos;re allergic to and the typical reaction.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#1E462F] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#173725]"
          >
            <Plus className="h-4 w-4" />
            Add allergy
          </button>
        </div>

        <div className="mt-5 space-y-3">
          {sortedAllergies.length === 0 ? (
            <EmptyState
              icon={ShieldPlus}
              title="No allergies recorded"
              description="Document food, medication, or environmental allergies to keep your healthcare providers informed."
              actionLabel="Add allergy"
              onAction={openCreateModal}
            />
          ) : (
            sortedAllergies.map((alg) => {
              const sev = SEVERITY_BADGE[alg.severity];
              return (
                <div
                  key={alg.id}
                  className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#EAE7DE] bg-[#FDFCF9]/70 px-4 py-3.5 transition hover:border-[#D6D1C4] ${
                    alg.active ? '' : 'opacity-60'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <AllergyIllustIcon allergy={alg} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-serif-editorial text-lg font-semibold text-[#1C241E]">
                          {alg.allergen}
                        </h3>
                        {!alg.active && <Badge tone="stone">Resolved</Badge>}
                      </div>
                      <p className="text-sm text-[#555E55]">
                        Reaction: {alg.reaction || 'Not specified'}
                      </p>
                      {alg.emergencyAction && (
                        <p className="mt-0.5 text-xs text-[#667067]">
                          Plan: {alg.emergencyAction}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="relative flex items-center gap-3">
                    <Badge tone={sev.tone}>{sev.label}</Badge>
                    <button
                      type="button"
                      onClick={() =>
                        setOpenMenuId((prev) => (prev === alg.id ? null : alg.id))
                      }
                      className="rounded-lg p-1.5 text-[#667067] transition hover:bg-[#EFECE3] hover:text-[#1C241E]"
                      aria-label={`Actions for ${alg.allergen}`}
                    >
                      <MoreHorizontal className="h-5 w-5" />
                    </button>

                    {openMenuId === alg.id && (
                      <div className="absolute right-0 top-full z-20 mt-1.5 w-44 overflow-hidden rounded-xl border border-[#E5E1D6] bg-white p-1 shadow-lg">
                        <button
                          type="button"
                          onClick={() => openEdit(alg)}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#2A332B] hover:bg-[#F4F2EC]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit allergy
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSaveAllergy({
                              ...alg,
                              active: !alg.active,
                              updatedAt: new Date().toISOString(),
                            });
                            setOpenMenuId(null);
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#2A332B] hover:bg-[#F4F2EC]"
                        >
                          <ShieldPlus className="h-3.5 w-3.5" />
                          {alg.active ? 'Mark resolved' : 'Mark active'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            setDeleteTarget(alg);
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#A2332F] hover:bg-[#FCEAEA]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Emergency Information Card */}
      <section className="relative overflow-hidden rounded-2xl border border-[#E6E3DA] bg-white p-6 shadow-2xs">
        <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF3EA] text-[#1E462F]">
              <Siren className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-serif-editorial text-xl font-semibold text-[#1C241E]">
                Emergency information
              </h2>
              <p className="text-xs text-[#667067]">
                Important details for urgent or emergency care.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onEditPersonalDetails}
              className="rounded-xl border border-[#DFDCD1] bg-[#FDFCF9] px-3 py-1.5 text-xs font-semibold text-[#1C241E] transition hover:bg-[#F3F1EA]"
            >
              Edit details
            </button>
            <button
              type="button"
              onClick={onOpenEmergencyCard}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFDCD1] bg-[#FDFCF9] px-3 py-1.5 text-xs font-semibold text-[#1C241E] transition hover:bg-[#F3F1EA]"
            >
              <Printer className="h-3.5 w-3.5" />
              Print card
            </button>
          </div>
        </div>

        <div className="relative z-10 mt-6 flex flex-col gap-6 sm:flex-row sm:items-center md:pr-56">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FCEAEA] text-[#A2332F]">
              <Droplet className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-[11px] font-semibold tracking-[0.12em] text-[#667067]">
                BLOOD GROUP
              </span>
              <span className="font-serif-editorial text-2xl font-bold text-[#1E462F]">
                {profile.bloodType || 'Unknown'}
              </span>
            </div>
          </div>

          <div className="hidden h-10 w-px bg-[#E6E3DA] sm:block" />

          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F3F1EA] text-[#5C665D]">
              <Phone className="h-4 w-4" />
            </div>
            <div>
              <span className="block text-[11px] font-semibold tracking-[0.12em] text-[#667067]">
                EMERGENCY CONTACT
              </span>
              {profile.emergencyContactName || profile.emergencyContactPhone ? (
                <span className="text-sm font-semibold text-[#1C241E]">
                  {profile.emergencyContactName}
                  {profile.emergencyContactRelation
                    ? ` (${profile.emergencyContactRelation})`
                    : ''}
                  {profile.emergencyContactPhone
                    ? ` · ${profile.emergencyContactPhone}`
                    : ''}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onEditPersonalDetails}
                  className="font-serif-editorial text-base italic text-[#667067] underline-offset-2 hover:text-[#1E462F] hover:underline"
                >
                  Not added
                </button>
              )}
            </div>
          </div>
        </div>

        <img
          src="/images/emergency-kit.jpg"
          alt=""
          className="pointer-events-none absolute right-2 bottom-0 hidden h-32 w-56 object-contain mix-blend-multiply opacity-90 md:block"
        />
      </section>

      {/* Add / Edit Allergy Modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editingId ? 'Edit allergy entry' : 'Add allergy'}
        subtitle="Record substances, reactions, and emergency care guidance."
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Allergen / Substance *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Peanuts, Pollen, Penicillin"
                value={form.allergen}
                onChange={(e) => setForm({ ...form, allergen: e.target.value })}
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
                  setForm({ ...form, category: e.target.value as AllergyCategory })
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

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Severity
              </label>
              <select
                value={form.severity}
                onChange={(e) =>
                  setForm({ ...form, severity: e.target.value as AllergySeverity })
                }
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              >
                {SEVERITIES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Diagnosed Date
              </label>
              <input
                type="date"
                value={form.diagnosedDate}
                onChange={(e) => setForm({ ...form, diagnosedDate: e.target.value })}
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Verified By
              </label>
              <input
                type="text"
                placeholder="e.g. Dr. Priya Sharma"
                value={form.verifiedBy}
                onChange={(e) => setForm({ ...form, verifiedBy: e.target.value })}
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Typical Reaction *
              </label>
              <textarea
                rows={2}
                required
                placeholder="e.g. Skin irritation, sneezing, hives..."
                value={form.reaction}
                onChange={(e) => setForm({ ...form, reaction: e.target.value })}
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Emergency Action / Precautions
              </label>
              <textarea
                rows={2}
                placeholder="e.g. Carry antihistamine or EpiPen, avoid peanut oils..."
                value={form.emergencyAction}
                onChange={(e) => setForm({ ...form, emergencyAction: e.target.value })}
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
              {editingId ? 'Save changes' : 'Add allergy'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Allergy Entry"
        description={`Remove "${deleteTarget?.allergen}" from your allergy passport?`}
        onConfirm={() => {
          if (deleteTarget) onDeleteAllergy(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
