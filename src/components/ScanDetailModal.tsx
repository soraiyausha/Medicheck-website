import { ShieldAlert, ShieldCheck, HelpCircle, X } from 'lucide-react';
import { DateFormatPreference, ScanHistoryItem } from '../types/medicine';
import { formatDisplayDate, formatTimestamp } from '../utils/dateUtils';
import { SafeImage } from './SafeImage';

interface ScanDetailModalProps {
  scan: ScanHistoryItem;
  dateFormat: DateFormatPreference;
  onClose: () => void;
}

export function ScanDetailModal({ scan, dateFormat, onClose }: ScanDetailModalProps) {
  const { extracted, verification } = scan;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#123047]/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scan-detail-title"
    >
      <div className="w-full max-w-2xl bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-slate-200/80 flex items-center justify-between">
          <div>
            <h2 id="scan-detail-title" className="font-display text-lg font-semibold text-[#123047]">
              {extracted.medicineName !== 'Not detected'
                ? extracted.medicineName
                : 'Scan Result Details'}
            </h2>
            <p className="text-xs font-mono text-slate-500 mt-0.5 tabular-nums">
              Scanned {formatTimestamp(scan.scannedAt, dateFormat)} ·{' '}
              {scan.analysisMode === 'live-ai' ? 'AI Vision OCR' : 'Demo Mode'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close scan details"
            className="p-1.5 rounded-lg text-slate-400 hover:text-[#123047] hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
            <div className="sm:col-span-5 aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-slate-50">
              <SafeImage
                src={scan.imageThumbnail}
                alt={extracted.medicineName || 'Scanned medicine'}
                className="w-full h-full object-contain"
                fallbackLabel="Thumbnail unavailable"
              />
            </div>

            <dl className="sm:col-span-7 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
              <div>
                <dt className="text-slate-500">Brand Name</dt>
                <dd className="mt-0.5 font-medium text-[#123047]">{extracted.brandName}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Generic Name</dt>
                <dd className="mt-0.5 font-medium text-[#123047]">{extracted.genericName}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Strength</dt>
                <dd className="mt-0.5 font-medium text-[#123047]">{extracted.strength}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Batch Number</dt>
                <dd className="mt-0.5 font-mono font-medium text-[#123047]">
                  {extracted.batchNumber}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-500">Manufacturer</dt>
                <dd className="mt-0.5 font-medium text-[#123047]">{extracted.manufacturer}</dd>
              </div>
              <div>
                <dt className="text-slate-500">MFG Date</dt>
                <dd className="mt-0.5 font-mono text-[#123047] tabular-nums">
                  {formatDisplayDate(extracted.mfgDate, dateFormat)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">EXP Date</dt>
                <dd className="mt-0.5 font-mono font-semibold text-[#123047] tabular-nums">
                  {formatDisplayDate(extracted.expDate, dateFormat)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="flex items-center gap-2">
              {verification.status === 'matched' && (
                <ShieldCheck className="w-4.5 h-4.5 text-[#0D9488]" aria-hidden="true" />
              )}
              {verification.status === 'partial' && (
                <ShieldAlert className="w-4.5 h-4.5 text-amber-600" aria-hidden="true" />
              )}
              {verification.status === 'unverified' && (
                <HelpCircle className="w-4.5 h-4.5 text-slate-500" aria-hidden="true" />
              )}
              <h3 className="text-sm font-semibold text-[#123047]">
                Verification:{' '}
                {verification.status === 'matched'
                  ? 'Matched'
                  : verification.status === 'partial'
                    ? 'Partial Match'
                    : 'Unverified'}
              </h3>
            </div>
            <p className="text-xs text-slate-600">{verification.summary}</p>

            <div className="overflow-x-auto border border-slate-200/80 rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-500">
                    <th className="py-2 px-3">Field</th>
                    <th className="py-2 px-3">Extracted</th>
                    <th className="py-2 px-3">Reference</th>
                    <th className="py-2 px-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {verification.comparisons.map((row) => (
                    <tr key={row.field}>
                      <td className="py-2 px-3 font-medium text-[#123047]">{row.field}</td>
                      <td className="py-2 px-3 text-slate-700">{row.extracted}</td>
                      <td className="py-2 px-3 text-slate-600">{row.reference}</td>
                      <td className="py-2 px-3 text-right">
                        {row.status === 'matched' ? (
                          <span className="text-[#0F766E] font-medium">Matched</span>
                        ) : row.status === 'mismatch' ? (
                          <span className="text-rose-700 font-medium">Differs</span>
                        ) : (
                          <span className="text-slate-400">Not matched</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 text-xs text-slate-600">
            Information matching does not confirm physical authenticity or detect counterfeits. Consult a licensed pharmacist if you have concerns about any medicine.
          </div>
        </div>
      </div>
    </div>
  );
}
