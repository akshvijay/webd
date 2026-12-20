export type RecordSection =
  | 'story'
  | 'folders'
  | 'cabinet'
  | 'allergy-passport'
  | 'visits'
  | 'personal';

export type MedicationForm =
  | 'Tablet'
  | 'Capsule'
  | 'Sachet'
  | 'Inhaler'
  | 'Syrup'
  | 'Injection'
  | 'Topical'
  | 'Drops';

export type PrescriptionStatus = 'active' | 'paused' | 'completed';

export interface Prescription {
  id: string;
  medicationName: string;
  dosage: string;
  form: MedicationForm;
  frequency: string;
  prescribedBy: string;
  specialty: string;
  startDate: string;
  endDate?: string;
  refillsRemaining: number;
  pharmacy: string;
  status: PrescriptionStatus;
  instructions: string;
  updatedAt: string;
}

export type ReportCategory =
  | 'Lab Result'
  | 'Imaging'
  | 'Clinical Note'
  | 'Discharge Summary'
  | 'Vaccination'
  | 'Pathology';

export type ReportStatus = 'normal' | 'attention' | 'reviewed';

export interface LabMetric {
  label: string;
  value: string;
  unit?: string;
  flag?: 'normal' | 'high' | 'low';
}

export interface ReportAttachment {
  name: string;
  type: string;
  size: number;
  dataUrl: string;
}

export interface MedicalReport {
  id: string;
  title: string;
  category: ReportCategory;
  date: string;
  provider: string;
  facility: string;
  status: ReportStatus;
  summary: string;
  keyFindings: LabMetric[];
  attachment?: ReportAttachment;
  updatedAt: string;
}

export type AllergyCategory =
  | 'Medication'
  | 'Food'
  | 'Environmental'
  | 'Insect'
  | 'Other';

export type AllergySeverity = 'Mild' | 'Moderate' | 'Severe' | 'Anaphylactic';

export interface Allergy {
  id: string;
  allergen: string;
  category: AllergyCategory;
  severity: AllergySeverity;
  reaction: string;
  diagnosedDate: string;
  verifiedBy: string;
  emergencyAction: string;
  active: boolean;
  updatedAt: string;
}

export type VisitType = 'In-Person' | 'Telehealth';
export type AppointmentStatus = 'upcoming' | 'completed' | 'cancelled';

export interface Appointment {
  id: string;
  title: string;
  doctorName: string;
  specialty: string;
  facility: string;
  visitType: VisitType;
  date: string;
  time: string;
  status: AppointmentStatus;
  reason: string;
  notes: string;
  followUpAction?: string;
  updatedAt: string;
}

export interface PatientProfile {
  fullName: string;
  dateOfBirth: string;
  bloodType: string;
  height: string;
  weight: string;
  primaryPhysician: string;
  insuranceProvider: string;
  policyNumber: string;
  emergencyContactName: string;
  emergencyContactRelation: string;
  emergencyContactPhone: string;
}

export interface MedicalVaultData {
  version: number;
  profile: PatientProfile;
  prescriptions: Prescription[];
  reports: MedicalReport[];
  allergies: Allergy[];
  appointments: Appointment[];
}
