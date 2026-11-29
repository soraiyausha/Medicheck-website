export type NavSection =
  | 'dashboard'
  | 'scan'
  | 'medicines'
  | 'alerts'
  | 'info'
  | 'history'
  | 'settings';

export type VerificationStatus = 'matched' | 'partial' | 'unverified';

export type ExpiryCategory =
  | 'expired'
  | 'expiring_7'
  | 'expiring_30'
  | 'expiring_90'
  | 'valid'
  | 'unknown';

export type DateFormatPreference = 'DD MMM YYYY' | 'YYYY-MM-DD' | 'MM/DD/YYYY';

export interface FieldComparison {
  field: string;
  extracted: string;
  reference: string;
  status: 'matched' | 'mismatch' | 'missing';
}

export interface VerificationResult {
  status: VerificationStatus;
  matchedReferenceId: string | null;
  referenceSource: string | null;
  referenceCode: string | null;
  referenceManufacturer: string | null;
  referenceDescription: string | null;
  summary: string;
  comparisons: FieldComparison[];
}

export interface MedicineRecord {
  id: string;
  medicineName: string;
  brandName: string;
  genericName: string;
  strength: string;
  manufacturer: string;
  batchNumber: string;
  mfgDate: string;
  expDate: string;
  verificationStatus: VerificationStatus;
  verificationSource?: string;
  notes?: string;
  imageThumbnail?: string;
  addedAt: string;
  updatedAt: string;
}

export interface ExtractedOcrFields {
  isClear: boolean;
  clarityReason: string | null;
  medicineName: string;
  brandName: string;
  genericName: string;
  strength: string;
  manufacturer: string;
  batchNumber: string;
  mfgDate: string;
  expDate: string;
  rawMfgText?: string | null;
  rawExpText?: string | null;
  confidenceNote: string;
}

export interface ScanHistoryItem {
  id: string;
  scannedAt: string;
  analysisMode: 'live-ai' | 'demo-mode';
  imageThumbnail?: string;
  extracted: ExtractedOcrFields;
  verification: VerificationResult;
  savedMedicineId?: string;
}

export interface ReferenceMedicine {
  id: string;
  medicineName: string;
  brandName: string;
  genericName: string;
  strength: string;
  dosageForm: string;
  manufacturer: string;
  category: string;
  description: string;
  storageGuidance: string;
  referenceSource: string;
  referenceCode: string;
}

export interface UserSettings {
  profile: {
    name: string;
    email: string;
    role: string;
  };
  notifications: {
    inAppEnabled: boolean;
    browserEnabled: boolean;
    alertWithin90Days: boolean;
    alertWithin30Days: boolean;
    alertWithin7Days: boolean;
  };
  dateFormat: DateFormatPreference;
  privacy: {
    saveScanThumbnails: boolean;
  };
}
