import {
  DEFAULT_SETTINGS,
  INITIAL_MEDICINES,
  INITIAL_SCAN_HISTORY,
} from '../data/sampleData';
import { MedicineRecord, ScanHistoryItem, UserSettings } from '../types/medicine';

const KEYS = {
  MEDICINES: 'medicheck_medicines_v1',
  HISTORY: 'medicheck_scan_history_v1',
  DISMISSED_ALERTS: 'medicheck_dismissed_alerts_v1',
  SETTINGS: 'medicheck_settings_v1',
};

export function loadMedicines(): MedicineRecord[] {
  try {
    const raw = localStorage.getItem(KEYS.MEDICINES);
    if (!raw) return INITIAL_MEDICINES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_MEDICINES;
  } catch {
    return INITIAL_MEDICINES;
  }
}

export function saveMedicines(records: MedicineRecord[]): void {
  try {
    localStorage.setItem(KEYS.MEDICINES, JSON.stringify(records));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function loadScanHistory(): ScanHistoryItem[] {
  try {
    const raw = localStorage.getItem(KEYS.HISTORY);
    if (!raw) return INITIAL_SCAN_HISTORY;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_SCAN_HISTORY;
  } catch {
    return INITIAL_SCAN_HISTORY;
  }
}

export function saveScanHistory(items: ScanHistoryItem[]): void {
  try {
    localStorage.setItem(KEYS.HISTORY, JSON.stringify(items));
  } catch {
    // If localStorage quota is exceeded by large thumbnails, drop oldest thumbnail
    try {
      const trimmed = items.map((item, idx) =>
        idx > 5 ? { ...item, imageThumbnail: undefined } : item
      );
      localStorage.setItem(KEYS.HISTORY, JSON.stringify(trimmed));
    } catch {
      // Ignore
    }
  }
}

export function loadDismissedAlerts(): string[] {
  try {
    const raw = localStorage.getItem(KEYS.DISMISSED_ALERTS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDismissedAlerts(ids: string[]): void {
  try {
    localStorage.setItem(KEYS.DISMISSED_ALERTS, JSON.stringify(ids));
  } catch {
    // Ignore
  }
}

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    const profile = { ...DEFAULT_SETTINGS.profile, ...(parsed?.profile || {}) };
    if (profile.name === 'Dr. Soraiya Rahman') {
      profile.name = DEFAULT_SETTINGS.profile.name;
    }
    if (profile.email === 'soraiya.rahman@medicheck.health') {
      profile.email = DEFAULT_SETTINGS.profile.email;
    }
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      profile,
      notifications: { ...DEFAULT_SETTINGS.notifications, ...(parsed?.notifications || {}) },
      privacy: { ...DEFAULT_SETTINGS.privacy, ...(parsed?.privacy || {}) },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export function clearAllStoredMedicineData(): void {
  localStorage.setItem(KEYS.MEDICINES, JSON.stringify([]));
  localStorage.setItem(KEYS.HISTORY, JSON.stringify([]));
  localStorage.setItem(KEYS.DISMISSED_ALERTS, JSON.stringify([]));
}

export function restoreSampleMedicineData(): {
  medicines: MedicineRecord[];
  history: ScanHistoryItem[];
  dismissed: string[];
} {
  localStorage.setItem(KEYS.MEDICINES, JSON.stringify(INITIAL_MEDICINES));
  localStorage.setItem(KEYS.HISTORY, JSON.stringify(INITIAL_SCAN_HISTORY));
  localStorage.setItem(KEYS.DISMISSED_ALERTS, JSON.stringify([]));
  return {
    medicines: INITIAL_MEDICINES,
    history: INITIAL_SCAN_HISTORY,
    dismissed: [],
  };
}
