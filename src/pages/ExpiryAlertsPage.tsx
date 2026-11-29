import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  CheckCircle2,
  Clock,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import {
  DateFormatPreference,
  ExpiryCategory,
  MedicineRecord,
  UserSettings,
} from '../types/medicine';
import {
  formatDisplayDate,
  formatRelativeDays,
  getDaysUntilExpiry,
  getExpiryCategory,
} from '../utils/dateUtils';
import { VerificationIndicator } from '../components/StatusIndicators';

interface ExpiryAlertsPageProps {
  medicines: MedicineRecord[];
  dismissedAlertIds: string[];
  settings: UserSettings;
  dateFormat: DateFormatPreference;
  onDismissAlert: (id: string) => void;
  onRestoreAlert: (id: string) => void;
  onUpdateSettings: (next: UserSettings) => void;
}

type AlertFilter = 'active' | 'expired' | 'expiring_7' | 'expiring_30' | 'expiring_90' | 'dismissed';

export function ExpiryAlertsPage({
  medicines,
  dismissedAlertIds,
  settings,
  dateFormat,
  onDismissAlert,
  onRestoreAlert,
  onUpdateSettings,
}: ExpiryAlertsPageProps) {
  const [filter, setFilter] = useState<AlertFilter>('active');
  const [browserFeedback, setBrowserFeedback] = useState<string>('');

  const alertItems = useMemo(() => {
    return medicines
      .map((med) => ({
        med,
        category: getExpiryCategory(med.expDate),
        days: getDaysUntilExpiry(med.expDate),
        isDismissed: dismissedAlertIds.includes(med.id),
      }))
      .filter((item) => {
        if (item.category === 'expired') return true;
        if (item.category === 'expiring_7') return settings.notifications.alertWithin7Days;
        if (item.category === 'expiring_30') return settings.notifications.alertWithin30Days;
        if (item.category === 'expiring_90') return settings.notifications.alertWithin90Days;
        return false;
      })
      .sort((a, b) => (a.days ?? 99999) - (b.days ?? 99999));
  }, [medicines, dismissedAlertIds, settings.notifications]);

  const counts = useMemo(() => {
    const active = alertItems.filter((i) => !i.isDismissed);
    return {
      active: active.length,
      expired: active.filter((i) => i.category === 'expired').length,
      expiring_7: active.filter((i) => i.category === 'expiring_7').length,
      expiring_30: active.filter((i) => i.category === 'expiring_30').length,
      expiring_90: active.filter((i) => i.category === 'expiring_90').length,
      dismissed: alertItems.filter((i) => i.isDismissed).length,
    };
  }, [alertItems]);

  const visibleItems = useMemo(() => {
    if (filter === 'dismissed') {
      return alertItems.filter((i) => i.isDismissed);
    }
    const active = alertItems.filter((i) => !i.isDismissed);
    if (filter === 'active') return active;
    return active.filter((i) => i.category === filter);
  }, [alertItems, filter]);

  const handleToggleBrowserNotifications = async () => {
    setBrowserFeedback('');
    if (settings.notifications.browserEnabled) {
      onUpdateSettings({
        ...settings,
        notifications: { ...settings.notifications, browserEnabled: false },
      });
      return;
    }

    if (typeof window === 'undefined' || !('Notification' in window)) {
      setBrowserFeedback('Browser notifications are not supported in this browser.');
      return;
    }

    if (Notification.permission === 'granted') {
      onUpdateSettings({
        ...settings,
        notifications: { ...settings.notifications, browserEnabled: true },
      });
      new Notification('MediCheck Alerts Enabled', {
        body: `Tracking ${counts.active} active medicine expiry alert(s).`,
      });
      setBrowserFeedback('Browser notifications enabled.');
      return;
    }

    if (Notification.permission === 'denied') {
      setBrowserFeedback(
        'Browser notification permission was denied in browser settings. In-app alerts remain active.'
      );
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      onUpdateSettings({
        ...settings,
        notifications: { ...settings.notifications, browserEnabled: true },
      });
      new Notification('MediCheck Alerts Enabled', {
        body: `Tracking ${counts.active} active medicine expiry alert(s).`,
      });
      setBrowserFeedback('Browser notifications enabled.');
    } else {
      setBrowserFeedback('Permission not granted. In-app expiry alerts remain active.');
    }
  };

  const handleSendTestAlert = () => {
    setBrowserFeedback('');
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      const soonest = alertItems.find((i) => !i.isDismissed);
      new Notification('MediCheck Expiry Reminder', {
        body: soonest
          ? `${soonest.med.medicineName}: ${formatRelativeDays(soonest.days)}.`
          : 'All tracked medicines are within safe expiry dates.',
      });
      setBrowserFeedback('Sent browser notification.');
    } else {
      setBrowserFeedback(
        `In-app alert active: ${counts.active} medicine(s) require attention.`
      );
    }
  };

  const getCategoryMeta = (cat: ExpiryCategory) => {
    if (cat === 'expired') {
      return {
        label: 'Already Expired',
        textClass: 'text-rose-700',
        icon: XCircle,
        guidance: 'Expired medicine is not safe to use. Consult a pharmacist for safe disposal.',
      };
    }
    if (cat === 'expiring_7') {
      return {
        label: 'Within 7 Days',
        textClass: 'text-rose-700',
        icon: AlertTriangle,
        guidance: 'Immediate attention: replace or safely discard upon expiry.',
      };
    }
    if (cat === 'expiring_30') {
      return {
        label: 'Within 30 Days',
        textClass: 'text-amber-700',
        icon: Clock,
        guidance: 'Expiring within a month. Plan replacement if needed.',
      };
    }
    return {
      label: 'Within 90 Days',
      textClass: 'text-amber-700',
      icon: Clock,
      guidance: 'Upcoming expiry window.',
    };
  };

  return (
    <div className="space-y-6">
      {/* Header & Notification Preferences */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#123047]">
            Expiry Alert Center
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Live date-calculated expiry alerts across 7-day, 30-day, 90-day, and expired windows.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({
                ...settings,
                notifications: {
                  ...settings.notifications,
                  inAppEnabled: !settings.notifications.inAppEnabled,
                },
              })
            }
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors ${
              settings.notifications.inAppEnabled
                ? 'border-[#0D9488] bg-[#ECFDF5] text-[#0F766E]'
                : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            {settings.notifications.inAppEnabled ? (
              <Bell className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <BellOff className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>In-App Alerts: {settings.notifications.inAppEnabled ? 'On' : 'Off'}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleBrowserNotifications}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors ${
              settings.notifications.browserEnabled
                ? 'border-[#0D9488] bg-[#ECFDF5] text-[#0F766E]'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Bell className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Browser Push: {settings.notifications.browserEnabled ? 'On' : 'Enable'}</span>
          </button>

          <button
            type="button"
            onClick={handleSendTestAlert}
            className="px-3.5 py-2 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold transition-colors"
          >
            Test Alert
          </button>
        </div>
      </div>

      {browserFeedback && (
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-[#123047]">
          {browserFeedback}
        </div>
      )}

      {/* Critical Expired Warning */}
      {counts.expired > 0 && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-rose-900">
              {counts.expired} Expired Medicine{counts.expired > 1 ? 's' : ''} Detected
            </p>
            <p className="text-xs text-rose-800 mt-0.5">
              Expired medicines are unsafe to consume and may lose potency or degrade. Do not use expired medicines; consult a licensed pharmacist for safe disposal.
            </p>
          </div>
        </div>
      )}

      {/* 4 Threshold Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setFilter('expired')}
          className={`text-left bg-white rounded-xl border p-4 transition-colors ${
            filter === 'expired' ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200/80 hover:border-slate-300'
          }`}
        >
          <span className="text-xs font-medium text-rose-700">Already Expired</span>
          <p className="mt-2 font-display text-2xl font-bold text-[#123047] tabular-nums">
            {counts.expired}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setFilter('expiring_7')}
          className={`text-left bg-white rounded-xl border p-4 transition-colors ${
            filter === 'expiring_7' ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200/80 hover:border-slate-300'
          }`}
        >
          <span className="text-xs font-medium text-rose-700">Within 7 Days</span>
          <p className="mt-2 font-display text-2xl font-bold text-[#123047] tabular-nums">
            {counts.expiring_7}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setFilter('expiring_30')}
          className={`text-left bg-white rounded-xl border p-4 transition-colors ${
            filter === 'expiring_30' ? 'border-amber-400 bg-amber-50/30' : 'border-slate-200/80 hover:border-slate-300'
          }`}
        >
          <span className="text-xs font-medium text-amber-700">Within 30 Days</span>
          <p className="mt-2 font-display text-2xl font-bold text-[#123047] tabular-nums">
            {counts.expiring_30}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setFilter('expiring_90')}
          className={`text-left bg-white rounded-xl border p-4 transition-colors ${
            filter === 'expiring_90' ? 'border-amber-400 bg-amber-50/30' : 'border-slate-200/80 hover:border-slate-300'
          }`}
        >
          <span className="text-xs font-medium text-amber-700">Within 90 Days</span>
          <p className="mt-2 font-display text-2xl font-bold text-[#123047] tabular-nums">
            {counts.expiring_90}
          </p>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {(
          [
            { id: 'active', label: `All Active (${counts.active})` },
            { id: 'expired', label: 'Expired' },
            { id: 'expiring_7', label: '≤ 7 Days' },
            { id: 'expiring_30', label: '≤ 30 Days' },
            { id: 'expiring_90', label: '≤ 90 Days' },
            { id: 'dismissed', label: `Dismissed (${counts.dismissed})` },
          ] as { id: AlertFilter; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              filter === tab.id
                ? 'bg-white text-[#123047] shadow-xs'
                : 'text-slate-600 hover:text-[#123047]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Alert List */}
      {!settings.notifications.inAppEnabled ? (
        <div className="bg-white rounded-xl border border-slate-200/80 p-10 text-center space-y-2">
          <BellOff className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#123047]">In-app alerts are paused</p>
          <p className="text-xs text-slate-500">
            Re-enable In-App Alerts above to monitor upcoming medicine expiry windows.
          </p>
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200/80 p-10 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#123047]">
            {filter === 'dismissed' ? 'No dismissed alerts' : 'No alerts in this category'}
          </p>
          <p className="text-xs text-slate-500">
            Tracked medicines outside alert thresholds remain monitored automatically.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200/80 divide-y divide-slate-100">
          {visibleItems.map(({ med, category, days, isDismissed }) => {
            const meta = getCategoryMeta(category);
            const Icon = meta.icon;
            return (
              <div
                key={med.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${meta.textClass}`}>
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{meta.label}</span>
                    </span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <VerificationIndicator status={med.verificationStatus} />
                  </div>

                  <h3 className="font-display text-base font-semibold text-[#123047]">
                    {med.medicineName}
                    {med.genericName !== 'Not detected' && (
                      <span className="font-sans font-normal text-sm text-slate-500 ml-2">
                        ({med.genericName})
                      </span>
                    )}
                  </h3>

                  <p className="text-xs text-slate-600">
                    Expires <span className="font-mono font-medium text-[#123047] tabular-nums">{formatDisplayDate(med.expDate, dateFormat)}</span>
                    {' · '}
                    <span className={`font-mono font-semibold tabular-nums ${meta.textClass}`}>
                      {formatRelativeDays(days)}
                    </span>
                    {' · '}
                    {meta.guidance}
                  </p>
                </div>

                <div className="shrink-0">
                  {isDismissed ? (
                    <button
                      type="button"
                      onClick={() => onRestoreAlert(med.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Restore Alert</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onDismissAlert(med.id)}
                      className="px-3.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:text-[#123047] hover:bg-slate-50 transition-colors"
                    >
                      Dismiss
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
