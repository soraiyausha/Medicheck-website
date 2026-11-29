import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  CheckCircle2,
  Clock,
  Pill,
  ScanLine,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  DateFormatPreference,
  MedicineRecord,
  NavSection,
  ScanHistoryItem,
} from '../types/medicine';
import {
  formatDisplayDate,
  formatRelativeDays,
  formatTimestamp,
  getDaysUntilExpiry,
  getExpiryCategory,
  isExpiringSoonCategory,
} from '../utils/dateUtils';
import { ExpiryIndicator, VerificationIndicator } from '../components/StatusIndicators';
import { SafeImage } from '../components/SafeImage';

interface DashboardPageProps {
  medicines: MedicineRecord[];
  scanHistory: ScanHistoryItem[];
  dateFormat: DateFormatPreference;
  onNavigate: (section: NavSection) => void;
  onOpenScanDetail: (scan: ScanHistoryItem) => void;
}

export function DashboardPage({
  medicines,
  scanHistory,
  dateFormat,
  onNavigate,
  onOpenScanDetail,
}: DashboardPageProps) {
  const totalCount = medicines.length;
  const expiredMeds = medicines.filter((m) => getExpiryCategory(m.expDate) === 'expired');
  const expiringSoonMeds = medicines.filter((m) =>
    isExpiringSoonCategory(getExpiryCategory(m.expDate))
  );
  const validMeds = medicines.filter((m) => getExpiryCategory(m.expDate) === 'valid');
  const unverifiedCount = medicines.filter((m) => m.verificationStatus === 'unverified').length;
  const matchedCount = medicines.filter((m) => m.verificationStatus === 'matched').length;

  const upcomingExpiries = [...medicines]
    .filter((m) => {
      const cat = getExpiryCategory(m.expDate);
      return cat === 'expired' || isExpiringSoonCategory(cat);
    })
    .sort((a, b) => {
      const da = getDaysUntilExpiry(a.expDate) ?? 99999;
      const db = getDaysUntilExpiry(b.expDate) ?? 99999;
      return da - db;
    });

  const recentlyAdded = [...medicines]
    .sort((a, b) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime())
    .slice(0, 5);

  const recentScans = [...scanHistory]
    .sort((a, b) => new Date(b.scannedAt).getTime() - new Date(a.scannedAt).getTime())
    .slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <section className="bg-white rounded-xl border border-slate-200/80 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#123047] tracking-tight">
            Medicine Safety &amp; Expiry Overview
          </h2>
          <p className="text-sm text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>Track packaging details, reference verification status, and expiry timelines.</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {matchedCount} verified · {unverifiedCount} unverified
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('scan')}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2"
        >
          <ScanLine className="w-4.5 h-4.5" aria-hidden="true" />
          <span>Scan New Medicine</span>
        </button>
      </section>

      {/* 4 Summary KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200/80 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Medicines Added</span>
            <Pill className="w-4.5 h-4.5 text-[#0D9488]" aria-hidden="true" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-[#123047] tabular-nums">
            {totalCount}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {matchedCount} matched · {unverifiedCount} unverified
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Valid Expiry Dates</span>
            <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-[#123047] tabular-nums">
            {validMeds.length}
          </p>
          <p className="mt-1.5 text-xs text-emerald-700">More than 90 days remaining</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Expiring Soon</span>
            <Clock className="w-4.5 h-4.5 text-amber-600" aria-hidden="true" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-[#123047] tabular-nums">
            {expiringSoonMeds.length}
          </p>
          <p className="mt-1.5 text-xs text-amber-700">Within the next 90 days</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Expired Medicines</span>
            <XCircle className="w-4.5 h-4.5 text-rose-600" aria-hidden="true" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-[#123047] tabular-nums">
            {expiredMeds.length}
          </p>
          <p className="mt-1.5 text-xs text-rose-700">
            {expiredMeds.length > 0 ? 'Do not use · Safe disposal advised' : 'No expired items'}
          </p>
        </div>
      </section>

      {/* Main 2-column grid: Upcoming Expiry List + Recently Added Medicines */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Upcoming Expiry List */}
        <div className="bg-white rounded-xl border border-slate-200/80 flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BellRing className="w-4 h-4 text-[#0D9488]" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-[#123047]">
                Upcoming Expiry &amp; Alert Queue
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('alerts')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0D9488] hover:text-[#0F766E] transition-colors whitespace-nowrap"
            >
              <span>View all alerts</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {upcomingExpiries.length === 0 ? (
            <div className="p-8 text-center flex-1 flex flex-col items-center justify-center">
              <ShieldCheck className="w-8 h-8 text-emerald-600 mb-2" aria-hidden="true" />
              <p className="text-sm font-medium text-[#123047]">No upcoming expiries within 90 days</p>
              <p className="mt-1 text-xs text-slate-500">
                All tracked medicines currently have valid expiry windows.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 flex-1">
              {upcomingExpiries.slice(0, 5).map((med) => {
                const days = getDaysUntilExpiry(med.expDate);
                const isCritical = days !== null && days <= 7;
                return (
                  <li
                    key={med.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-[#123047] truncate">
                          {med.medicineName}
                        </p>
                        <span className="text-xs text-slate-400" aria-hidden="true">·</span>
                        <VerificationIndicator status={med.verificationStatus} />
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500 truncate">
                        {med.genericName !== 'Not detected' ? med.genericName : 'Generic unknown'}
                        {' · '}
                        Expires {formatDisplayDate(med.expDate, dateFormat)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-mono font-semibold tabular-nums ${
                          isCritical ? 'text-rose-700' : 'text-amber-700'
                        }`}
                      >
                        {isCritical && <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />}
                        {formatRelativeDays(days)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Recently Added Medicines */}
        <div className="bg-white rounded-xl border border-slate-200/80 flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Pill className="w-4 h-4 text-[#0D9488]" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-[#123047]">
                Recently Added Medicines
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('medicines')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0D9488] hover:text-[#0F766E] transition-colors whitespace-nowrap"
            >
              <span>Manage inventory</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {recentlyAdded.length === 0 ? (
            <div className="p-8 text-center flex-1 flex flex-col items-center justify-center">
              <Pill className="w-8 h-8 text-slate-300 mb-2" aria-hidden="true" />
              <p className="text-sm font-medium text-[#123047]">No medicines saved yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Scan a medicine package or add one manually to begin tracking.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 flex-1">
              {recentlyAdded.map((med) => (
                <li
                  key={med.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#123047] truncate">
                      {med.medicineName}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 truncate">
                      {med.manufacturer !== 'Not detected' ? med.manufacturer : 'Manufacturer not detected'}
                      {' · '}
                      Exp: <span className="font-mono tabular-nums">{formatDisplayDate(med.expDate, dateFormat)}</span>
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <ExpiryIndicator expDate={med.expDate} compact />
                    <VerificationIndicator status={med.verificationStatus} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Recent Scan Activity */}
      <section className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-[#123047]">
            Recent Scan Activity
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#0D9488] hover:text-[#0F766E] transition-colors whitespace-nowrap"
          >
            <span>All scan history</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {recentScans.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No scans recorded yet. Click <span className="font-medium text-[#123047]">Scan New Medicine</span> to start.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/60">
                  <th className="py-2.5 px-5">Package</th>
                  <th className="py-2.5 px-4">Scan Date</th>
                  <th className="py-2.5 px-4">Extracted Expiry</th>
                  <th className="py-2.5 px-4">Verification</th>
                  <th className="py-2.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recentScans.map((scan) => (
                  <tr key={scan.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 shrink-0 bg-slate-50">
                          <SafeImage
                            src={scan.imageThumbnail}
                            alt={scan.extracted.medicineName || 'Scanned medicine'}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-[#123047] truncate">
                            {scan.extracted.medicineName || 'Not detected'}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {scan.extracted.strength !== 'Not detected' ? scan.extracted.strength : 'Strength not detected'}
                            {' · '}
                            {scan.analysisMode === 'live-ai' ? 'AI OCR' : 'Demo Mode'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-slate-600 tabular-nums whitespace-nowrap">
                      {formatTimestamp(scan.scannedAt, dateFormat)}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-[#123047] tabular-nums whitespace-nowrap">
                      {formatDisplayDate(scan.extracted.expDate, dateFormat)}
                    </td>
                    <td className="py-3 px-4">
                      <VerificationIndicator status={scan.verification.status} />
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenScanDetail(scan)}
                        className="text-xs font-medium text-[#0D9488] hover:text-[#0F766E] transition-colors whitespace-nowrap"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
