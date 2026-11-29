import { Eye, History, ScanLine } from 'lucide-react';
import { DateFormatPreference, NavSection, ScanHistoryItem } from '../types/medicine';
import { formatDisplayDate, formatTimestamp } from '../utils/dateUtils';
import { VerificationIndicator } from '../components/StatusIndicators';
import { SafeImage } from '../components/SafeImage';

interface ScanHistoryPageProps {
  scanHistory: ScanHistoryItem[];
  dateFormat: DateFormatPreference;
  onOpenDetail: (scan: ScanHistoryItem) => void;
  onNavigate: (section: NavSection) => void;
}

export function ScanHistoryPage({
  scanHistory,
  dateFormat,
  onOpenDetail,
  onNavigate,
}: ScanHistoryPageProps) {
  const sorted = [...scanHistory].sort(
    (a, b) => new Date(b.scannedAt).getTime() - new Date(a.scannedAt).getTime()
  );

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200/80 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#123047]">Scan History</h2>
          <p className="text-sm text-slate-600 mt-0.5 tabular-nums">
            {sorted.length} recorded packaging scan{sorted.length === 1 ? '' : 's'}. Click any entry to inspect extracted OCR fields.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('scan')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <ScanLine className="w-4 h-4" aria-hidden="true" />
          <span>New Scan</span>
        </button>
      </div>

      {sorted.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200/80 p-12 text-center space-y-2">
          <History className="w-9 h-9 text-slate-300 mx-auto" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#123047]">No scan history available</p>
          <p className="text-xs text-slate-500">
            Completed medicine package scans will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/70">
                  <th className="py-3 px-5">Medicine Package</th>
                  <th className="py-3 px-4">Scan Date</th>
                  <th className="py-3 px-4">Extracted Expiry</th>
                  <th className="py-3 px-4">Verification</th>
                  <th className="py-3 px-5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {sorted.map((scan) => (
                  <tr
                    key={scan.id}
                    onClick={() => onOpenDetail(scan)}
                    className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-lg overflow-hidden border border-slate-200 bg-slate-50 shrink-0">
                          <SafeImage
                            src={scan.imageThumbnail}
                            alt={scan.extracted.medicineName || 'Medicine thumbnail'}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#123047] truncate">
                            {scan.extracted.medicineName || 'Not detected'}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {scan.extracted.manufacturer !== 'Not detected'
                              ? scan.extracted.manufacturer
                              : 'Manufacturer not detected'}
                            {' · '}
                            {scan.analysisMode === 'live-ai' ? 'AI OCR' : 'Demo Mode'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono text-slate-600 tabular-nums whitespace-nowrap">
                      {formatTimestamp(scan.scannedAt, dateFormat)}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono font-medium text-[#123047] tabular-nums whitespace-nowrap">
                      {formatDisplayDate(scan.extracted.expDate, dateFormat)}
                    </td>
                    <td className="py-3.5 px-4">
                      <VerificationIndicator status={scan.verification.status} />
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenDetail(scan);
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0D9488] hover:text-[#0F766E] transition-colors whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Open</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
