import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Menu, X } from 'lucide-react';
import { SearchModal } from './components/layout/SearchModal';
import { Sidebar } from './components/layout/Sidebar';
import { EmergencyCardModal } from './components/modals/EmergencyCardModal';
import { ConfirmDialog } from './components/ui/ConfirmDialog';
import { AllergyPassportView } from './components/views/AllergyPassportView';
import { AppointmentsView } from './components/views/AppointmentsView';
import {
  HealthStoryView,
  type AddRecordKind,
} from './components/views/HealthStoryView';
import { MedicalReportsView } from './components/views/MedicalReportsView';
import { PersonalDetailsView } from './components/views/PersonalDetailsView';
import { PrescriptionsView } from './components/views/PrescriptionsView';
import type {
  Allergy,
  Appointment,
  MedicalReport,
  MedicalVaultData,
  PatientProfile,
  Prescription,
  RecordSection,
} from './types/medical';
import {
  createEmptyVaultData,
  loadVaultData,
  resetToDemoData,
  saveVaultData,
} from './utils/storage';

interface ToastMessage {
  id: number;
  tone: 'success' | 'error';
  text: string;
}

const SECTION_FROM_ADD: Record<AddRecordKind, RecordSection> = {
  report: 'folders',
  prescription: 'cabinet',
  visit: 'visits',
  allergy: 'allergy-passport',
};

function upsertById<T extends { id: string }>(items: T[], next: T): T[] {
  const exists = items.some((item) => item.id === next.id);
  return exists
    ? items.map((item) => (item.id === next.id ? next : item))
    : [next, ...items];
}

export function App() {
  const [vault, setVault] = useState<MedicalVaultData>(() => loadVaultData());
  const [activeSection, setActiveSection] = useState<RecordSection>('story');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [emergencyModalOpen, setEmergencyModalOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [requestedCreateKind, setRequestedCreateKind] = useState<AddRecordKind | null>(
    null
  );
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    setToast({ id: Date.now(), tone, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const commitVault = useCallback(
    (updater: (prev: MedicalVaultData) => MedicalVaultData, successMessage?: string) => {
      setVault((prev) => {
        const next = updater(prev);
        const result = saveVaultData(next);
        if (!result.ok) {
          notify(
            result.error ?? 'Failed to save changes to local browser storage.',
            'error'
          );
          return prev;
        }
        if (successMessage) notify(successMessage, 'success');
        return next;
      });
    },
    [notify]
  );

  const handleQuickAdd = (kind: AddRecordKind) => {
    setActiveSection(SECTION_FROM_ADD[kind]);
    setRequestedCreateKind(kind);
  };

  const handleSaveProfile = (profile: PatientProfile) => {
    commitVault((prev) => ({ ...prev, profile }), 'Personal details updated.');
  };

  const handleSavePrescription = (rx: Prescription) => {
    commitVault(
      (prev) => ({ ...prev, prescriptions: upsertById(prev.prescriptions, rx) }),
      `Saved prescription: ${rx.medicationName}`
    );
  };

  const handleDeletePrescription = (id: string) => {
    commitVault(
      (prev) => ({
        ...prev,
        prescriptions: prev.prescriptions.filter((p) => p.id !== id),
      }),
      'Prescription removed.'
    );
  };

  const handleSaveReport = (report: MedicalReport) => {
    commitVault(
      (prev) => ({ ...prev, reports: upsertById(prev.reports, report) }),
      `Saved medical report: ${report.title}`
    );
  };

  const handleDeleteReport = (id: string) => {
    commitVault(
      (prev) => ({
        ...prev,
        reports: prev.reports.filter((r) => r.id !== id),
      }),
      'Medical report removed.'
    );
  };

  const handleSaveAllergy = (allergy: Allergy) => {
    commitVault(
      (prev) => ({ ...prev, allergies: upsertById(prev.allergies, allergy) }),
      `Saved allergy: ${allergy.allergen}`
    );
  };

  const handleDeleteAllergy = (id: string) => {
    commitVault(
      (prev) => ({
        ...prev,
        allergies: prev.allergies.filter((a) => a.id !== id),
      }),
      'Allergy entry removed.'
    );
  };

  const handleSaveAppointment = (appointment: Appointment) => {
    commitVault(
      (prev) => ({
        ...prev,
        appointments: upsertById(prev.appointments, appointment),
      }),
      `Saved doctor visit: ${appointment.title}`
    );
  };

  const handleDeleteAppointment = (id: string) => {
    commitVault(
      (prev) => ({
        ...prev,
        appointments: prev.appointments.filter((a) => a.id !== id),
      }),
      'Doctor visit removed.'
    );
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(vault, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `medivault-archive-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    notify('Health archive exported as JSON.');
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<MedicalVaultData>;
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        !parsed.profile ||
        !Array.isArray(parsed.prescriptions) ||
        !Array.isArray(parsed.reports) ||
        !Array.isArray(parsed.allergies) ||
        !Array.isArray(parsed.appointments)
      ) {
        notify('Invalid MediVault backup file format.', 'error');
        return;
      }
      const imported: MedicalVaultData = {
        version: parsed.version ?? 1,
        profile: parsed.profile,
        prescriptions: parsed.prescriptions,
        reports: parsed.reports,
        allergies: parsed.allergies,
        appointments: parsed.appointments,
      };
      const saved = saveVaultData(imported);
      if (!saved.ok) {
        notify(saved.error ?? 'Backup file exceeds browser storage limits.', 'error');
        return;
      }
      setVault(imported);
      notify('Health archive restored from backup.');
    } catch {
      notify('Could not read JSON backup file.', 'error');
    }
  };

  return (
    <div className="flex min-h-screen bg-[#FAF8F4] text-[#1C241E]">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact mobile top bar */}
        <div className="no-print flex items-center justify-between border-b border-[#EAE7DE] bg-[#FDFCF9] px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#DFDCD1] bg-white px-3 py-1.5 text-xs font-semibold text-[#1C241E]"
          >
            <Menu className="h-4 w-4" />
            Menu
          </button>
          <span className="font-serif-editorial text-lg font-bold text-[#1C241E]">
            MediVault
          </span>
          <button
            type="button"
            onClick={() => setSearchModalOpen(true)}
            className="rounded-xl border border-[#DFDCD1] bg-white px-3 py-1.5 text-xs font-semibold text-[#1C241E]"
          >
            Search
          </button>
        </div>

        <main className="no-print mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-8 lg:px-10 lg:py-9">
          {activeSection === 'story' && (
            <HealthStoryView
              data={vault}
              onOpenSearch={() => setSearchModalOpen(true)}
              onQuickAdd={handleQuickAdd}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'folders' && (
            <MedicalReportsView
              reports={vault.reports}
              onSaveReport={handleSaveReport}
              onDeleteReport={handleDeleteReport}
              createModalRequested={requestedCreateKind === 'report'}
              onDismissCreateRequest={() => setRequestedCreateKind(null)}
            />
          )}

          {activeSection === 'cabinet' && (
            <PrescriptionsView
              prescriptions={vault.prescriptions}
              onSavePrescription={handleSavePrescription}
              onDeletePrescription={handleDeletePrescription}
              createModalRequested={requestedCreateKind === 'prescription'}
              onDismissCreateRequest={() => setRequestedCreateKind(null)}
            />
          )}

          {activeSection === 'allergy-passport' && (
            <AllergyPassportView
              allergies={vault.allergies}
              profile={vault.profile}
              onSaveAllergy={handleSaveAllergy}
              onDeleteAllergy={handleDeleteAllergy}
              onEditPersonalDetails={() => setActiveSection('personal')}
              onOpenEmergencyCard={() => setEmergencyModalOpen(true)}
              createModalRequested={requestedCreateKind === 'allergy'}
              onDismissCreateRequest={() => setRequestedCreateKind(null)}
            />
          )}

          {activeSection === 'visits' && (
            <AppointmentsView
              appointments={vault.appointments}
              onSaveAppointment={handleSaveAppointment}
              onDeleteAppointment={handleDeleteAppointment}
              createModalRequested={requestedCreateKind === 'visit'}
              onDismissCreateRequest={() => setRequestedCreateKind(null)}
            />
          )}

          {activeSection === 'personal' && (
            <PersonalDetailsView
              key={JSON.stringify(vault.profile)}
              profile={vault.profile}
              onSaveProfile={handleSaveProfile}
              onOpenEmergencyCard={() => setEmergencyModalOpen(true)}
              onExportJson={handleExportJson}
              onImportJson={handleImportJson}
              onRequestResetDemo={() => setConfirmResetOpen(true)}
              onRequestClearAll={() => setConfirmClearOpen(true)}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      {searchModalOpen && (
        <SearchModal
          open={searchModalOpen}
          data={vault}
          onClose={() => setSearchModalOpen(false)}
          onNavigate={setActiveSection}
        />
      )}

      <EmergencyCardModal
        open={emergencyModalOpen}
        data={vault}
        onClose={() => setEmergencyModalOpen(false)}
      />

      <ConfirmDialog
        open={confirmResetOpen}
        title="Restore Sample Archive"
        description="Replace your current entries with the built-in sample health archive? Export a JSON backup first if you want to keep your edits."
        confirmLabel="Restore sample"
        tone="primary"
        onConfirm={() => {
          setVault(resetToDemoData());
          setConfirmResetOpen(false);
          notify('Sample health archive restored.');
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear All Records"
        description="Delete all medical reports, prescriptions, allergies, and doctor visits from this browser? Your personal details will be preserved."
        confirmLabel="Clear records"
        tone="danger"
        onConfirm={() => {
          setVault((prev) => createEmptyVaultData(prev.profile));
          setConfirmClearOpen(false);
          notify('All archive records cleared.');
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="no-print fixed right-4 bottom-4 z-50 flex items-center gap-2.5 rounded-2xl border border-[#DFDCD1] bg-white px-4 py-3 text-sm font-medium text-[#1C241E] shadow-lg">
          {toast.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1E462F]" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-[#A2332F]" />
          )}
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-1 rounded p-0.5 text-[#7A837B] hover:text-[#1C241E]"
            aria-label="Dismiss"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
