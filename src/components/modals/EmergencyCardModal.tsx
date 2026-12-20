import { AlertOctagon, Phone, Pill, Printer, ShieldAlert, User } from 'lucide-react';
import type { MedicalVaultData } from '../../types/medical';
import { calculateAge, formatDate } from '../../utils/formatters';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';

interface EmergencyCardModalProps {
  open: boolean;
  data: MedicalVaultData;
  onClose: () => void;
}

export function EmergencyCardModal({ open, data, onClose }: EmergencyCardModalProps) {
  const { profile } = data;
  const age = calculateAge(profile.dateOfBirth);
  const activeAllergies = data.allergies.filter((a) => a.active);
  const activeMeds = data.prescriptions.filter((p) => p.status === 'active');

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Emergency Medical ID Card"
      subtitle="Critical allergies, active medications, and emergency contact snapshot."
      size="lg"
      headerAction={
        <button
          type="button"
          onClick={() => window.print()}
          className="no-print inline-flex items-center gap-1.5 rounded-xl border border-[#DFDCD1] bg-white px-3 py-1.5 text-xs font-semibold text-[#1C241E] transition hover:bg-[#F4F2EC]"
        >
          <Printer className="h-3.5 w-3.5" />
          Print Card
        </button>
      }
    >
      <div className="space-y-5">
        <div className="rounded-2xl border border-[#E6DFD3] bg-[#F4F2EB] p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1E462F] text-white shadow-xs">
                <User className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-serif-editorial text-xl font-bold text-[#1C241E]">
                  {profile.fullName || 'Unnamed Patient'}
                </h3>
                <p className="text-sm text-[#555E55] tabular-nums">
                  DOB: {formatDate(profile.dateOfBirth)}
                  {age !== null ? ` (${age} yrs)` : ''}
                  {profile.height ? ` · ${profile.height}` : ''}
                  {profile.weight ? ` · ${profile.weight}` : ''}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2 text-center">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#7A837B]">
                Blood Group
              </span>
              <span className="font-serif-editorial text-lg font-bold text-[#1E462F]">
                {profile.bloodType || '—'}
              </span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#E3DFD3] pt-4 text-xs sm:grid-cols-2">
            <div className="flex items-center gap-2 text-[#39423A]">
              <Phone className="h-4 w-4 shrink-0 text-[#A2332F]" />
              <div>
                <span className="font-semibold">Emergency Contact: </span>
                <span>
                  {profile.emergencyContactName || 'Not added'}
                  {profile.emergencyContactRelation
                    ? ` (${profile.emergencyContactRelation})`
                    : ''}
                  {profile.emergencyContactPhone
                    ? ` — ${profile.emergencyContactPhone}`
                    : ''}
                </span>
              </div>
            </div>
            <div className="text-[#39423A]">
              <span className="font-semibold">Insurance: </span>
              <span>
                {profile.insuranceProvider || 'Not set'}
                {profile.policyNumber ? ` (${profile.policyNumber})` : ''}
              </span>
            </div>
          </div>
        </div>

        <div>
          <div className="mb-2.5 flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-[#A2332F]" />
            <h4 className="text-sm font-bold text-[#1C241E]">
              Known Allergies ({activeAllergies.length})
            </h4>
          </div>
          {activeAllergies.length === 0 ? (
            <p className="rounded-xl border border-[#E6E3DA] bg-white px-4 py-3 text-sm text-[#667067]">
              No active allergies recorded.
            </p>
          ) : (
            <div className="space-y-2">
              {activeAllergies.map((alg) => (
                <div
                  key={alg.id}
                  className="rounded-xl border border-[#E6E3DA] bg-white px-4 py-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <AlertOctagon
                        className={`h-4 w-4 ${
                          alg.severity === 'Anaphylactic' || alg.severity === 'Severe'
                            ? 'text-[#A2332F]'
                            : 'text-[#8F5314]'
                        }`}
                      />
                      <span className="font-semibold text-[#1C241E]">{alg.allergen}</span>
                    </div>
                    <Badge
                      tone={
                        alg.severity === 'Anaphylactic' || alg.severity === 'Severe'
                          ? 'rose'
                          : alg.severity === 'Moderate'
                            ? 'amber'
                            : 'sage'
                      }
                    >
                      {alg.severity}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-[#555E55]">{alg.reaction}</p>
                  {alg.emergencyAction && (
                    <p className="mt-1 text-xs font-medium text-[#A2332F]">
                      Action: {alg.emergencyAction}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="mb-2.5 flex items-center gap-2">
            <Pill className="h-4 w-4 text-[#1E462F]" />
            <h4 className="text-sm font-bold text-[#1C241E]">
              Active Medications ({activeMeds.length})
            </h4>
          </div>
          {activeMeds.length === 0 ? (
            <p className="rounded-xl border border-[#E6E3DA] bg-white px-4 py-3 text-sm text-[#667067]">
              No active prescriptions recorded.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {activeMeds.map((rx) => (
                <div
                  key={rx.id}
                  className="rounded-xl border border-[#E6E3DA] bg-white px-3.5 py-2.5"
                >
                  <p className="text-sm font-semibold text-[#1C241E]">
                    {rx.medicationName}{' '}
                    <span className="font-normal text-[#555E55]">· {rx.dosage}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-[#667067]">{rx.frequency}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
