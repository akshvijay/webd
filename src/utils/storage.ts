import { SEED_VAULT_DATA } from '../data/seedData';
import type { MedicalVaultData } from '../types/medical';

const STORAGE_KEY = 'medivault_personal_archive_v1';

export function loadVaultData(): MedicalVaultData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(SEED_VAULT_DATA);
    const parsed = JSON.parse(raw) as Partial<MedicalVaultData>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.profile ||
      !Array.isArray(parsed.prescriptions) ||
      !Array.isArray(parsed.reports) ||
      !Array.isArray(parsed.allergies) ||
      !Array.isArray(parsed.appointments)
    ) {
      return structuredClone(SEED_VAULT_DATA);
    }
    return {
      version: parsed.version ?? 1,
      profile: parsed.profile,
      prescriptions: parsed.prescriptions,
      reports: parsed.reports,
      allergies: parsed.allergies,
      appointments: parsed.appointments,
    };
  } catch {
    return structuredClone(SEED_VAULT_DATA);
  }
}

export function saveVaultData(data: MedicalVaultData): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to save to browser storage (quota exceeded).';
    return { ok: false, error: message };
  }
}

export function resetToDemoData(): MedicalVaultData {
  const demo = structuredClone(SEED_VAULT_DATA);
  saveVaultData(demo);
  return demo;
}

export function createEmptyVaultData(currentProfile?: MedicalVaultData['profile']): MedicalVaultData {
  const empty: MedicalVaultData = {
    version: 1,
    profile: currentProfile ?? {
      fullName: 'My Health Profile',
      dateOfBirth: '1990-01-01',
      bloodType: 'Unknown',
      height: '',
      weight: '',
      primaryPhysician: '',
      insuranceProvider: '',
      policyNumber: '',
      emergencyContactName: '',
      emergencyContactRelation: '',
      emergencyContactPhone: '',
    },
    prescriptions: [],
    reports: [],
    allergies: [],
    appointments: [],
  };
  saveVaultData(empty);
  return empty;
}
