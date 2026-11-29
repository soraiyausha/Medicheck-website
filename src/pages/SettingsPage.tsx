import { useState } from 'react';
import { Check, Download, RotateCcw, Shield, Trash2 } from 'lucide-react';
import { DateFormatPreference, MedicineRecord, UserSettings } from '../types/medicine';

interface SettingsPageProps {
  settings: UserSettings;
  medicines: MedicineRecord[];
  onUpdateSettings: (next: UserSettings) => void;
  onClearAllData: () => void;
  onRestoreDemoData: () => void;
}

export function SettingsPage({
  settings,
  medicines,
  onUpdateSettings,
  onClearAllData,
  onRestoreDemoData,
}: SettingsPageProps) {
  const [name, setName] = useState(settings.profile.name);
  const [email, setEmail] = useState(settings.profile.email);
  const [role, setRole] = useState(settings.profile.role);
  const [profileSaved, setProfileSaved] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      ...settings,
      profile: {
        name: name.trim() || 'MediCheck User',
        email: email.trim(),
        role: role.trim() || 'Member',
      },
    });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2500);
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      medicines,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `medicheck-inventory-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage('Medicine inventory exported as JSON.');
  };

  const handleRequestBrowserPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setStatusMessage('Browser notifications are not supported in this browser.');
      return;
    }
    const result = await Notification.requestPermission();
    onUpdateSettings({
      ...settings,
      notifications: {
        ...settings.notifications,
        browserEnabled: result === 'granted',
      },
    });
    setStatusMessage(
      result === 'granted'
        ? 'Browser notifications enabled.'
        : 'Notification permission was not granted.'
    );
  };

  return (
    <div className="max-w-4xl space-y-6">
      {statusMessage && (
        <div className="p-3.5 rounded-xl bg-[#ECFDF5] border border-[#0D9488]/25 text-xs font-medium text-[#0F766E]">
          {statusMessage}
        </div>
      )}

      {/* User Profile */}
      <section className="bg-white rounded-xl border border-slate-200/80 p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-[#123047]">User Profile</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Personalize your MediCheck workspace profile details.
          </p>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Role / Context</label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/15"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold transition-colors"
            >
              Save Profile
            </button>
            {profileSaved && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E]">
                <Check className="w-4 h-4" aria-hidden="true" />
                Saved
              </span>
            )}
          </div>
        </form>
      </section>

      {/* Notification Preferences */}
      <section className="bg-white rounded-xl border border-slate-200/80 p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-[#123047]">
            Notification Preferences
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Choose how and when expiry alerts appear across your workspace.
          </p>
        </div>

        <div className="space-y-3 divide-y divide-slate-100">
          <label className="flex items-center justify-between gap-4 pt-1 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-[#123047]">In-App Expiry Alerts</p>
              <p className="text-xs text-slate-500">
                Display expiry alerts in the header bell menu and Expiry Alerts page.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.notifications.inAppEnabled}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  notifications: { ...settings.notifications, inAppEnabled: e.target.checked },
                })
              }
              className="w-4 h-4 accent-[#0D9488] rounded"
            />
          </label>

          <div className="flex items-center justify-between gap-4 pt-3">
            <div>
              <p className="text-sm font-medium text-[#123047]">Browser Push Notifications</p>
              <p className="text-xs text-slate-500">
                Receive desktop/mobile browser alerts when supported and permitted.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRequestBrowserPermission}
              className="px-3.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-[#123047] hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              {settings.notifications.browserEnabled ? 'Enabled' : 'Enable Permission'}
            </button>
          </div>

          <div className="pt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(
              [
                { key: 'alertWithin7Days', label: 'Alert within 7 days' },
                { key: 'alertWithin30Days', label: 'Alert within 30 days' },
                { key: 'alertWithin90Days', label: 'Alert within 90 days' },
              ] as const
            ).map((item) => (
              <label
                key={item.key}
                className="flex items-center gap-2.5 p-3 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50"
              >
                <input
                  type="checkbox"
                  checked={settings.notifications[item.key]}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      notifications: {
                        ...settings.notifications,
                        [item.key]: e.target.checked,
                      },
                    })
                  }
                  className="w-4 h-4 accent-[#0D9488] rounded"
                />
                <span className="text-xs font-medium text-[#123047]">{item.label}</span>
              </label>
            ))}
          </div>
        </div>
      </section>

      {/* Date Format Preferences */}
      <section className="bg-white rounded-xl border border-slate-200/80 p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-[#123047]">
            Date Format Preferences
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Controls how expiry dates and scan timestamps are displayed throughout MediCheck.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(
            [
              { value: 'DD MMM YYYY', example: '15 Dec 2026' },
              { value: 'YYYY-MM-DD', example: '2026-12-15' },
              { value: 'MM/DD/YYYY', example: '12/15/2026' },
            ] as { value: DateFormatPreference; example: string }[]
          ).map((opt) => (
            <label
              key={opt.value}
              className={`flex items-center justify-between p-3.5 rounded-lg border cursor-pointer transition-colors ${
                settings.dateFormat === opt.value
                  ? 'border-[#0D9488] bg-[#ECFDF5]/60'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div>
                <p className="text-xs font-semibold text-[#123047]">{opt.value}</p>
                <p className="text-xs font-mono text-slate-500 mt-0.5">{opt.example}</p>
              </div>
              <input
                type="radio"
                name="dateFormat"
                checked={settings.dateFormat === opt.value}
                onChange={() => onUpdateSettings({ ...settings, dateFormat: opt.value })}
                className="w-4 h-4 accent-[#0D9488]"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Privacy & Data Management */}
      <section className="bg-white rounded-xl border border-slate-200/80 p-6 space-y-5">
        <div className="flex items-start gap-2.5">
          <Shield className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h2 className="font-display text-base font-semibold text-[#123047]">
              Privacy &amp; Data Management
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Medicine records and scan history are stored locally in your browser.
            </p>
          </div>
        </div>

        <label className="flex items-center justify-between gap-4 p-3.5 rounded-lg border border-slate-200 cursor-pointer">
          <div>
            <p className="text-sm font-medium text-[#123047]">Save Scan Thumbnails Locally</p>
            <p className="text-xs text-slate-500">
              Store compressed package image previews inside Scan History for quick inspection.
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.privacy.saveScanThumbnails}
            onChange={(e) =>
              onUpdateSettings({
                ...settings,
                privacy: { ...settings.privacy, saveScanThumbnails: e.target.checked },
              })
            }
            className="w-4 h-4 accent-[#0D9488] rounded"
          />
        </label>

        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-medium text-[#123047] hover:bg-slate-50 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-[#0D9488]" aria-hidden="true" />
              <span>Export Inventory JSON</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onRestoreDemoData();
                setConfirmClear(false);
                setStatusMessage('Sample medicine records and scan history restored.');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-medium text-[#123047] hover:bg-slate-50 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              <span>Restore Sample Data</span>
            </button>
          </div>

          {confirmClear ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-rose-700 font-medium">Delete all records?</span>
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setConfirmClear(false);
                  setStatusMessage('All stored medicine records and scan history have been deleted.');
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors"
              >
                Confirm Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-600 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 text-xs font-medium text-rose-700 hover:bg-rose-50 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Delete Stored Medicine Records</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
