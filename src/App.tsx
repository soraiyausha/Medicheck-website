import { useEffect, useMemo, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { ScanDetailModal } from './components/ScanDetailModal';
import { DashboardPage } from './pages/DashboardPage';
import { ScanMedicinePage } from './pages/ScanMedicinePage';
import { MyMedicinesPage } from './pages/MyMedicinesPage';
import { ExpiryAlertsPage } from './pages/ExpiryAlertsPage';
import { MedicineInfoPage } from './pages/MedicineInfoPage';
import { ScanHistoryPage } from './pages/ScanHistoryPage';
import { SettingsPage } from './pages/SettingsPage';
import {
  MedicineRecord,
  NavSection,
  ScanHistoryItem,
  UserSettings,
} from './types/medicine';
import { getDaysUntilExpiry, getExpiryCategory } from './utils/dateUtils';
import {
  clearAllStoredMedicineData,
  loadDismissedAlerts,
  loadMedicines,
  loadScanHistory,
  loadSettings,
  restoreSampleMedicineData,
  saveDismissedAlerts,
  saveMedicines,
  saveScanHistory,
  saveSettings,
} from './utils/storage';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');

  const [medicines, setMedicines] = useState<MedicineRecord[]>(() => loadMedicines());
  const [scanHistory, setScanHistory] = useState<ScanHistoryItem[]>(() => loadScanHistory());
  const [dismissedAlerts, setDismissedAlerts] = useState<string[]>(() => loadDismissedAlerts());
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());

  const [selectedScan, setSelectedScan] = useState<ScanHistoryItem | null>(null);

  useEffect(() => {
    saveMedicines(medicines);
  }, [medicines]);

  useEffect(() => {
    saveScanHistory(scanHistory);
  }, [scanHistory]);

  useEffect(() => {
    saveDismissedAlerts(dismissedAlerts);
  }, [dismissedAlerts]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const activeAlertMedicines = useMemo(() => {
    if (!settings.notifications.inAppEnabled) return [];
    return medicines
      .filter((med) => {
        if (dismissedAlerts.includes(med.id)) return false;
        const cat = getExpiryCategory(med.expDate);
        if (cat === 'expired') return true;
        if (cat === 'expiring_7') return settings.notifications.alertWithin7Days;
        if (cat === 'expiring_30') return settings.notifications.alertWithin30Days;
        if (cat === 'expiring_90') return settings.notifications.alertWithin90Days;
        return false;
      })
      .sort((a, b) => {
        const da = getDaysUntilExpiry(a.expDate) ?? 99999;
        const db = getDaysUntilExpiry(b.expDate) ?? 99999;
        return da - db;
      });
  }, [medicines, dismissedAlerts, settings.notifications]);

  const handleAddOrUpdateMedicine = (record: MedicineRecord) => {
    setMedicines((prev) => {
      const exists = prev.some((m) => m.id === record.id);
      if (exists) {
        return prev.map((m) => (m.id === record.id ? record : m));
      }
      return [record, ...prev];
    });
  };

  const handleSaveScannedMedicine = (record: MedicineRecord, scanItem: ScanHistoryItem) => {
    setMedicines((prev) => [record, ...prev]);
    setScanHistory((prev) => {
      const exists = prev.some((s) => s.id === scanItem.id);
      if (exists) {
        return prev.map((s) => (s.id === scanItem.id ? scanItem : s));
      }
      return [scanItem, ...prev];
    });
  };

  const handleLogScan = (scanItem: ScanHistoryItem) => {
    setScanHistory((prev) => [scanItem, ...prev]);
  };

  const handleDeleteMedicine = (id: string) => {
    setMedicines((prev) => prev.filter((m) => m.id !== id));
    setDismissedAlerts((prev) => prev.filter((d) => d !== id));
  };

  const handleDismissAlert = (id: string) => {
    setDismissedAlerts((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const handleRestoreAlert = (id: string) => {
    setDismissedAlerts((prev) => prev.filter((d) => d !== id));
  };

  const handleClearAllData = () => {
    clearAllStoredMedicineData();
    setMedicines([]);
    setScanHistory([]);
    setDismissedAlerts([]);
  };

  const handleRestoreSampleData = () => {
    const restored = restoreSampleMedicineData();
    setMedicines(restored.medicines);
    setScanHistory(restored.history);
    setDismissedAlerts(restored.dismissed);
  };

  const handleGlobalSearchSubmit = () => {
    if (!globalSearchQuery.trim()) return;
    if (activeSection !== 'medicines' && activeSection !== 'info') {
      setActiveSection('medicines');
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#123047]">
      <Sidebar
        activeSection={activeSection}
        onNavigate={setActiveSection}
        activeAlertsCount={activeAlertMedicines.length}
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeSection={activeSection}
          searchQuery={globalSearchQuery}
          onSearchChange={setGlobalSearchQuery}
          onSearchSubmit={handleGlobalSearchSubmit}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          onNavigate={setActiveSection}
          alertMedicines={activeAlertMedicines}
          settings={settings}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeSection === 'dashboard' && (
            <DashboardPage
              medicines={medicines}
              scanHistory={scanHistory}
              dateFormat={settings.dateFormat}
              onNavigate={setActiveSection}
              onOpenScanDetail={setSelectedScan}
            />
          )}

          {activeSection === 'scan' && (
            <ScanMedicinePage
              onSaveMedicine={handleSaveScannedMedicine}
              onLogScan={handleLogScan}
              onNavigate={setActiveSection}
              saveThumbnails={settings.privacy.saveScanThumbnails}
            />
          )}

          {activeSection === 'medicines' && (
            <MyMedicinesPage
              medicines={medicines}
              dateFormat={settings.dateFormat}
              globalSearchQuery={globalSearchQuery}
              onAddOrUpdate={handleAddOrUpdateMedicine}
              onDelete={handleDeleteMedicine}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'alerts' && (
            <ExpiryAlertsPage
              medicines={medicines}
              dismissedAlertIds={dismissedAlerts}
              settings={settings}
              dateFormat={settings.dateFormat}
              onDismissAlert={handleDismissAlert}
              onRestoreAlert={handleRestoreAlert}
              onUpdateSettings={setSettings}
            />
          )}

          {activeSection === 'info' && (
            <MedicineInfoPage initialQuery={globalSearchQuery} />
          )}

          {activeSection === 'history' && (
            <ScanHistoryPage
              scanHistory={scanHistory}
              dateFormat={settings.dateFormat}
              onOpenDetail={setSelectedScan}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsPage
              settings={settings}
              medicines={medicines}
              onUpdateSettings={setSettings}
              onClearAllData={handleClearAllData}
              onRestoreDemoData={handleRestoreSampleData}
            />
          )}
        </main>
      </div>

      {selectedScan && (
        <ScanDetailModal
          scan={selectedScan}
          dateFormat={settings.dateFormat}
          onClose={() => setSelectedScan(null)}
        />
      )}
    </div>
  );
}
