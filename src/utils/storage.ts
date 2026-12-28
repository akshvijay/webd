import { SEED_VAULT_DATA } from '../data/seedData';
import type { MedicalVaultData } from '../types/medical';
import { api } from './api';

/** Loads the user's records from the database. A new account starts with the sample archive. */
export async function loadVaultData(): Promise<MedicalVaultData> {
  const { vault } = await api<{ vault: MedicalVaultData | null }>('vault');
  return vault ?? resetToDemoData();
}

export async function saveVaultData(
  data: MedicalVaultData
): Promise<{ ok: boolean; error?: string }> {
  try {
    await api('vault', 'PUT', data);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}

export function resetToDemoData(): MedicalVaultData {
  return structuredClone(SEED_VAULT_DATA);
}

export function createEmptyVaultData(currentProfile?: MedicalVaultData['profile']): MedicalVaultData {
  return {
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
}
