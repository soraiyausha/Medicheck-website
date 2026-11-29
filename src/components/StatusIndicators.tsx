import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  HelpCircle,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { ExpiryCategory, VerificationStatus } from '../types/medicine';
import { getDaysUntilExpiry, getExpiryCategory } from '../utils/dateUtils';

export function VerificationIndicator({ status }: { status: VerificationStatus }) {
  if (status === 'matched') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E] whitespace-nowrap">
        <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Matched</span>
      </span>
    );
  }
  if (status === 'partial') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
        <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Partial Match</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 whitespace-nowrap">
      <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Unverified</span>
    </span>
  );
}

export function ExpiryIndicator({
  expDate,
  compact = false,
}: {
  expDate?: string | null;
  compact?: boolean;
}) {
  const category: ExpiryCategory = getExpiryCategory(expDate);
  const days = getDaysUntilExpiry(expDate);

  if (category === 'expired') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 whitespace-nowrap tabular-nums">
        <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>
          {compact
            ? 'Expired'
            : days !== null
              ? `Expired (${Math.abs(days)}d ago)`
              : 'Expired'}
        </span>
      </span>
    );
  }

  if (category === 'expiring_7') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 whitespace-nowrap tabular-nums">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{days === 0 ? 'Expires today' : `Expiring in ${days}d`}</span>
      </span>
    );
  }

  if (category === 'expiring_30' || category === 'expiring_90') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap tabular-nums">
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{compact ? 'Expiring Soon' : `Expiring in ${days}d`}</span>
      </span>
    );
  }

  if (category === 'valid') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap tabular-nums">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{compact ? 'Valid' : `Valid (${days}d left)`}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 whitespace-nowrap">
      <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Not Set</span>
    </span>
  );
}
