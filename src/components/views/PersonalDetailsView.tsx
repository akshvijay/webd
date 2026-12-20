import { useRef, useState, type FormEvent } from 'react';
import {
  Download,
  HeartPulse,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import type { PatientProfile } from '../../types/medical';
import { calculateAge, formatArchiveHeaderDate } from '../../utils/formatters';

interface PersonalDetailsViewProps {
  profile: PatientProfile;
  onSaveProfile: (profile: PatientProfile) => void;
  onOpenEmergencyCard: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onRequestResetDemo: () => void;
  onRequestClearAll: () => void;
}

const BLOOD_TYPES = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'Unknown'];

export function PersonalDetailsView({
  profile,
  onSaveProfile,
  onOpenEmergencyCard,
  onExportJson,
  onImportJson,
  onRequestResetDemo,
  onRequestClearAll,
}: PersonalDetailsViewProps) {
  const [form, setForm] = useState<PatientProfile>(profile);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const age = calculateAge(form.dateOfBirth);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSaveProfile(form);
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
            Personal details.
          </h1>
          <p className="mt-1 text-sm text-[#5D665E]">
            Identity, emergency contacts, insurance, and private local archive backups.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenEmergencyCard}
          className="inline-flex shrink-0 items-center gap-2 self-start rounded-xl border border-[#DFDCD1] bg-white px-4 py-2.5 text-sm font-semibold text-[#1C241E] shadow-2xs transition hover:bg-[#F5F3EC] sm:self-auto"
        >
          <HeartPulse className="h-4 w-4 text-[#A2332F]" />
          View emergency card
        </button>
      </div>

      {/* Patient Profile Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#E6E3DA] bg-white p-6 shadow-2xs"
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE3] pb-4">
          <div>
            <h2 className="font-serif-editorial text-xl font-semibold text-[#1C241E]">
              Health identity &amp; care team
            </h2>
            <p className="text-xs text-[#667067]">
              {age !== null ? `${age} years old · ` : ''}
              Synced directly to your Allergy Passport &amp; Emergency Card.
            </p>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#1E462F] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#173725]"
          >
            <Save className="h-4 w-4" />
            Save details
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-[#39423A]">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#39423A]">
              Date of Birth
            </label>
            <input
              type="date"
              value={form.dateOfBirth}
              onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
              className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#39423A]">
              Blood Group
            </label>
            <select
              value={form.bloodType}
              onChange={(e) => setForm({ ...form, bloodType: e.target.value })}
              className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
            >
              {BLOOD_TYPES.map((bt) => (
                <option key={bt} value={bt}>
                  {bt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#39423A]">
              Height
            </label>
            <input
              type="text"
              placeholder="e.g. 165 cm"
              value={form.height}
              onChange={(e) => setForm({ ...form, height: e.target.value })}
              className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#39423A]">
              Weight
            </label>
            <input
              type="text"
              placeholder="e.g. 59 kg"
              value={form.weight}
              onChange={(e) => setForm({ ...form, weight: e.target.value })}
              className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#39423A]">
              Primary Physician
            </label>
            <input
              type="text"
              value={form.primaryPhysician}
              onChange={(e) => setForm({ ...form, primaryPhysician: e.target.value })}
              className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#39423A]">
              Insurance Provider
            </label>
            <input
              type="text"
              value={form.insuranceProvider}
              onChange={(e) => setForm({ ...form, insuranceProvider: e.target.value })}
              className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#39423A]">
              Policy / Member ID
            </label>
            <input
              type="text"
              value={form.policyNumber}
              onChange={(e) => setForm({ ...form, policyNumber: e.target.value })}
              className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 font-mono text-sm focus:border-[#1E462F] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-6 border-t border-[#EFECE3] pt-5">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#667067]">
            Emergency Contact
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Contact Name
              </label>
              <input
                type="text"
                placeholder="e.g. Rohan Sharma"
                value={form.emergencyContactName}
                onChange={(e) =>
                  setForm({ ...form, emergencyContactName: e.target.value })
                }
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Relationship
              </label>
              <input
                type="text"
                placeholder="e.g. Spouse / Parent"
                value={form.emergencyContactRelation}
                onChange={(e) =>
                  setForm({ ...form, emergencyContactRelation: e.target.value })
                }
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#39423A]">
                Phone Number
              </label>
              <input
                type="tel"
                placeholder="e.g. +91 98765 43210"
                value={form.emergencyContactPhone}
                onChange={(e) =>
                  setForm({ ...form, emergencyContactPhone: e.target.value })
                }
                className="w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-sm focus:border-[#1E462F] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </form>

      {/* Local Archive Backup */}
      <section className="rounded-2xl border border-[#E6E3DA] bg-white p-6 shadow-2xs">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EDF3EA] text-[#1E462F]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-serif-editorial text-xl font-semibold text-[#1C241E]">
              Archive portability &amp; storage
            </h2>
            <p className="text-xs text-[#667067]">
              All records stay privately in this browser. Export a JSON copy anytime for safekeeping.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onExportJson}
              className="inline-flex items-center gap-2 rounded-xl border border-[#DFDCD1] bg-[#FDFCF9] px-4 py-2 text-sm font-medium text-[#1C241E] transition hover:bg-[#F3F1EA]"
            >
              <Download className="h-4 w-4 text-[#5C665D]" />
              Export JSON backup
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl border border-[#DFDCD1] bg-[#FDFCF9] px-4 py-2 text-sm font-medium text-[#1C241E] transition hover:bg-[#F3F1EA]"
            >
              <Upload className="h-4 w-4 text-[#5C665D]" />
              Restore from backup
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportJson(file);
                e.target.value = '';
              }}
            />
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onRequestResetDemo}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#5C665D] transition hover:bg-[#F3F1EA] hover:text-[#1C241E]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restore sample archive
            </button>
            <button
              type="button"
              onClick={onRequestClearAll}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#A2332F] transition hover:bg-[#FCEAEA]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear all records
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
